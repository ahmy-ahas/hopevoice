from typing import Optional

from pydantic import BaseModel, Field, field_validator

from app.utils.validators import limit_json_size


class CalibrationCreate(BaseModel):
    patient_id: str
    calibration_data: dict
    sensitivity: float = Field(default=1.0, ge=0.5, le=2.0)
    dwell_time: float = Field(default=1.5, ge=0.3, le=10.0)  # seconds

    size_check = field_validator("calibration_data")(lambda cls, v: limit_json_size(v))


class CalibrationUpdate(BaseModel):
    calibration_data: Optional[dict] = None
    sensitivity: Optional[float] = Field(default=None, ge=0.5, le=2.0)
    dwell_time: Optional[float] = Field(default=None, ge=0.3, le=10.0)

    size_check = field_validator("calibration_data")(lambda cls, v: limit_json_size(v) if v is not None else v)
