from datetime import date, datetime
from typing import Optional

from fastapi import APIRouter, Depends, Query

from app.core.dependencies import db_dep, get_current_user, patient_user
from app.schemas.common import Lang
from app.schemas.message import MessageCreate
from app.services import message_service

router = APIRouter(prefix="/messages", tags=["Messages"])


@router.post("", status_code=201)
def create(data: MessageCreate, user=Depends(patient_user), db=Depends(db_dep)):
    return message_service.create(db, user, data)


@router.get("")
def list_messages(patient_id: Optional[str] = None, language: Optional[Lang] = None, source: Optional[str] = Query(None, pattern="^(keyboard|prediction|phrase)$"),
                  date_from: Optional[datetime] = None, date_to: Optional[datetime] = None, day: Optional[date] = Query(None, alias="date"),
                  skip: int = Query(0, ge=0), limit: int = Query(50, ge=1, le=100), user=Depends(get_current_user), db=Depends(db_dep)):
    return message_service.list_messages(db, user, patient_id, language, source, date_from, date_to, day, skip, limit)


@router.get("/{message_id}")
def get_message(message_id: str, user=Depends(get_current_user), db=Depends(db_dep)):
    return message_service.get(db, user, message_id)
