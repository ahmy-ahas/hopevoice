from fastapi import APIRouter, Depends

from app.core.dependencies import RateLimit, caregiver_user, db_dep
from app.schemas.caregiver import ConnectPatientRequest
from app.services import caregiver_service

router = APIRouter(prefix="/caregivers", tags=["Caregivers"])


@router.get("/me")
def me(user=Depends(caregiver_user), db=Depends(db_dep)):
    return caregiver_service.me(db, user)


@router.post("/connect-patient", dependencies=[Depends(RateLimit(10, 60, "connect"))])
def connect_patient(data: ConnectPatientRequest, user=Depends(caregiver_user), db=Depends(db_dep)):
    return caregiver_service.connect(db, user, data.connection_code)


@router.get("/patients")
def patients(user=Depends(caregiver_user), db=Depends(db_dep)):
    return caregiver_service.list_patients(db, user)
