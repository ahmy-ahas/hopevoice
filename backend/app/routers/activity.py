from datetime import date, datetime
from typing import Optional

from fastapi import APIRouter, Depends, Query

from app.core.dependencies import db_dep, get_current_user
from app.services import activity_service

router = APIRouter(prefix="/activity", tags=["Activity"])


@router.get("")
def list_activity(patient_id: Optional[str] = None, activity_type: Optional[str] = Query(None, max_length=60), date_from: Optional[datetime] = None,
                  date_to: Optional[datetime] = None, day: Optional[date] = Query(None, alias="date"), skip: int = Query(0, ge=0),
                  limit: int = Query(50, ge=1, le=100), user=Depends(get_current_user), db=Depends(db_dep)):
    return activity_service.list_activity(db, user, patient_id, activity_type, date_from, date_to, day, skip, limit)
