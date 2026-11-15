from typing import Literal

from pydantic import BaseModel, Field

# Labels a browser model may report. "crying/distressed" is intentionally absent: add only if your model supports it reliably.
Expression = Literal["happy", "sad", "angry", "surprised", "fearful", "disgusted", "neutral", "unknown"]


class EmotionCreate(BaseModel):
    patient_id: str
    expression: Expression
    confidence: float = Field(ge=0.0, le=1.0)
