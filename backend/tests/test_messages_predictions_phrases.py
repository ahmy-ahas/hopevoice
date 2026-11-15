def test_message_create_history_filters(client, linked):
    p, c = linked
    r = p.post("/messages", {"patient_id": p.id, "message_text": "  I need water  ", "language": "en", "source": "keyboard"})
    assert r.status_code == 201
    m = r.json()
    assert m["message_text"] == "I need water" and m["created_at"].endswith("Z") and m["id"]
    p.post("/messages", {"patient_id": p.id, "message_text": "مجھے پانی چاہیے", "language": "ur", "source": "phrase"})
    assert p.post("/messages", {"patient_id": p.id, "message_text": "   ", "language": "en"}).status_code == 422
    assert p.post("/messages", {"patient_id": p.id, "message_text": "x", "language": "fr"}).status_code == 422
    assert len(p.get("/messages").json()) == 2
    assert [x["language"] for x in c.get("/messages", params={"patient_id": p.id, "language": "ur"}).json()] == ["ur"]
    assert len(c.get("/messages", params={"patient_id": p.id, "source": "keyboard"}).json()) == 1
    assert len(c.get("/messages", params={"patient_id": p.id, "limit": 1}).json()) == 1
    assert len(c.get("/messages", params={"patient_id": p.id, "date": m["created_at"][:10]}).json()) == 2
    assert c.get("/messages", params={"patient_id": p.id, "date_from": "2999-01-01"}).json() == []
    assert c.get("/messages", params={"limit": 1000, "patient_id": p.id}).status_code == 422
    assert c.get(f"/messages/{m['id']}").json()["message_text"] == "I need water"
    assert c.get("/messages/not-an-id").status_code == 404
    assert "message_sent" in {a["activity_type"] for a in c.get("/activity", params={"patient_id": p.id}).json()}


def test_message_for_other_patient_forbidden(client, patient):
    from tests.conftest import Acct
    other = Acct(client, "patient")
    assert patient.post("/messages", {"patient_id": other.id, "message_text": "hi", "language": "en"}).status_code == 403


def test_predictions_english_urdu_and_edge_cases(client, patient):
    s = patient.post("/predictions/suggest", {"patient_id": patient.id, "input_text": "I am", "language": "en"}).json()
    assert s["language"] == "en" and "I am hungry" in s["suggestions"] and all(x.lower().startswith("i am") or "i am" in x.lower() for x in s["suggestions"])
    assert len(s["suggestions"]) <= 6
    assert len(patient.post("/predictions/suggest", {"patient_id": patient.id, "input_text": "I am", "language": "en", "limit": 2}).json()["suggestions"]) == 2
    ur = patient.post("/predictions/suggest", {"patient_id": patient.id, "input_text": "مجھے پ", "language": "ur"}).json()["suggestions"]
    assert "مجھے پانی چاہیے" in ur
    assert patient.post("/predictions/suggest", {"patient_id": patient.id, "input_text": "", "language": "en"}).json()["suggestions"]  # empty input -> common sentences
    assert patient.post("/predictions/suggest", {"patient_id": patient.id, "input_text": "zzzqx", "language": "en"}).json()["suggestions"] == []
    assert patient.post("/predictions/suggest", {"patient_id": patient.id, "input_text": "I need water", "language": "en"}).json()["suggestions"].count("I need water") == 0


def test_prediction_history_usage_and_selection(client, patient):
    patient.post("/messages", {"patient_id": patient.id, "message_text": "I am hungry for pizza", "language": "en"})
    out = patient.post("/predictions/suggest", {"patient_id": patient.id, "input_text": "I am hun", "language": "en"}).json()["suggestions"]
    assert "I am hungry for pizza" in out  # the patient's own history is used
    patient.post("/messages", {"patient_id": patient.id, "message_text": "I am hungry", "language": "en", "source": "prediction"})
    from app.core.database import get_db
    pred = get_db().predictions.find_one({"input_text": "I am hun"})
    assert pred["selected_sentence"] == "I am hungry" or pred["selected_sentence"] == "I am hungry for pizza"
    assert "prediction_selected" in {a["activity_type"] for a in patient.get("/activity").json()}


def test_phrases_seed_is_idempotent_and_language_filter(client, patient, db):
    from app.services.phrase_service import DEFAULTS, seed_defaults
    n = db.phrases.count_documents({})
    assert n == len(DEFAULTS) and seed_defaults(db) == 0 and db.phrases.count_documents({}) == n
    en = patient.get("/phrases", params={"language": "en"}).json()
    assert {p["category"] for p in en} == {"basic_needs", "medical_needs", "emergency", "general_communication"}
    assert any(p["text_ur"] == "مجھے پانی چاہیے۔" for p in en)
    assert en[0]["category"] == "basic_needs"
    assert patient.get("/phrases", params={"category": "Emergency"}).json()[0]["category"] == "emergency"


def test_phrase_usage_custom_and_privacy(client, patient):
    from tests.conftest import Acct
    ph = next(p for p in patient.get("/phrases").json() if p["text_en"] == "I need water.")
    r = patient.post(f"/phrases/{ph['id']}/use").json()
    patient.post(f"/phrases/{ph['id']}/use")
    assert r["usage_count"] == 1
    other = Acct(client, "patient")
    assert next(p for p in other.get("/phrases").json() if p["id"] == ph["id"])["usage_count"] == 0  # usage is per patient
    assert patient.get("/phrases").json()[0]["id"] == ph["id"]  # most used first inside its category
    c = patient.post("/phrases", {"text_en": "Open the curtains", "category": "General communication"})
    assert c.status_code == 201 and c.json()["category"] == "general_communication" and not c.json()["is_default"]
    assert patient.post("/phrases", {"text_en": "open the curtains", "category": "x"}).status_code == 409
    assert patient.post("/phrases", {"category": "x"}).status_code == 422
    assert not any(p["text_en"] == "Open the curtains" for p in other.get("/phrases").json())  # custom phrases are private
    assert other.post(f"/phrases/{c.json()['id']}/use").status_code == 404
    assert "phrase_selected" in {a["activity_type"] for a in patient.get("/activity").json()}
