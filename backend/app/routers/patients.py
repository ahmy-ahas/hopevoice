from fastapi import APIRouter, Depends

from app.core.dependencies import db_dep, get_current_user, patient_user
from app.schemas.patient import PatientUpdate, SettingsUpdate
from app.services import patient_service
from app.services.access import authorize_patient, own_patient

router = APIRouter(prefix="/patients", tags=["Patients"])


@router.get("/me")
def me(user=Depends(patient_user), db=Depends(db_dep)):
    return patient_service.view(db, own_patient(db, user), owner=True)


@router.get("/{patient_id}")
def get_patient(patient_id: str, user=Depends(get_current_user), db=Depends(db_dep)):
    return patient_service.view(db, authorize_patient(db, user, patient_id), owner=user["role"] == "patient")


@router.patch("/{patient_id}")
def update_patient(patient_id: str, data: PatientUpdate, user=Depends(get_current_user), db=Depends(db_dep)):
    return patient_service.update_profile(db, authorize_patient(db, user, patient_id, write=True), data)


@router.get("/{patient_id}/settings")
def get_settings(patient_id: str, user=Depends(get_current_user), db=Depends(db_dep)):
    return patient_service.get_settings(authorize_patient(db, user, patient_id))


@router.patch("/{patient_id}/settings")
def update_settings(patient_id: str, data: SettingsUpdate, user=Depends(get_current_user), db=Depends(db_dep)):
    patient = authorize_patient(db, user, patient_id, write=True)
    return patient_service.update_settings(db, patient, data.model_dump(exclude_none=True))
