from typing import Optional

from fastapi import APIRouter, Depends, Query

from app.core.dependencies import db_dep, get_current_user
from app.schemas.usage import UsageSummary, UsageTimeline
from app.services import usage_service

router = APIRouter(prefix="/usage", tags=["Usage"])


@router.get("/summary", response_model=UsageSummary)
def usage_summary(patient_id: Optional[str] = Query(None, description="Caregivers: limit to one connected patient (default: all connected)"),
                  days: int = Query(30, ge=1, le=365), tz_offset: int = Query(0, ge=-840, le=840, description="Minutes east of UTC, e.g. 300 for Pakistan"),
                  user=Depends(get_current_user), db=Depends(db_dep)):
    """How the system has been used over the last `days` days. Patients see their own usage; caregivers see their connected patients'."""
    return usage_service.summary(db, user, patient_id, days, tz_offset)


@router.get("/timeline", response_model=UsageTimeline)
def usage_timeline(patient_id: Optional[str] = None, days: int = Query(30, ge=1, le=365), tz_offset: int = Query(0, ge=-840, le=840),
                   user=Depends(get_current_user), db=Depends(db_dep)):
    """Per-day activity counts (zero-filled) for charts."""
    return usage_service.timeline(db, user, patient_id, days, tz_offset)
