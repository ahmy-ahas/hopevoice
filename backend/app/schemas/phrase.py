from typing import Optional

from pydantic import BaseModel, Field, model_validator


class PhraseCreate(BaseModel):
    text_en: Optional[str] = Field(default=None, max_length=300)
    text_ur: Optional[str] = Field(default=None, max_length=300)
    category: str = Field(min_length=1, max_length=60)
    patient_id: Optional[str] = None  # caregivers must say which connected patient the phrase is for

    @model_validator(mode="after")
    def _one_text(self):
        self.text_en = (self.text_en or "").strip() or None
        self.text_ur = (self.text_ur or "").strip() or None
        if not (self.text_en or self.text_ur):
            raise ValueError("Provide text_en or text_ur")
        return self
