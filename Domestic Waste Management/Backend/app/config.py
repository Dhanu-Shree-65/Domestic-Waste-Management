
import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent

load_dotenv(BASE_DIR / ".env")

APP_NAME = os.getenv(
    "APP_NAME",
    "Domestic Waste Management API",
)

DEBUG = os.getenv("DEBUG", "false").lower() == "true"

DATABASE_URL = os.getenv(
    "DATABASE_URL",
    f"sqlite:///{BASE_DIR / 'waste_management.db'}",
)

SECRET_KEY = os.getenv(
    "SECRET_KEY",
    "development-only-change-this-secret",
)

ACCESS_TOKEN_EXPIRE_MINUTES = int(
    os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "60")
)

UPLOAD_DIR = BASE_DIR / os.getenv("UPLOAD_DIR", "uploads")

MAX_UPLOAD_SIZE_MB = int(
    os.getenv("MAX_UPLOAD_SIZE_MB", "10")
)

UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

MODEL_DIR = BASE_DIR / os.getenv("MODEL_DIR", "models")
MODEL_DIR.mkdir(parents=True, exist_ok=True)
