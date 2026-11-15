from app.utils.time import utcnow

COLLECTION = "phrases"
CATEGORY_ORDER = ["basic_needs", "medical_needs", "emergency", "general_communication"]


def canonical_category(c: str) -> str:
    s = c.strip().lower()
    for key, hint in (("basic_needs", "basic"), ("medical_needs", "medic"), ("emergency", "emerg"), ("general_communication", "general")):
        if hint in s:
            return key
    return "_".join(s.split()) or "general_communication"


def new_phrase(text_en, text_ur, category, owner_patient_id=None, is_default=False, seed_key=None):
    doc = {"text_en": text_en, "text_ur": text_ur, "category": canonical_category(category), "is_default": is_default,
           "usage_count": 0, "usage_by_patient": {}, "is_active": True, "owner_patient_id": owner_patient_id, "created_at": utcnow()}
    if seed_key:
        doc["seed_key"] = seed_key
    return doc
