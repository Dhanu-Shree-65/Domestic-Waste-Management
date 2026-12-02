
from datetime import datetime

from pydantic import BaseModel, ConfigDict


class ClassificationOut(BaseModel):
    id: int
    item: str
    category: str
    confidence: float | None = None
    image_path: str | None = None
    tips: str | None = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class StatsOut(BaseModel):
    total_classifications: int
    organic_waste: int
    recyclable_waste: int
    other_waste: int
