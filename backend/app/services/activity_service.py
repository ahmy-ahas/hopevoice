from app.models.activity import new_activity
from app.services.access import patient_scope
from app.utils.serializers import serialize
from app.utils.validators import date_filter


def log_activity(db, patient_id, activity_type, description, metadata=None):
    db.activity_logs.insert_one(new_activity(patient_id, activity_type, description, metadata))


def list_activity(db, user, patient_id, activity_type, date_from, date_to, day, skip, limit):
    q = {"patient_id": {"$in": patient_scope(db, user, patient_id)}, **date_filter(date_from, date_to, day)}
    if activity_type:
        q["activity_type"] = activity_type
    return serialize(list(db.activity_logs.find(q).sort("created_at", -1).skip(skip).limit(limit)))
