from typing import Optional

from pydantic import BaseModel, Field

from app.schemas.common import Lang


class PredictionRequest(BaseModel):
    patient_id: str
    input_text: str = Field(default="", max_length=500)
    language: Lang = "en"
    limit: Optional[int] = Field(default=None, ge=1, le=10)  # optional override of the configurable default
