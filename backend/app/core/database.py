import logging

from pymongo import ASCENDING, DESCENDING, MongoClient

from app.core.config import settings

log = logging.getLogger("hopevoice")
_client = None
_db = None


def get_db():
    global _client, _db
    if _db is None:
        _client = MongoClient(settings.mongodb_uri, tz_aware=True, serverSelectionTimeoutMS=5000)
        _db = _client[settings.database_name]
    return _db


def set_db(db) -> None:
    """Swap the database (used by tests so real data is never touched)."""
    global _db
    _db = db


def init_indexes(db) -> None:
    db.users.create_index("email", unique=True)
    db.patients.create_index("user_id", unique=True)
    db.patients.create_index("caregiver_ids")
    db.patients.create_index("connection_code", unique=True, sparse=True)
    db.caregivers.create_index("user_id", unique=True)
    db.caregivers.create_index("connected_patient_ids")
    db.messages.create_index([("patient_id", ASCENDING), ("created_at", DESCENDING)])
    db.messages.create_index([("patient_id", ASCENDING), ("source", ASCENDING)])
    db.alerts.create_index([("patient_id", ASCENDING), ("created_at", DESCENDING)])
    db.alerts.create_index([("caregiver_ids", ASCENDING), ("status", ASCENDING)])
    db.activity_logs.create_index([("patient_id", ASCENDING), ("created_at", DESCENDING)])
    db.activity_logs.create_index([("patient_id", ASCENDING), ("activity_type", ASCENDING), ("created_at", DESCENDING)])
    db.phrases.create_index("seed_key", unique=True, sparse=True)
    db.phrases.create_index([("category", ASCENDING), ("is_active", ASCENDING)])
    db.phrases.create_index("owner_patient_id")
    db.predictions.create_index([("patient_id", ASCENDING), ("created_at", DESCENDING)])
    db.calibration_profiles.create_index([("patient_id", ASCENDING), ("updated_at", DESCENDING)])
    db.emotion_events.create_index([("patient_id", ASCENDING), ("created_at", DESCENDING)])
