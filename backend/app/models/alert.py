from app.utils.time import utcnow

COLLECTION = "alerts"
STATUSES = ("pending", "sent", "acknowledged", "failed")  # pending: saved, no live delivery; sent: pushed to a connected caregiver session


def new_alert(patient_id, caregiver_ids, alert_type, message):
    return {"patient_id": patient_id, "caregiver_ids": list(caregiver_ids), "alert_type": alert_type, "message": message,
            "status": "pending", "created_at": utcnow(), "acknowledged_at": None}
