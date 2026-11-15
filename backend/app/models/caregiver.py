from app.utils.time import utcnow

COLLECTION = "caregivers"


def new_caregiver(user_id):
    now = utcnow()
    return {"user_id": user_id, "connected_patient_ids": [], "created_at": now, "updated_at": now}
