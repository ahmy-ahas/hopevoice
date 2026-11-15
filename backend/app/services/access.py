from fastapi import HTTPException

from app.utils.validators import FORBIDDEN, parse_oid


def own_patient(db, user):
    p = db.patients.find_one({"user_id": user["_id"]})
    if not p:
        raise HTTPException(404, "Patient profile not found")
    return p


def own_caregiver(db, user):
    c = db.caregivers.find_one({"user_id": user["_id"]})
    if not c:
        raise HTTPException(404, "Caregiver profile not found")
    return c


def authorize_patient(db, user, patient_id, *, write=False):
    """Patients: only their own record. Caregivers: read-only, only for patients connected on BOTH sides."""
    pid = parse_oid(patient_id, "patient")
    patient = db.patients.find_one({"_id": pid})
    if not patient:
        raise HTTPException(404, "Patient not found")
    if user["role"] == "patient":
        if patient["user_id"] != user["_id"]:
            raise HTTPException(403, FORBIDDEN)
        return patient
    if write:
        raise HTTPException(403, FORBIDDEN)
    cg = own_caregiver(db, user)
    if cg["_id"] in patient.get("caregiver_ids", []) and pid in cg.get("connected_patient_ids", []):
        return patient
    raise HTTPException(403, FORBIDDEN)


def patient_scope(db, user, patient_id=None) -> list:
    """Patient ids the user may read: one given id (authorized), the patient's own id, or all connected patients."""
    if patient_id:
        return [authorize_patient(db, user, patient_id)["_id"]]
    if user["role"] == "patient":
        return [own_patient(db, user)["_id"]]
    cg = own_caregiver(db, user)
    rows = db.patients.find({"_id": {"$in": cg.get("connected_patient_ids", [])}, "caregiver_ids": cg["_id"]}, {"_id": 1})
    return [r["_id"] for r in rows]


def patient_names(db, patient_ids) -> dict:
    ids = list(set(patient_ids))
    patients = list(db.patients.find({"_id": {"$in": ids}}, {"user_id": 1}))
    users = {u["_id"]: u["full_name"] for u in db.users.find({"_id": {"$in": [p["user_id"] for p in patients]}}, {"full_name": 1})}
    return {p["_id"]: users.get(p["user_id"], "") for p in patients}
