"""Local multi-object waste detection and sorting guidance."""

from __future__ import annotations

from dataclasses import dataclass
from threading import Lock
from typing import Any

import cv2
import numpy as np
import torch
from huggingface_hub.errors import HfHubHTTPError
from PIL import Image
from transformers import OwlViTForObjectDetection, OwlViTProcessor

WASTE_CATEGORIES = (
    "Wet/Organic",
    "Dry/Recyclable",
    "E-Waste",
    "Hazardous/Sanitary",
)

MODEL_ID = "google/owlvit-base-patch32"
MODEL_REVISION = "cbc355fb364588351c5d51c7f74465e8e7ec6f72"
MIN_DETECTION_SCORE = 0.15
NMS_IOU_THRESHOLD = 0.65


@dataclass(frozen=True)
class WasteQuery:
    prompt: str
    item_name: str
    category: str
    disposal_note: str


def _queries_for(category: str, entries: tuple[tuple[str, str], ...], note: str) -> tuple[WasteQuery, ...]:
    return tuple(
        WasteQuery(prompt, item_name, category, note)
        for prompt, item_name in entries
    )


WASTE_QUERIES = (
    *_queries_for(
        "Wet/Organic",
        (
            ("food scraps", "food scraps"),
            ("fruit peel", "fruit peel"),
            ("banana peel", "banana peel"),
            ("vegetable scraps", "vegetable scraps"),
            ("leftover cooked food", "leftover food"),
            ("a sandwich", "sandwich"),
            ("bread scraps", "bread scraps"),
            ("eggshells", "eggshells"),
            ("garden leaves", "garden leaves"),
            ("grass clippings", "grass clippings"),
            ("food-soiled paper", "food-soiled paper"),
            ("a used paper towel with food", "food-soiled paper towel"),
        ),
        "Put it in the wet/organic bin or compost it.",
    ),
    *_queries_for(
        "Dry/Recyclable",
        (
            ("a clean plastic bottle", "clean plastic bottle"),
            ("a clean plastic container", "clean plastic container"),
            ("clean plastic packaging", "clean plastic packaging"),
            ("a cardboard box", "cardboard box"),
            ("a clean newspaper", "clean newspaper"),
            ("clean paper", "clean paper"),
            ("a glass bottle", "glass bottle"),
            ("a glass jar", "glass jar"),
            ("a metal can", "metal can"),
            ("an aluminum can", "aluminum can"),
            ("a clean tin can", "clean tin can"),
        ),
        "Empty and rinse it, then recycle it where your local program accepts it.",
    ),
    *_queries_for(
        "E-Waste",
        (
            ("a battery", "battery"),
            ("electrical wire", "electrical wire"),
            ("a charging cable", "charging cable"),
            ("a circuit board", "circuit board"),
            ("a light bulb", "light bulb"),
            ("a smartphone", "smartphone"),
            ("a laptop", "laptop"),
            ("a computer", "computer"),
            ("a computer monitor", "computer monitor"),
            ("a keyboard", "keyboard"),
            ("a computer mouse", "computer mouse"),
            ("a television", "television"),
            ("a printer", "printer"),
            ("an electronic device", "electronic device"),
            ("a phone charger", "phone charger"),
            ("a power adapter", "power adapter"),
            ("headphones", "headphones"),
        ),
        "Keep it out of household bins and take it to an authorised e-waste collection point.",
    ),
    *_queries_for(
        "Hazardous/Sanitary",
        (
            ("a syringe", "syringe"),
            ("a medical needle", "medical needle"),
            ("a medicine bottle", "medicine bottle"),
            ("a pill blister pack", "pill blister pack"),
            ("a chemical container", "chemical container"),
            ("a cleaning product bottle", "cleaning product bottle"),
            ("a paint can", "paint can"),
            ("a face mask", "face mask"),
            ("a diaper", "diaper"),
            ("a used tissue", "used tissue"),
            ("a sanitary pad", "sanitary pad"),
            ("a bandage", "bandage"),
            ("broken glass", "broken glass"),
            ("a sharp object", "sharp object"),
            ("a kitchen knife", "knife"),
            ("a razor blade", "razor blade"),
            ("used medical gloves", "used medical gloves"),
        ),
        "Keep it separate and follow local hazardous or sanitary waste collection guidance.",
    ),
)

LEGACY_PROPERTIES = {
    "Organic Waste": ("Non-Recyclable", "Degradable"),
    "Recyclable Plastic": ("Recyclable", "Non-Degradable"),
    "Recyclable Paper/Cardboard": ("Recyclable", "Degradable"),
    "Recyclable Metal Can": ("Recyclable", "Non-Degradable"),
    "Electronic Waste": ("Recyclable", "Non-Degradable"),
    "Hazardous Waste": ("Non-Recyclable", "Non-Degradable"),
    "Residual Waste": ("Non-Recyclable", "Non-Degradable"),
}


def classification_properties(category: str) -> dict[str, str] | None:
    """Return the two legacy segregation properties for historical records."""
    if " / " in category:
        recyclability, biodegradability = category.split(" / ", 1)
        if (
            recyclability in {"Recyclable", "Non-Recyclable"}
            and biodegradability in {"Degradable", "Non-Degradable"}
        ):
            return {
                "recyclability": recyclability,
                "biodegradability": biodegradability,
            }
    properties = LEGACY_PROPERTIES.get(category)
    if properties is None:
        return None
    return {
        "recyclability": properties[0],
        "biodegradability": properties[1],
    }


class ModelUnavailableError(RuntimeError):
    """Raised when the pretrained detector cannot be fetched or loaded."""


def confidence_level(score: float) -> str:
    if score >= 0.4:
        return "High"
    if score >= 0.22:
        return "Medium"
    return "Low"


def _intersection_over_union(left: np.ndarray, right: np.ndarray) -> float:
    x1 = max(float(left[0]), float(right[0]))
    y1 = max(float(left[1]), float(right[1]))
    x2 = min(float(left[2]), float(right[2]))
    y2 = min(float(left[3]), float(right[3]))
    intersection = max(0.0, x2 - x1) * max(0.0, y2 - y1)
    left_area = max(0.0, float(left[2]) - float(left[0])) * max(
        0.0, float(left[3]) - float(left[1])
    )
    right_area = max(0.0, float(right[2]) - float(right[0])) * max(
        0.0, float(right[3]) - float(right[1])
    )
    union = left_area + right_area - intersection
    return intersection / union if union else 0.0


def _is_duplicate(left: np.ndarray, right: np.ndarray) -> bool:
    if _intersection_over_union(left, right) >= NMS_IOU_THRESHOLD:
        return True
    intersection_left = max(float(left[0]), float(right[0]))
    intersection_top = max(float(left[1]), float(right[1]))
    intersection_right = min(float(left[2]), float(right[2]))
    intersection_bottom = min(float(left[3]), float(right[3]))
    intersection = max(0.0, intersection_right - intersection_left) * max(
        0.0,
        intersection_bottom - intersection_top,
    )
    left_area = max(0.0, float(left[2]) - float(left[0])) * max(
        0.0, float(left[3]) - float(left[1])
    )
    right_area = max(0.0, float(right[2]) - float(right[0])) * max(
        0.0, float(right[3]) - float(right[1])
    )
    smaller_area = min(left_area, right_area)
    return bool(smaller_area and intersection / smaller_area >= 0.9)


class WasteClassifier:
    def __init__(self) -> None:
        self.model: Any = None
        self.processor: Any = None
        self.device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
        self._load_lock = Lock()
        self._predict_lock = Lock()

    def status(self) -> dict[str, Any]:
        return {
            "categories": list(WASTE_CATEGORIES),
            "category_count": len(WASTE_CATEGORIES),
            "model_id": MODEL_ID,
            "model_revision": MODEL_REVISION,
            "model_loaded": self.model is not None,
            "item_labels": sorted({query.item_name for query in WASTE_QUERIES}),
            "minimum_detection_score": MIN_DETECTION_SCORE,
            "fallback_available": False,
        }

    def load_model(self) -> None:
        if self.model is not None:
            return
        with self._load_lock:
            if self.model is not None:
                return
            try:
                processor = OwlViTProcessor.from_pretrained(
                    MODEL_ID,
                    revision=MODEL_REVISION,
                )
                model = OwlViTForObjectDetection.from_pretrained(
                    MODEL_ID,
                    revision=MODEL_REVISION,
                    use_safetensors=True,
                )
            except (OSError, HfHubHTTPError) as error:
                raise ModelUnavailableError(
                    f"Could not load {MODEL_ID}. Check your internet connection and retry."
                ) from error
            self.model = model.to(self.device).eval()
            self.processor = processor

    def predict(self, image: np.ndarray) -> dict[str, Any]:
        self.load_model()
        rgb_image = cv2.cvtColor(image, cv2.COLOR_BGR2RGB)
        pil_image = Image.fromarray(rgb_image)
        prompts = [query.prompt for query in WASTE_QUERIES]
        inputs = self.processor(
            text=[prompts],
            images=pil_image,
            return_tensors="pt",
        )
        inputs = {name: tensor.to(self.device) for name, tensor in inputs.items()}
        with self._predict_lock, torch.inference_mode():
            outputs = self.model(**inputs)
            processed = self.processor.post_process_object_detection(
                outputs=outputs,
                threshold=MIN_DETECTION_SCORE,
                target_sizes=torch.tensor(
                    [pil_image.size[::-1]],
                    device=self.device,
                ),
            )[0]

        candidates = []
        for score, label, box in zip(
            processed["scores"],
            processed["labels"],
            processed["boxes"],
        ):
            value = float(score.item())
            if value < MIN_DETECTION_SCORE:
                continue
            query = WASTE_QUERIES[int(label.item())]
            candidates.append(
                {
                    "item_name": query.item_name,
                    "category": query.category,
                    "confidence": confidence_level(value),
                    "disposal_note": query.disposal_note,
                    "_score": value,
                    "_box": box.detach().cpu().numpy(),
                }
            )

        detections = []
        for candidate in sorted(
            candidates,
            key=lambda detection: detection["_score"],
            reverse=True,
        ):
            if any(_is_duplicate(candidate["_box"], kept["_box"]) for kept in detections):
                continue
            detections.append(candidate)

        categories_present = list(
            dict.fromkeys(detection["category"] for detection in detections)
        )
        return {
            "total_items_detected": len(detections),
            "categories_present": categories_present,
            "detections": detections,
            "model": MODEL_ID,
        }


classifier = WasteClassifier()
