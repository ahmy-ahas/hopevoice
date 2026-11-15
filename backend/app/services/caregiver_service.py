from fastapi import HTTPException

from app.services import patient_service
from app.services.access import own_caregiver
from app.services.activity_service import log_activity
from app.utils.serializers import serialize
from app.utils.time import utcnow
from app.utils.validators import normalize_code


def me(db, user):
    return serialize(own_caregiver(db, user))


def connect(db, user, code: str):
    cg = own_caregiver(db, user)
    patient = db.patients.find_one({"connection_code": normalize_code(code)})
    if not patient:
        raise HTTPException(404, "Invalid connection code")
    db.patients.update_one({"_id": patient["_id"]}, {"$addToSet": {"caregiver_ids": cg["_id"]}, "$set": {"updated_at": utcnow()}})
    res = db.caregivers.update_one({"_id": cg["_id"]}, {"$addToSet": {"connected_patient_ids": patient["_id"]}, "$set": {"updated_at": utcnow()}})
    if cg and patient["_id"] not in cg.get("connected_patient_ids", []):
        log_activity(db, patient["_id"], "caregiver_connected", f"Caregiver {user['full_name']} connected", {"caregiver_id": str(cg["_id"])})
    return patient_service.view(db, db.patients.find_one({"_id": patient["_id"]}), owner=False)


def connected_patients(db, cg) -> list:
    return list(db.patients.find({"_id": {"$in": cg.get("connected_patient_ids", [])}, "caregiver_ids": cg["_id"]}))


def list_patients(db, user):
    cg = own_caregiver(db, user)
    return [patient_service.view(db, p, owner=False) for p in connected_patients(db, cg)]
