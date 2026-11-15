from fastapi import APIRouter, Depends

from app.core.dependencies import db_dep, patient_user
from app.schemas.emotion import EmotionCreate
from app.services import emotion_service

router = APIRouter(prefix="/emotions", tags=["Emotions"])


@router.post("", status_code=201)
def record(data: EmotionCreate, user=Depends(patient_user), db=Depends(db_dep)):
    """Stores an expression estimate computed in the browser. No video is received or analysed here."""
    return emotion_service.record(db, user, data)
