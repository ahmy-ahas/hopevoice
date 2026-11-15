from tests.conftest import Acct


def test_patient_profile_and_update(client, patient):
    assert patient.me["full_name"] == "Pat Ient" and "settings" not in patient.me
    r = patient.patch(f"/patients/{patient.id}", {"profile_information": {"phone": "123", "condition": "ALS"}})
    assert r.status_code == 200 and r.json()["profile_information"]["condition"] == "ALS"
    assert patient.patch(f"/patients/{patient.id}", {"role": "admin"}).status_code == 422


def test_settings_roundtrip_and_activity(client, patient):
    s = patient.get(f"/patients/{patient.id}/settings").json()
    assert s["dwell_time"] == 1.5 and s["selection_mode"] == "dwell"
    r = patient.patch(f"/patients/{patient.id}/settings", {"dwell_time": 2.5, "language": "ur", "emotion_detection_enabled": False})
    assert r.status_code == 200 and r.json()["dwell_time"] == 2.5
    assert patient.get(f"/patients/{patient.id}/settings").json()["language"] == "ur"
    types = {a["activity_type"] for a in patient.get("/activity").json()}
    assert {"language_changed", "settings_updated"} <= types
    assert patient.patch(f"/patients/{patient.id}/settings", {"dwell_time": 99}).status_code == 422
    assert patient.patch(f"/patients/{patient.id}/settings", {"evil": 1}).status_code == 422


def test_patients_cannot_see_each_other(client, patient):
    other = Acct(client, "patient")
    assert other.get(f"/patients/{patient.id}").status_code == 403
    assert other.get(f"/patients/{patient.id}/settings").status_code == 403
    assert other.patch(f"/patients/{patient.id}", {"full_name": "Hacker"}).status_code == 403
    assert other.get("/messages", params={"patient_id": patient.id}).status_code == 403


def test_caregiver_connection(client, patient, caregiver):
    assert caregiver.post("/caregivers/connect-patient", {"connection_code": "WRONGCODE1"}).status_code == 404
    assert caregiver.get(f"/patients/{patient.id}").status_code == 403  # not connected yet
    r = caregiver.post("/caregivers/connect-patient", {"connection_code": patient.me["connection_code"].lower()})
    assert r.status_code == 200 and r.json()["full_name"] == "Pat Ient" and "connection_code" not in r.json()
    assert caregiver.post("/caregivers/connect-patient", {"connection_code": patient.me["connection_code"]}).status_code == 200  # idempotent
    lst = caregiver.get("/caregivers/patients").json()
    assert [x["id"] for x in lst] == [patient.id]
    g = caregiver.get(f"/patients/{patient.id}").json()
    assert "connection_code" not in g and "email" not in g
    assert caregiver.patch(f"/patients/{patient.id}", {"full_name": "No"}).status_code == 403
    assert caregiver.patch(f"/patients/{patient.id}/settings", {"large_text": True}).status_code == 403
    assert caregiver.get(f"/patients/{patient.id}/settings").status_code == 200


def test_unlinked_caregiver_has_no_access(client, linked):
    p, _ = linked
    stranger = Acct(client, "caregiver")
    for url in (f"/patients/{p.id}", "/messages?patient_id=" + p.id, "/alerts?patient_id=" + p.id, "/activity?patient_id=" + p.id):
        assert stranger.get(url).status_code == 403, url
    assert stranger.get("/messages").json() == []  # nothing in scope
