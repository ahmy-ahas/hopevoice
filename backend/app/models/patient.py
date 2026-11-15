from app.utils.time import utcnow

COLLECTION = "patients"
DEFAULT_SETTINGS = {
    "language": "en", "sensitivity": 1.0, "dwell_time": 1.5, "blink_ms": 500, "selection_mode": "dwell",
    "tts_rate": 1.0, "emotion_detection_enabled": True, "high_contrast": False, "large_text": False,
    "camera_id": "", "show_preview": True,
}


def new_patient(user_id, connection_code, profile_information, language):
    now = utcnow()
    return {"user_id": user_id, "caregiver_ids": [], "profile_information": profile_information or {},
            "settings": {**DEFAULT_SETTINGS, "language": language}, "connection_code": connection_code,
            "created_at": now, "updated_at": now}
