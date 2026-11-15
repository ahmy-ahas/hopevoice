from fastapi import HTTPException

from app.models.message import new_message
from app.services import prediction_service
from app.services.access import authorize_patient, patient_scope
from app.services.activity_service import log_activity
from app.services.websocket_manager import ck, manager
from app.utils.serializers import serialize
from app.utils.validators import date_filter, parse_oid


def create(db, user, data):
    patient = authorize_patient(db, user, data.patient_id, write=True)
    doc = new_message(patient["_id"], data.message_text, data.language, data.source)
    doc["_id"] = db.messages.insert_one(doc).inserted_id
    log_activity(db, patient["_id"], "message_sent", f"Message sent ({data.source})", {"message_id": str(doc["_id"]), "source": data.source, "language": data.language})
    if data.source == "prediction":
        sel = prediction_service.mark_selected(db, patient["_id"], data.message_text)
        log_activity(db, patient["_id"], "prediction_selected", "Suggested sentence selected", {"selected": sel})
    event = {"type": "new_message", "data": {"message_id": str(doc["_id"]), "patient_id": str(patient["_id"]), "message_text": doc["message_text"],
                                              "language": doc["language"], "source": doc["source"], "created_at": serialize(doc["created_at"])}}
    manager.send_many_sync([ck(c) for c in patient.get("caregiver_ids", [])], event)
    return serialize(doc)


def get(db, user, message_id):
    m = db.messages.find_one({"_id": parse_oid(message_id, "message", 404)})
    if not m:
        raise HTTPException(404, "Message not found")
    authorize_patient(db, user, str(m["patient_id"]))
    return serialize(m)


def list_messages(db, user, patient_id, language, source, date_from, date_to, day, skip, limit):
    q = {"patient_id": {"$in": patient_scope(db, user, patient_id)}, **date_filter(date_from, date_to, day)}
    if language:
        q["language"] = language
    if source:
        q["source"] = source
    return serialize(list(db.messages.find(q).sort("created_at", -1).skip(skip).limit(limit)))
