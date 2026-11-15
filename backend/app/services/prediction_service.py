import logging
from collections import Counter
from datetime import timedelta

from fastapi import HTTPException

from app.ai.phrase_ranker import Candidate, normalize
from app.ai.sentence_predictor import BasePredictor, DatasetSentencePredictor, dataset_sentences
from app.core.config import settings
from app.models.prediction import new_prediction
from app.services.access import authorize_patient
from app.utils.time import utcnow

log = logging.getLogger("hopevoice.prediction")
_predictor: BasePredictor = DatasetSentencePredictor()  # swap for a local NLP model implementing BasePredictor


def set_predictor(p: BasePredictor) -> None:
    global _predictor
    _predictor = p


def build_candidates(db, patient, language) -> list[Candidate]:
    key = "text_ur" if language == "ur" else "text_en"
    pid = str(patient["_id"])
    cands = []
    for p in db.phrases.find({"is_active": True, "$or": [{"owner_patient_id": None}, {"owner_patient_id": patient["_id"]}]}):
        if p.get(key):
            cands.append(Candidate(p[key], int(p.get("usage_by_patient", {}).get(pid, 0)), "phrase"))
    for s in dataset_sentences():
        if s.get(language):
            cands.append(Candidate(s[language], 0, "dataset"))
    counts = Counter()
    for m in db.messages.find({"patient_id": patient["_id"], "language": language}, {"message_text": 1}).sort("created_at", -1).limit(300):
        if len(m["message_text"]) <= 120:
            counts[m["message_text"]] += 1
    cands += [Candidate(t, n, "history") for t, n in counts.items()]
    return cands


def suggest(db, user, req):
    patient = authorize_patient(db, user, req.patient_id, write=True)
    limit = min(req.limit or settings.prediction_default_limit, settings.prediction_max_limit)
    try:
        suggestions = _predictor.suggest(req.input_text, req.language, build_candidates(db, patient, req.language), limit)
    except Exception:
        log.exception("Prediction failed")
        raise HTTPException(500, "Sentence prediction failed. Please try again.")
    if req.input_text.strip() and suggestions:
        recent = db.predictions.find_one({"patient_id": patient["_id"], "input_text": req.input_text, "language": req.language,
                                          "created_at": {"$gte": utcnow() - timedelta(seconds=60)}})
        if recent:
            db.predictions.update_one({"_id": recent["_id"]}, {"$set": {"suggested_sentences": suggestions}})
        else:
            db.predictions.insert_one(new_prediction(patient["_id"], req.input_text, req.language, suggestions))
    return {"suggestions": suggestions, "language": req.language}


def mark_selected(db, patient_id, message_text) -> str | None:
    """Called when a message is sent with source=prediction: records which suggestion was used."""
    msg = normalize(message_text)
    for p in db.predictions.find({"patient_id": patient_id, "selected_sentence": None, "created_at": {"$gte": utcnow() - timedelta(minutes=30)}}).sort("created_at", -1).limit(10):
        for s in p["suggested_sentences"]:
            if normalize(s) and normalize(s) in msg:
                db.predictions.update_one({"_id": p["_id"]}, {"$set": {"selected_sentence": s}})
                return s
    return None
