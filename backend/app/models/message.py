from app.utils.time import utcnow

COLLECTION = "messages"
SOURCES = ("keyboard", "prediction", "phrase")


def new_message(patient_id, text, language, source):
    return {"patient_id": patient_id, "message_text": text, "language": language, "source": source, "created_at": utcnow()}
