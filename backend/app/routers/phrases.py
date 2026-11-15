from typing import Optional

from fastapi import APIRouter, Depends

from app.core.dependencies import db_dep, get_current_user, patient_user
from app.schemas.common import Lang
from app.schemas.phrase import PhraseCreate
from app.services import phrase_service

router = APIRouter(prefix="/phrases", tags=["Phrases"])


@router.get("")
def list_phrases(language: Optional[Lang] = None, category: Optional[str] = None, patient_id: Optional[str] = None, active_only: bool = True,
                 user=Depends(get_current_user), db=Depends(db_dep)):
    return phrase_service.list_phrases(db, user, language, category, patient_id, active_only)


@router.post("", status_code=201)
def create_phrase(data: PhraseCreate, user=Depends(get_current_user), db=Depends(db_dep)):
    return phrase_service.create_phrase(db, user, data)


@router.post("/{phrase_id}/use")
def use_phrase(phrase_id: str, user=Depends(patient_user), db=Depends(db_dep)):
    return phrase_service.use_phrase(db, user, phrase_id)
