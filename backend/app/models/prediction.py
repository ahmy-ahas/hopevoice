from app.utils.time import utcnow

COLLECTION = "predictions"


def new_prediction(patient_id, input_text, language, suggestions):
    return {"patient_id": patient_id, "input_text": input_text, "language": language,
            "suggested_sentences": suggestions, "selected_sentence": None, "created_at": utcnow()}
