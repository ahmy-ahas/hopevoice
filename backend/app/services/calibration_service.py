from fastapi import HTTPException
from pymongo import ReturnDocument

from app.models.calibration import new_calibration
from app.services.access import authorize_patient, own_patient
from app.services.activity_service import log_activity
from app.utils.serializers import serialize
from app.utils.time import utcnow
from app.utils.validators import parse_oid


def create(db, user, data):
    patient = authorize_patient(db, user, data.patient_id, write=True)
    doc = new_calibration(patient["_id"], data.calibration_data, data.sensitivity, data.dwell_time)
    doc["_id"] = db.calibration_profiles.insert_one(doc).inserted_id
    log_activity(db, patient["_id"], "calibration_completed", "Eye calibration completed", {"calibration_id": str(doc["_id"])})
    return serialize(doc)


def latest(db, user, patient_id):
    pid = authorize_patient(db, user, patient_id)["_id"] if patient_id else own_patient(db, user)["_id"]
    doc = db.calibration_profiles.find_one({"patient_id": pid}, sort=[("updated_at", -1)])
    if not doc:
        raise HTTPException(404, "No calibration saved yet")
    return serialize(doc)


def update(db, user, calibration_id, data):
    cal = db.calibration_profiles.find_one({"_id": parse_oid(calibration_id, "calibration", 404)})
    if not cal:
        raise HTTPException(404, "Calibration not found")
    patient = authorize_patient(db, user, str(cal["patient_id"]), write=True)
    patch = {k: v for k, v in data.model_dump().items() if v is not None}
    if not patch:
        raise HTTPException(422, "Nothing to update")
    cal = db.calibration_profiles.find_one_and_update({"_id": cal["_id"]}, {"$set": {**patch, "updated_at": utcnow()}}, return_document=ReturnDocument.AFTER)
    if "calibration_data" in patch:
        log_activity(db, patient["_id"], "calibration_completed", "Eye calibration updated", {"calibration_id": str(cal["_id"])})
    return serialize(cal)
