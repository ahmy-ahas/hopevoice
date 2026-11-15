from app.utils.time import utcnow

COLLECTION = "calibration_profiles"


def new_calibration(patient_id, data, sensitivity, dwell_time):
    now = utcnow()
    return {"patient_id": patient_id, "calibration_data": data, "sensitivity": sensitivity, "dwell_time": dwell_time,
            "created_at": now, "updated_at": now}
