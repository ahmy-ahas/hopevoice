from typing import Literal

from pydantic import BaseModel, Field, field_validator

from app.schemas.common import Lang


class MessageCreate(BaseModel):
    patient_id: str
    message_text: str = Field(min_length=1, max_length=1000)
    language: Lang
    source: Literal["keyboard", "prediction", "phrase"] = "keyboard"

    @field_validator("message_text")
    @classmethod
    def _clean(cls, v):
        v = v.strip()
        if not v:
            raise ValueError("Message cannot be empty")
        return v
