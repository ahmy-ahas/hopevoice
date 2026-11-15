from tests.conftest import Acct


def _activity(p):
    p.post("/messages", {"patient_id": p.id, "message_text": "I need water please", "language": "en", "source": "keyboard"})
    p.post("/messages", {"patient_id": p.id, "message_text": "مجھے پانی چاہیے", "language": "ur", "source": "phrase"})
    ph = next(x for x in p.get("/phrases").json() if x["text_en"] == "I need water.")
    p.post(f"/phrases/{ph['id']}/use")
    p.post(f"/phrases/{ph['id']}/use")
    p.post("/predictions/suggest", {"patient_id": p.id, "input_text": "I am hun", "language": "en"})
    p.post("/messages", {"patient_id": p.id, "message_text": "I am hungry", "language": "en", "source": "prediction"})
    p.post("/emotions", {"patient_id": p.id, "expression": "happy", "confidence": 0.8})
    p.post("/calibration", {"patient_id": p.id, "calibration_data": {"model": {}}, "sensitivity": 1.2, "dwell_time": 2})
    return ph


def test_patient_summary(client, patient):
    ph = _activity(patient)
    s = patient.get("/usage/summary", params={"days": 7, "tz_offset": 300})
    assert s.status_code == 200, s.text
    s = s.json()
    assert s["scope"] == "patient" and s["days"] == 7 and s["patients_count"] == 1
    assert s["messages"]["total"] == 3
    assert s["messages"]["by_source"] == {"keyboard": 1, "phrase": 1, "prediction": 1}
    assert s["messages"]["by_language"] == {"en": 2, "ur": 1}
    assert s["messages"]["avg_words"] == round((4 + 3 + 3) / 3, 1)
    assert s["phrase_uses"] == 2 and s["top_phrases"][0]["id"] == ph["id"] and s["top_phrases"][0]["uses"] == 2
    assert s["predictions"]["requested"] == 1 and s["predictions"]["selected"] == 1 and s["predictions"]["acceptance_rate"] == 1.0
    assert s["emotion_events"] == {"happy": 1}
    assert s["calibration"]["count"] == 1 and s["calibration"]["dwell_time"] == 2
    assert s["caregivers_connected"] == 0 and s["patients"] == []
    assert s["activity_totals"]["message_sent"] == 3 and len(s["recent_activity"]) == 8
    assert s["member_since"].endswith("Z") and s["last_activity_at"].endswith("Z")


def test_empty_account_is_all_zeros(client, patient):
    s = patient.get("/usage/summary").json()
    assert s["messages"]["total"] == 0 and s["messages"]["avg_words"] == 0
    assert s["alerts"] == {"total": 0, "acknowledged": 0, "open": 0, "failed": 0, "avg_response_seconds": None}
    assert s["predictions"]["acceptance_rate"] is None and s["top_phrases"] == [] and s["last_activity_at"] is None


def test_timeline_zero_filled(client, patient):
    _activity(patient)
    t = patient.get("/usage/timeline", params={"days": 7, "tz_offset": 300}).json()
    assert t["days"] == 7 and len(t["series"]) == 7
    assert sum(d["messages"] for d in t["series"]) == 3 and sum(d["phrases"] for d in t["series"]) == 2
    assert sum(d["total"] for d in t["series"]) >= 8
    assert t["series"][-1]["total"] == sum(d["total"] for d in t["series"])  # everything happened today
    assert [d["date"] for d in t["series"]] == sorted(d["date"] for d in t["series"])


def test_alert_stats_and_caregiver_view(client, linked):
    p, c = linked
    _activity(p)
    with client.websocket_connect(f"/ws/caregiver/{c.id}?token={c.token}") as cws:
        a = p.post("/alerts", {"patient_id": p.id}).json()
        c.patch(f"/alerts/{a['id']}/acknowledge")
    ps = p.get("/usage/summary").json()
    assert ps["alerts"]["total"] == 1 and ps["alerts"]["acknowledged"] == 1 and ps["alerts"]["open"] == 0
    assert ps["alerts"]["avg_response_seconds"] is not None and ps["caregivers_connected"] == 1
    cs = c.get("/usage/summary").json()
    assert cs["scope"] == "caregiver" and cs["patients_count"] == 1 and cs["alerts_acknowledged_by_you"] == 1
    assert cs["messages"]["total"] == 3 and cs["top_phrases"] == [] and cs["calibration"] is None
    row = cs["patients"][0]
    assert row["patient_id"] == p.id and row["full_name"] == "Pat Ient" and row["messages"] == 3 and row["alerts"] == 1 and row["acknowledged"] == 1
    assert c.get("/usage/summary", params={"patient_id": p.id}).json()["messages"]["total"] == 3
    assert sum(d["messages"] for d in c.get("/usage/timeline").json()["series"]) == 3


def test_usage_access_control(client, linked):
    p, c = linked
    other, stranger = Acct(client, "patient"), Acct(client, "caregiver")
    assert client.get("/api/v1/usage/summary").status_code == 401
    assert other.get("/usage/summary", params={"patient_id": p.id}).status_code == 403
    assert stranger.get("/usage/summary", params={"patient_id": p.id}).status_code == 403
    assert stranger.get("/usage/timeline", params={"patient_id": p.id}).status_code == 403
    empty = stranger.get("/usage/summary").json()
    assert empty["patients_count"] == 0 and empty["messages"]["total"] == 0 and empty["patients"] == []
    other.post("/messages", {"patient_id": other.id, "message_text": "secret", "language": "en"})
    assert p.get("/usage/summary").json()["messages"]["total"] == 0  # another patient's data never leaks in


def test_usage_validation(client, patient):
    for params in ({"days": 0}, {"days": 400}, {"tz_offset": 9999}, {"days": "x"}):
        assert patient.get("/usage/summary", params=params).status_code == 422
    assert "/api/v1/usage/summary" in client.get("/openapi.json").json()["paths"]
