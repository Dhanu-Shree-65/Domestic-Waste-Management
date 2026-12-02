from typing import Any
from uuid import uuid4

import cv2
import numpy as np
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy.orm import Session
from starlette.concurrency import run_in_threadpool

from app.config import MAX_UPLOAD_SIZE_MB, UPLOAD_DIR
from app.database import get_db
from app.models.classification import Classification
from app.services.deps import get_current_user
from app.services.waste_classifier import (
    ModelUnavailableError,
    classification_properties,
    classifier,
    confidence_level,
)

router = APIRouter(tags=["Classification"])
ALLOWED_TYPES = {"image/jpeg": ".jpg", "image/png": ".png"}


async def _predict(image: np.ndarray) -> dict[str, Any]:
    try:
        return await run_in_threadpool(classifier.predict, image)
    except ModelUnavailableError as error:
        raise HTTPException(status.HTTP_503_SERVICE_UNAVAILABLE, str(error)) from error


def _public_result(result: dict[str, Any]) -> dict[str, Any]:
    return {
        "total_items_detected": result["total_items_detected"],
        "categories_present": result["categories_present"],
        "detections": [
            {
                "item_name": detection["item_name"],
                "category": detection["category"],
                "confidence": detection["confidence"],
                "disposal_note": detection["disposal_note"],
            }
            for detection in result["detections"]
        ],
    }


def _save_detections(
    result: dict[str, Any],
    content: bytes,
    extension: str,
    user_id: int,
    db: Session,
) -> dict[str, Any]:
    detections = result["detections"]
    if not detections:
        return {"id": None, "image_url": None, **_public_result(result)}

    filename = f"{uuid4().hex}{extension}"
    (UPLOAD_DIR / filename).write_bytes(content)
    records = [
        Classification(
            user_id=user_id,
            item=detection["item_name"],
            category=detection["category"],
            confidence=round(detection["_score"] * 100, 2),
            image_path=filename,
            tips=detection["disposal_note"],
        )
        for detection in detections
    ]
    db.add_all(records)
    db.commit()
    db.refresh(records[0])
    return {
        "id": records[0].id,
        "image_url": f"/uploads/{filename}",
        **_public_result(result),
    }


def _serialize(row: Classification) -> dict[str, Any]:
    properties = classification_properties(row.category)
    return {
        "id": row.id,
        "item": row.item,
        "category": row.category,
        "recyclability": properties["recyclability"] if properties else None,
        "biodegradability": properties["biodegradability"] if properties else None,
        "confidence": row.confidence,
        "confidence_level": confidence_level((row.confidence or 0) / 100),
        "tips": row.tips.split("|") if row.tips else [],
        "image_url": f"/uploads/{row.image_path}" if row.image_path else None,
        "date": row.created_at.date().isoformat(),
    }


def _serialize_image(db: Session, row: Classification) -> dict[str, Any]:
    if row.image_path:
        rows = (
            db.query(Classification)
            .filter(
                Classification.user_id == row.user_id,
                Classification.image_path == row.image_path,
            )
            .order_by(Classification.id)
            .all()
        )
    else:
        rows = [row]

    detections = [
        {
            "item_name": item.item,
            "category": item.category,
            "confidence": confidence_level((item.confidence or 0) / 100),
            "disposal_note": item.tips or "",
        }
        for item in rows
    ]
    return {
        "id": row.id,
        "image_url": f"/uploads/{row.image_path}" if row.image_path else None,
        "total_items_detected": len(detections),
        "categories_present": list(dict.fromkeys(item["category"] for item in detections)),
        "detections": detections,
    }


@router.get("/classifier/status")
def classifier_status():
    """Return the available object detector and waste segregation categories."""
    return classifier.status()


@router.post("/classify")
async def classify(
    image: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    if image.content_type not in ALLOWED_TYPES:
        raise HTTPException(
            status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            "Only JPG and PNG images are supported",
        )
    content = await image.read()
    if not content or len(content) > MAX_UPLOAD_SIZE_MB * 1024 * 1024:
        raise HTTPException(
            status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            "Image is empty or exceeds the upload limit",
        )
    decoded = cv2.imdecode(np.frombuffer(content, dtype=np.uint8), cv2.IMREAD_COLOR)
    if decoded is None:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            "The uploaded file is not a valid image",
        )

    result = await _predict(decoded)
    return _save_detections(
        result,
        content,
        ALLOWED_TYPES[image.content_type],
        current_user.id,
        db,
    )


@router.post("/classify/live")
async def classify_live(
    image: UploadFile = File(...),
    current_user=Depends(get_current_user),
):
    """Detect and classify all visible items in a camera frame."""
    if image.content_type not in ALLOWED_TYPES:
        raise HTTPException(
            status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            "Only JPG and PNG images are supported",
        )
    content = await image.read()
    if not content or len(content) > MAX_UPLOAD_SIZE_MB * 1024 * 1024:
        raise HTTPException(
            status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            "Image is empty or exceeds the upload limit",
        )
    decoded = cv2.imdecode(np.frombuffer(content, dtype=np.uint8), cv2.IMREAD_COLOR)
    if decoded is None:
        raise HTTPException(
            status.HTTP_400_BAD_REQUEST,
            "The camera frame is not a valid image",
        )
    result = await _predict(decoded)
    return _public_result(result)


@router.get("/classifications")
def classifications(
    limit: int = 30,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    rows = (
        db.query(Classification)
        .filter(Classification.user_id == current_user.id)
        .order_by(Classification.created_at.desc())
        .limit(min(max(limit, 1), 100))
        .all()
    )
    return [_serialize(row) for row in rows]


@router.get("/classifications/{classification_id}")
def classification(
    classification_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    row = (
        db.query(Classification)
        .filter(
            Classification.id == classification_id,
            Classification.user_id == current_user.id,
        )
        .first()
    )
    if row is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Classification not found")
    return _serialize_image(db, row)
