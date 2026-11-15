from fastapi import HTTPException
from pymongo import ReturnDocument

from app.ai.phrase_ranker import normalize
from app.models.phrase import CATEGORY_ORDER, canonical_category, new_phrase
from app.services.access import authorize_patient, own_patient
from app.services.activity_service import log_activity
from app.utils.serializers import serialize
from app.utils.validators import parse_oid

DEFAULTS = [
    ("basic_needs", "water", "I need water.", "مجھے پانی چاہیے۔"), ("basic_needs", "hungry", "I am hungry.", "مجھے بھوک لگی ہے۔"),
    ("basic_needs", "thirsty", "I am thirsty.", "مجھے پیاس لگی ہے۔"), ("basic_needs", "tired", "I am tired.", "مجھے تھکن محسوس ہو رہی ہے۔"),
    ("basic_needs", "sleep", "I need to sleep.", "مجھے سونا ہے۔"), ("basic_needs", "bathroom", "I need to use the bathroom.", "مجھے واش روم جانا ہے۔"),
    ("basic_needs", "cold", "I am cold.", "مجھے سردی لگ رہی ہے۔"), ("basic_needs", "hot", "I am hot.", "مجھے گرمی لگ رہی ہے۔"),
    ("medical_needs", "pain", "I am in pain.", "مجھے درد ہو رہا ہے۔"), ("medical_needs", "medicine", "I need medicine.", "مجھے دوا چاہیے۔"),
    ("medical_needs", "doctor", "Please call the doctor.", "براہ کرم ڈاکٹر کو بلائیں۔"), ("medical_needs", "uncomfortable", "I feel uncomfortable.", "مجھے بے آرامی محسوس ہو رہی ہے۔"),
    ("medical_needs", "dizzy", "I feel dizzy.", "مجھے چکر آ رہے ہیں۔"), ("medical_needs", "breathe", "I find it hard to breathe.", "مجھے سانس لینے میں دشواری ہے۔"),
    ("medical_needs", "position", "Please adjust my position.", "براہ کرم میری پوزیشن تبدیل کریں۔"),
    ("emergency", "help", "I need help.", "مجھے مدد چاہیے۔"), ("emergency", "quickly", "Please come quickly.", "براہ کرم جلدی آئیں۔"),
    ("emergency", "caregiver", "Call my caregiver.", "میرے نگہبان کو بلائیں۔"),
    ("general_communication", "yes", "Yes.", "جی ہاں۔"), ("general_communication", "no", "No.", "نہیں۔"),
    ("general_communication", "thanks", "Thank you.", "شکریہ۔"), ("general_communication", "okay", "I am okay.", "میں ٹھیک ہوں۔"),
    ("general_communication", "wait", "Please wait.", "براہ کرم انتظار کریں۔"), ("general_communication", "repeat", "Please repeat.", "براہ کرم دوبارہ کہیں۔"),
    ("general_communication", "love", "I love you.", "مجھے آپ سے محبت ہے۔"), ("general_communication", "morning", "Good morning.", "صبح بخیر۔"),
]


def seed_defaults(db) -> int:
    """Idempotent: each default has a unique seed_key, so restarts never duplicate phrases."""
    created = 0
    for cat, key, en, ur in DEFAULTS:
        doc = new_phrase(en, ur, cat, None, True, f"{cat}:{key}")
        r = db.phrases.update_one({"seed_key": doc["seed_key"]}, {"$setOnInsert": doc}, upsert=True)
        created += 1 if r.upserted_id else 0
    return created


def _visible(phrase, patient_id) -> bool:
    return phrase.get("owner_patient_id") in (None, patient_id)


def _view(phrase, patient_id):
    out = serialize(phrase)
    out["total_usage_count"] = phrase.get("usage_count", 0)
    out["usage_count"] = int(phrase.get("usage_by_patient", {}).get(str(patient_id), 0)) if patient_id else phrase.get("usage_count", 0)
    return out


def list_phrases(db, user, language, category, patient_id, active_only):
    pid = None
    if user["role"] == "patient":
        pid = own_patient(db, user)["_id"]
        if patient_id and patient_id != str(pid):
            authorize_patient(db, user, patient_id)  # raises 403
    elif patient_id:
        pid = authorize_patient(db, user, patient_id)["_id"]
    q = {"$or": [{"owner_patient_id": None}] + ([{"owner_patient_id": pid}] if pid else [])}
    if active_only:
        q["is_active"] = True
    if category:
        q["category"] = canonical_category(category)
    if language:
        q["text_ur" if language == "ur" else "text_en"] = {"$nin": [None, ""]}
    rows = [_view(p, pid) for p in db.phrases.find(q)]
    order = {c: i for i, c in enumerate(CATEGORY_ORDER)}
    rows.sort(key=lambda p: (order.get(p["category"], 99), -p["usage_count"], p.get("text_en") or p.get("text_ur") or ""))
    return rows


def create_phrase(db, user, data):
    if user["role"] == "patient":
        patient = own_patient(db, user)
        if data.patient_id and data.patient_id != str(patient["_id"]):
            raise HTTPException(403, "You are not authorized to access this resource")
    else:
        if not data.patient_id:
            raise HTTPException(422, "patient_id is required for caregivers")
        patient = authorize_patient(db, user, data.patient_id)  # read access = connected caregiver
    for p in db.phrases.find({"owner_patient_id": patient["_id"]}):
        if (data.text_en and normalize(p.get("text_en") or "") == normalize(data.text_en)) or (data.text_ur and normalize(p.get("text_ur") or "") == normalize(data.text_ur)):
            raise HTTPException(409, "This phrase already exists")
    doc = new_phrase(data.text_en, data.text_ur, data.category, patient["_id"])
    doc["_id"] = db.phrases.insert_one(doc).inserted_id
    return _view(doc, patient["_id"])


def use_phrase(db, user, phrase_id):
    patient = own_patient(db, user)
    p = db.phrases.find_one({"_id": parse_oid(phrase_id, "phrase", 404), "is_active": True})
    if not p or not _visible(p, patient["_id"]):
        raise HTTPException(404, "Phrase not found")
    p = db.phrases.find_one_and_update({"_id": p["_id"]}, {"$inc": {"usage_count": 1, f"usage_by_patient.{patient['_id']}": 1}}, return_document=ReturnDocument.AFTER)
    log_activity(db, patient["_id"], "phrase_selected", f"Phrase selected: {p.get('text_en') or p.get('text_ur')}", {"phrase_id": str(p["_id"])})
    return _view(p, patient["_id"])
