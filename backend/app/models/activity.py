from app.utils.time import utcnow

COLLECTION = "activity_logs"


def new_activity(patient_id, activity_type, description, metadata=None):
    return {"patient_id": patient_id, "activity_type": activity_type, "description": description,
            "metadata": metadata or {}, "created_at": utcnow()}
