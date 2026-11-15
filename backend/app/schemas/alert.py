from typing import Literal, Optional

from pydantic import BaseModel, Field

from app.schemas.common import Lang


class AlertCreate(BaseModel):
    patient_id: str
    alert_type: Literal["emergency", "medical", "help"] = "emergency"
    message: str = Field(default="Patient needs help", min_length=1, max_length=500)
    language: Optional[Lang] = None
