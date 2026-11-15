from app.services import patient_service
from app.services.access import authorize_patient
from app.services.activity_service import log_activity
from app.utils.time import utcnow


def record(db, user, data):
    """Stores an expression ESTIMATE reported by the browser model. It is not a medical or psychological finding."""
    patient = authorize_patient(db, user, data.patient_id, write=True)
    if not patient_service.get_settings(patient)["emotion_detection_enabled"]:
        return {"stored": False, "reason": "Emotion detection is disabled in this patient's settings"}
    ev = {"patient_id": patient["_id"], "expression": data.expression, "confidence": data.confidence, "created_at": utcnow()}
    ev["_id"] = db.emotion_events.insert_one(ev).inserted_id
    log_activity(db, patient["_id"], "emotion_detected", f"Facial expression estimate: {data.expression} (not a diagnosis)",
                 {"expression": data.expression, "confidence": data.confidence})
    return {"stored": True, "id": str(ev["_id"])}
