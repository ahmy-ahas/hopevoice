from datetime import date, datetime
from typing import Optional

from fastapi import APIRouter, Depends, Query

from app.core.dependencies import caregiver_user, db_dep, get_current_user, patient_user
from app.models.alert import STATUSES
from app.schemas.alert import AlertCreate
from app.services import alert_service

router = APIRouter(prefix="/alerts", tags=["Emergency alerts"])


@router.post("", status_code=201)
def create(data: AlertCreate, user=Depends(patient_user), db=Depends(db_dep)):
    """In-app (WebSocket) alert. Requires a caregiver with an open session; NOT a guaranteed emergency notification service."""
    return alert_service.create(db, user, data)


@router.get("")
def list_alerts(patient_id: Optional[str] = None, status: Optional[str] = Query(None, pattern="^(" + "|".join(STATUSES) + ")$"),
                date_from: Optional[datetime] = None, date_to: Optional[datetime] = None, day: Optional[date] = Query(None, alias="date"),
                skip: int = Query(0, ge=0), limit: int = Query(50, ge=1, le=100), user=Depends(get_current_user), db=Depends(db_dep)):
    return alert_service.list_alerts(db, user, patient_id, status, date_from, date_to, day, skip, limit)


@router.patch("/{alert_id}/acknowledge")
def acknowledge(alert_id: str, user=Depends(caregiver_user), db=Depends(db_dep)):
    return alert_service.acknowledge(db, user, alert_id)
