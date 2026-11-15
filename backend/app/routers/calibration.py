from typing import Optional

from fastapi import APIRouter, Depends

from app.core.dependencies import db_dep, get_current_user, patient_user
from app.schemas.calibration import CalibrationCreate, CalibrationUpdate
from app.services import calibration_service

router = APIRouter(prefix="/calibration", tags=["Calibration"])


@router.post("", status_code=201)
def create(data: CalibrationCreate, user=Depends(patient_user), db=Depends(db_dep)):
    return calibration_service.create(db, user, data)


@router.get("")
def latest(patient_id: Optional[str] = None, user=Depends(get_current_user), db=Depends(db_dep)):
    return calibration_service.latest(db, user, patient_id)


@router.patch("/{calibration_id}")
def update(calibration_id: str, data: CalibrationUpdate, user=Depends(patient_user), db=Depends(db_dep)):
    return calibration_service.update(db, user, calibration_id, data)
