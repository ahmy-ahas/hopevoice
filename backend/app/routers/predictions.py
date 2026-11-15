from fastapi import APIRouter, Depends

from app.core.dependencies import db_dep, patient_user
from app.schemas.prediction import PredictionRequest
from app.services import prediction_service

router = APIRouter(prefix="/predictions", tags=["Predictions"])


@router.post("/suggest")
def suggest(data: PredictionRequest, user=Depends(patient_user), db=Depends(db_dep)):
    """Dataset-driven suggestions (prefix/word matching ranked by usage). Not a generative model."""
    return prediction_service.suggest(db, user, data)
