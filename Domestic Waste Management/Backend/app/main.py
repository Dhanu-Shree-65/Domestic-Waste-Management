
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.config import APP_NAME
from app.database import Base, engine
from app.models.user import User
from app.models.classification import Classification
from app.routers.auth import router as auth_router
from app.routers.classification import router as classification_router
from app.config import UPLOAD_DIR
from app.services.deps import get_current_user

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title=APP_NAME,
    description="Domestic Waste Management API",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5500",
        "http://127.0.0.1:5500",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(classification_router, prefix="/api")
app.mount("/uploads", StaticFiles(directory=UPLOAD_DIR), name="uploads")


@app.get("/")
def home():
    return {
        "message": "Domestic Waste Management API is running",
        "status": "success",
    }


@app.get("/api/health")
def health():
    return {"status": "healthy"}


@app.get("/api/guides")
def guides():
    return [
        {
            "id": 1,
            "icon": "🍃",
            "title": "Sort waste at the source",
            "text": "Keep wet, dry, electronic and hazardous waste in separate containers from the moment you throw it away.",
        },
        {
            "id": 2,
            "icon": "♻️",
            "title": "Recycle plastics correctly",
            "text": "Empty and rinse bottles and containers, then place clean plastics in the dry recycling stream.",
        },
        {
            "id": 3,
            "icon": "📦",
            "title": "Prepare paper and cardboard",
            "text": "Keep paper dry, remove food residue and flatten cardboard boxes before collection.",
        },
        {
            "id": 4,
            "icon": "🥫",
            "title": "Handle metal cans",
            "text": "Rinse steel and aluminium cans and place them with other clean metal recyclables.",
        },
        {
            "id": 5,
            "icon": "🔋",
            "title": "Keep e-waste separate",
            "text": "Take phones, batteries, chargers and computers to an authorised e-waste collection point.",
        },
        {
            "id": 6,
            "icon": "⚠️",
            "title": "Dispose of hazardous items safely",
            "text": "Never pour chemicals into drains or mix batteries, paint and medicines with household waste.",
        },
        {
            "id": 7,
            "icon": "🌱",
            "title": "Compost organic waste",
            "text": "Turn fruit peels and food scraps into compost and keep them out of the residual-waste bin.",
        },
    ]


@app.get("/api/bins")
def bins():
    return [
        {
            "id": 1,
            "name": "Green Park Community Bin",
            "area": "Indiranagar",
            "distance": "0.4 km",
            "type": "Mixed waste",
            "status": "Available",
            "hours": "Open 24 hours",
            "fill": 38,
            "accent": "green",
        },
        {
            "id": 2,
            "name": "Metro Station Smart Bin",
            "area": "MG Road",
            "distance": "1.1 km",
            "type": "Recyclable waste",
            "status": "Available",
            "hours": "Open 6:00 AM - 10:00 PM",
            "fill": 56,
            "accent": "blue",
        },
        {
            "id": 3,
            "name": "Lake View Compost Point",
            "area": "Ulsoor",
            "distance": "1.8 km",
            "type": "Organic waste",
            "status": "Almost full",
            "hours": "Open 7:00 AM - 8:00 PM",
            "fill": 84,
            "accent": "amber",
        },
        {
            "id": 4,
            "name": "Market Dry Waste Centre",
            "area": "Shivajinagar",
            "distance": "2.6 km",
            "type": "Dry waste",
            "status": "Available",
            "hours": "Open 8:00 AM - 7:00 PM",
            "fill": 29,
            "accent": "purple",
        },
    ]
