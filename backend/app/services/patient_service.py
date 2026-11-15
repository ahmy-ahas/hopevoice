from fastapi import HTTPException

from app.models.patient import DEFAULT_SETTINGS
from app.services.activity_service import log_activity
from app.utils.serializers import serialize
from app.utils.time import utcnow


def view(db, patient, *, owner: bool) -> dict:
    user = db.users.find_one({"_id": patient["user_id"]}) or {}
    out = serialize(patient)
    out.pop("settings", None)
    out["full_name"] = user.get("full_name", "")
    out["preferred_language"] = user.get("preferred_language", "en")
    if owner:
        out["email"] = user.get("email")
    else:  # caregivers never see the connection code, other caregivers or the account id
        for k in ("connection_code", "caregiver_ids", "user_id"):
            out.pop(k, None)
    return out


def update_profile(db, patient, data):
    set_ = {"updated_at": utcnow()}
    if data.profile_information is not None:
        set_["profile_information"] = {**patient.get("profile_information", {}), **data.profile_information}
    if data.full_name:
        db.users.update_one({"_id": patient["user_id"]}, {"$set": {"full_name": " ".join(data.full_name.split()), "updated_at": utcnow()}})
    db.patients.update_one({"_id": patient["_id"]}, {"$set": set_})
    return view(db, db.patients.find_one({"_id": patient["_id"]}), owner=True)


def get_settings(patient) -> dict:
    return {**DEFAULT_SETTINGS, **patient.get("settings", {})}


def update_settings(db, patient, patch: dict) -> dict:
    old = get_settings(patient)
    changes = {k: v for k, v in patch.items() if v is not None and old.get(k) != v}
    if changes:
        db.patients.update_one({"_id": patient["_id"]}, {"$set": {**{f"settings.{k}": v for k, v in changes.items()}, "updated_at": utcnow()}})
        if "language" in changes:
            db.users.update_one({"_id": patient["user_id"]}, {"$set": {"preferred_language": changes["language"], "updated_at": utcnow()}})
            log_activity(db, patient["_id"], "language_changed", f"Language changed to {changes['language']}", {"language": changes["language"]})
        other = [k for k in changes if k != "language"]
        if other:
            log_activity(db, patient["_id"], "settings_updated", "Settings updated", {"fields": other})
    return {**old, **changes}
