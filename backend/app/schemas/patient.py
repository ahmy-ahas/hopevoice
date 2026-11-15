from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.schemas.common import Lang
from app.utils.validators import validate_profile_information


class PatientUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    full_name: Optional[str] = Field(default=None, min_length=2, max_length=100)
    profile_information: Optional[dict[str, str]] = None

    profile_check = field_validator("profile_information")(lambda cls, v: validate_profile_information(v))


class SettingsUpdate(BaseModel):
    """Only these keys can be stored. dwell_time is in seconds."""
    model_config = ConfigDict(extra="forbid")
    language: Optional[Lang] = None
    sensitivity: Optional[float] = Field(default=None, ge=0.5, le=2.0)
    dwell_time: Optional[float] = Field(default=None, ge=0.3, le=10.0)
    blink_ms: Optional[int] = Field(default=None, ge=200, le=3000)
    selection_mode: Optional[Literal["dwell", "blink"]] = None
    tts_rate: Optional[float] = Field(default=None, ge=0.5, le=2.0)
    emotion_detection_enabled: Optional[bool] = None
    high_contrast: Optional[bool] = None
    large_text: Optional[bool] = None
    camera_id: Optional[str] = Field(default=None, max_length=300)
    show_preview: Optional[bool] = None
