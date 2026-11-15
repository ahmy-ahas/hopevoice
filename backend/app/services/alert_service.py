import logging
from datetime import timedelta

from fastapi import HTTPException
from pymongo import ReturnDocument

from app.core.config import settings
from app.models.alert import new_alert
from app.services.access import authorize_patient, own_caregiver, patient_names, patient_scope
from app.services.activity_service import log_activity
from app.services.websocket_manager import ck, manager, pk
from app.utils.serializers import serialize
from app.utils.time import utcnow
from app.utils.validators import date_filter, parse_oid

log = logging.getLogger("hopevoice.alerts")


def alert_event(alert, patient_name="") -> dict:
    return {"type": "emergency_alert", "data": {"alert_id": str(alert["_id"]), "patient_id": str(alert["patient_id"]), "patient_name": patient_name,
                                                 "alert_type": alert["alert_type"], "message": alert["message"], "status": "sent",
                                                 "created_at": serialize(alert["created_at"])}}


def _out(db, alert):
    out = serialize(alert)
    out["patient_name"] = patient_names(db, [alert["patient_id"]]).get(alert["patient_id"], "")
    return out


def create(db, user, data):
    """Status is the truth about delivery: pending = saved, no caregiver session reachable; sent = pushed to >=1 live
    caregiver session; failed = a delivery attempt errored. 'acknowledged' is set only by a caregiver."""
    patient = authorize_patient(db, user, data.patient_id, write=True)
    dup = db.alerts.find_one({"patient_id": patient["_id"], "status": {"$in": ["pending", "sent"]},
                              "created_at": {"$gte": utcnow() - timedelta(seconds=settings.alert_cooldown_seconds)}}, sort=[("created_at", -1)])
    if dup:  # accidental repeat: return the existing alert, do not notify again
        return {**_out(db, dup), "duplicate": True}
    doc = new_alert(patient["_id"], patient.get("caregiver_ids", []), data.alert_type, data.message)
    doc["_id"] = db.alerts.insert_one(doc).inserted_id
    name = user["full_name"]
    attempted, delivered = manager.send_many_sync([ck(c) for c in doc["caregiver_ids"]], alert_event(doc, name))
    status = "sent" if delivered else ("failed" if attempted else "pending")
    if status != "pending":
        db.alerts.update_one({"_id": doc["_id"]}, {"$set": {"status": status}})
        doc["status"] = status
    log_activity(db, patient["_id"], "emergency_alert_created", f"Emergency alert created ({status})", {"alert_id": str(doc["_id"]), "status": status})
    out = serialize(doc)
    out["patient_name"] = name
    return out


def acknowledge(db, user, alert_id):
    alert = db.alerts.find_one({"_id": parse_oid(alert_id, "alert", 404)})
    if not alert:
        raise HTTPException(404, "Alert not found")
    patient = authorize_patient(db, user, str(alert["patient_id"]))  # caregivers connected to this patient only
    if alert["status"] == "acknowledged":
        return _out(db, alert)
    now = utcnow()
    updated = db.alerts.find_one_and_update({"_id": alert["_id"], "status": {"$ne": "acknowledged"}},
                                            {"$set": {"status": "acknowledged", "acknowledged_at": now, "acknowledged_by": user["_id"]}},
                                            return_document=ReturnDocument.AFTER)
    if not updated:  # a different caregiver acknowledged first
        return _out(db, db.alerts.find_one({"_id": alert["_id"]}))
    event = {"type": "alert_acknowledged", "data": {"alert_id": str(alert["_id"]), "status": "acknowledged", "acknowledged_at": serialize(now)}}
    manager.send_many_sync([pk(patient["_id"])] + [ck(c) for c in patient.get("caregiver_ids", [])], event)
    log_activity(db, patient["_id"], "emergency_alert_acknowledged", f"Alert acknowledged by {user['full_name']}", {"alert_id": str(alert["_id"])})
    return _out(db, updated)


def list_alerts(db, user, patient_id, status, date_from, date_to, day, skip, limit):
    q = {"patient_id": {"$in": patient_scope(db, user, patient_id)}, **date_filter(date_from, date_to, day)}
    if status:
        q["status"] = status
    rows = list(db.alerts.find(q).sort("created_at", -1).skip(skip).limit(limit))
    names = patient_names(db, [r["patient_id"] for r in rows])
    return [{**serialize(r), "patient_name": names.get(r["patient_id"], "")} for r in rows]


def pending_for_caregiver(db, caregiver_id) -> list:
    return list(db.alerts.find({"caregiver_ids": caregiver_id, "status": "pending"}).sort("created_at", 1))


def mark_sent(db, alert_ids) -> None:
    if alert_ids:
        db.alerts.update_many({"_id": {"$in": alert_ids}, "status": "pending"}, {"$set": {"status": "sent"}})
