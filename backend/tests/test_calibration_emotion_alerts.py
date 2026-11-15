import pytest
from starlette.websockets import WebSocketDisconnect

from tests.conftest import Acct

CAL = {"model": {"x": [0.5, -3, 0], "y": [0.5, 0, 3]}, "points": [{"target_x": 0.1, "target_y": 0.1}], "error": 0.05}


def test_calibration_save_latest_update(client, patient):
    assert patient.get("/calibration").status_code == 404
    r = patient.post("/calibration", {"patient_id": patient.id, "calibration_data": CAL, "sensitivity": 1.2, "dwell_time": 2})
    assert r.status_code == 201
    cid = r.json()["id"]
    assert patient.get("/calibration").json()["calibration_data"]["model"]["x"][1] == -3
    u = patient.patch(f"/calibration/{cid}", {"dwell_time": 3})
    assert u.status_code == 200 and u.json()["dwell_time"] == 3 and u.json()["sensitivity"] == 1.2
    assert patient.patch(f"/calibration/{cid}", {}).status_code == 422
    assert patient.post("/calibration", {"patient_id": patient.id, "calibration_data": CAL, "sensitivity": 9}).status_code == 422
    assert "calibration_completed" in {a["activity_type"] for a in patient.get("/activity").json()}


def test_calibration_ownership(client, patient):
    other = Acct(client, "patient")
    cid = patient.post("/calibration", {"patient_id": patient.id, "calibration_data": CAL}).json()["id"]
    assert other.patch(f"/calibration/{cid}", {"dwell_time": 1}).status_code == 403
    assert other.post("/calibration", {"patient_id": patient.id, "calibration_data": CAL}).status_code == 403
    assert other.get("/calibration", params={"patient_id": patient.id}).status_code == 403


def test_emotions(client, patient, db):
    ok = patient.post("/emotions", {"patient_id": patient.id, "expression": "happy", "confidence": 0.85})
    assert ok.status_code == 201 and ok.json()["stored"] is True
    assert patient.post("/emotions", {"patient_id": patient.id, "expression": "neutral", "confidence": 0.1}).status_code == 201
    assert patient.post("/emotions", {"patient_id": patient.id, "expression": "ecstatic", "confidence": 0.5}).status_code == 422
    assert patient.post("/emotions", {"patient_id": patient.id, "expression": "happy", "confidence": 1.5}).status_code == 422
    assert db.emotion_events.count_documents({}) == 2
    patient.patch(f"/patients/{patient.id}/settings", {"emotion_detection_enabled": False})
    off = patient.post("/emotions", {"patient_id": patient.id, "expression": "sad", "confidence": 0.9}).json()
    assert off["stored"] is False and db.emotion_events.count_documents({}) == 2


def test_alert_pending_when_no_caregiver_online(client, linked):
    p, c = linked
    r = p.post("/alerts", {"patient_id": p.id, "alert_type": "emergency", "message": "Help"})
    assert r.status_code == 201 and r.json()["status"] == "pending" and r.json()["patient_name"] == "Pat Ient"
    dup = p.post("/alerts", {"patient_id": p.id, "message": "Help again"}).json()
    assert dup["id"] == r.json()["id"] and dup["duplicate"] is True  # accidental repeat does not create a second alert
    assert len(c.get("/alerts", params={"patient_id": p.id}).json()) == 1
    assert c.get("/alerts", params={"patient_id": p.id, "status": "pending"}).json()[0]["id"] == r.json()["id"]


def test_alert_without_any_caregiver_is_pending(client, patient):
    assert patient.post("/alerts", {"patient_id": patient.id}).json()["status"] == "pending"


def test_alert_delivery_and_acknowledgement_over_websocket(client, linked):
    p, c = linked
    with client.websocket_connect(f"/ws/caregiver/{c.id}?token={c.token}") as cws, client.websocket_connect(f"/ws/patient/{p.id}?token={p.token}") as pws:
        # presence + patient messages reach the caregiver in real time
        seen = {cws.receive_json()["type"] for _ in range(2)}
        assert seen == {"patient_status"}
        p.post("/messages", {"patient_id": p.id, "message_text": "I need water", "language": "en"})
        ev = cws.receive_json()
        assert ev["type"] == "new_message" and ev["data"]["message_text"] == "I need water" and ev["data"]["patient_id"] == p.id
        a = p.post("/alerts", {"patient_id": p.id, "message": "Patient needs help"}).json()
        assert a["status"] == "sent"
        ev = cws.receive_json()
        assert ev["type"] == "emergency_alert" and ev["data"]["alert_id"] == a["id"] and ev["data"]["status"] == "sent"
        ack = c.patch(f"/alerts/{a['id']}/acknowledge")
        assert ack.status_code == 200 and ack.json()["status"] == "acknowledged" and ack.json()["acknowledged_at"]
        pev = pws.receive_json()
        assert pev["type"] == "alert_acknowledged" and pev["data"]["alert_id"] == a["id"] and pev["data"]["status"] == "acknowledged"
        assert c.patch(f"/alerts/{a['id']}/acknowledge").json()["status"] == "acknowledged"  # idempotent
    types = [x["activity_type"] for x in c.get("/activity", params={"patient_id": p.id}).json()]
    assert "emergency_alert_created" in types and "emergency_alert_acknowledged" in types


def test_pending_alert_delivered_when_caregiver_connects(client, linked):
    p, c = linked
    a = p.post("/alerts", {"patient_id": p.id}).json()
    assert a["status"] == "pending"
    with client.websocket_connect(f"/ws/caregiver/{c.id}?token={c.token}") as cws:
        types = []
        while "emergency_alert" not in types:
            types.append(cws.receive_json()["type"])
    assert c.get("/alerts", params={"patient_id": p.id}).json()[0]["status"] == "sent"


def test_acknowledge_authorization(client, linked):
    p, c = linked
    a = p.post("/alerts", {"patient_id": p.id}).json()
    assert p.patch(f"/alerts/{a['id']}/acknowledge").status_code == 403
    assert Acct(client, "caregiver").patch(f"/alerts/{a['id']}/acknowledge").status_code == 403
    assert c.patch("/alerts/000000000000000000000000/acknowledge").status_code == 404


def test_activity_pagination_and_access(client, linked):
    p, c = linked
    for i in range(5):
        p.post("/messages", {"patient_id": p.id, "message_text": f"m{i}", "language": "en"})
    page1 = c.get("/activity", params={"patient_id": p.id, "limit": 2}).json()
    page2 = c.get("/activity", params={"patient_id": p.id, "limit": 2, "skip": 2}).json()
    assert len(page1) == 2 and len(page2) == 2 and not {x["id"] for x in page1} & {x["id"] for x in page2}
    assert all(x["activity_type"] == "message_sent" for x in c.get("/activity", params={"patient_id": p.id, "activity_type": "message_sent"}).json())
    assert c.get("/activity", params={"patient_id": p.id, "date_from": "2999-01-01"}).json() == []


def test_websocket_authorization(client, linked):
    p, c = linked
    other = Acct(client, "patient")
    for url in (f"/ws/patient/{p.id}", f"/ws/patient/{p.id}?token=bad", f"/ws/patient/{p.id}?token={other.token}",
                f"/ws/patient/{p.id}?token={c.token}", f"/ws/caregiver/{c.id}?token={p.token}", f"/ws/caregiver/{p.id}?token={c.token}"):
        with pytest.raises(WebSocketDisconnect):
            with client.websocket_connect(url):
                pass


def test_caregiver_only_receives_own_patients_events(client, linked):
    p, c = linked
    stranger = Acct(client, "caregiver")
    with client.websocket_connect(f"/ws/caregiver/{stranger.id}?token={stranger.token}") as sws, client.websocket_connect(f"/ws/caregiver/{c.id}?token={c.token}") as cws:
        cws.receive_json()  # initial status of linked patient
        p.post("/messages", {"patient_id": p.id, "message_text": "private", "language": "en"})
        assert cws.receive_json()["data"]["message_text"] == "private"
        sws.send_text("ping")
        assert sws.receive_json()["type"] == "pong"  # the stranger got nothing but the pong
