from datetime import datetime

from bson import ObjectId

from app.utils.time import as_utc

# Never leave the server, whatever the collection.
HIDDEN = {"password_hash", "reset_token_hash", "reset_expires_at", "password_changed_at", "usage_by_patient"}


def iso(dt: datetime) -> str:
    return as_utc(dt).isoformat().replace("+00:00", "Z")


def serialize(value):
    """Mongo document -> JSON-safe structure: _id -> id, ObjectId -> str, datetime -> ISO-8601 UTC, secrets removed."""
    if isinstance(value, dict):
        return {("id" if k == "_id" else k): serialize(v) for k, v in value.items() if k not in HIDDEN}
    if isinstance(value, (list, tuple)):
        return [serialize(v) for v in value]
    if isinstance(value, ObjectId):
        return str(value)
    if isinstance(value, datetime):
        return iso(value)
    return value
