import json
import re
from datetime import date, datetime, timedelta, timezone
from typing import Optional

from bson import ObjectId
from bson.errors import InvalidId
from fastapi import HTTPException

from app.utils.time import as_utc

FORBIDDEN = "You are not authorized to access this resource"


def parse_oid(value, what: str = "resource", status: int = 422) -> ObjectId:
    try:
        return ObjectId(str(value))
    except (InvalidId, TypeError):
        raise HTTPException(status, f"Invalid {what} id" if status == 422 else f"{what.capitalize()} not found")


def validate_profile_information(v: Optional[dict]) -> Optional[dict]:
    if v is None:
        return v
    if len(v) > 20:
        raise ValueError("profile_information can have at most 20 fields")
    for k, val in v.items():
        if not re.fullmatch(r"[A-Za-z0-9_]{1,40}", k):
            raise ValueError("profile_information keys must be letters, digits or underscores")
        if len(str(val)) > 500:
            raise ValueError("profile_information values must be at most 500 characters")
    return v


def limit_json_size(v: dict, max_bytes: int = 100_000) -> dict:
    if len(json.dumps(v, default=str)) > max_bytes:
        raise ValueError("Payload is too large")
    return v


def normalize_code(code: str) -> str:
    return re.sub(r"[\s-]", "", code or "").upper()


def date_filter(date_from: Optional[datetime], date_to: Optional[datetime], day: Optional[date]) -> dict:
    """created_at range from date_from/date_to (UTC) or a single UTC calendar day."""
    out = {}
    if day:
        start = datetime(day.year, day.month, day.day, tzinfo=timezone.utc)
        out["$gte"], out["$lt"] = start, start + timedelta(days=1)
    if date_from:
        out["$gte"] = as_utc(date_from)
    if date_to:
        out["$lte"] = as_utc(date_to)
    return {"created_at": out} if out else {}
