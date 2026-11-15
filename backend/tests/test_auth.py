from tests.conftest import Acct


def test_register_patient_and_caregiver(client):
    p, c = Acct(client, "patient"), Acct(client, "caregiver")
    assert p.me["connection_code"] and "password_hash" not in p.me
    assert c.me["connected_patient_ids"] == []


def test_register_validation_and_duplicates(client, patient):
    base = {"full_name": "A B", "email": patient.email, "password": "Str0ng-pass!", "role": "patient"}
    assert client.post("/api/v1/auth/register", json=base).status_code == 409
    assert client.post("/api/v1/auth/register", json={**base, "email": "not-an-email"}).status_code == 422
    assert client.post("/api/v1/auth/register", json={**base, "email": "x@example.com", "password": "short"}).status_code == 422
    assert client.post("/api/v1/auth/register", json={**base, "email": "y@example.com", "role": "admin"}).status_code == 422


def test_login_and_me(client, patient):
    me = patient.get("/auth/me").json()
    assert me["email"] == patient.email and me["role"] == "patient" and "password_hash" not in me
    bad = client.post("/api/v1/auth/login", json={"email": patient.email, "password": "wrong-password"})
    assert bad.status_code == 401 and bad.json()["detail"] == "Incorrect email or password"
    assert client.post("/api/v1/auth/login", json={"email": "nobody@example.com", "password": "whatever1"}).status_code == 401


def test_token_checks(client):
    assert client.get("/api/v1/auth/me").status_code == 401
    assert client.get("/api/v1/auth/me", headers={"Authorization": "Bearer junk"}).status_code == 401


def test_expired_token(client, patient, monkeypatch):
    import jwt
    from datetime import datetime, timedelta, timezone
    from app.core.config import settings
    old = jwt.encode({"sub": patient.me["user_id"], "role": "patient", "iat": 1, "exp": datetime.now(timezone.utc) - timedelta(minutes=1)}, settings.jwt_secret_key, algorithm="HS256")
    r = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {old}"})
    assert r.status_code == 401 and "expired" in r.json()["detail"]


def test_password_reset_flow(client, patient):
    r = client.post("/api/v1/auth/forgot-password", json={"email": patient.email}).json()
    assert "reset_token" in r  # development mode only
    unknown = client.post("/api/v1/auth/forgot-password", json={"email": "ghost@example.com"}).json()
    assert unknown["message"] == r["message"] and "reset_token" not in unknown
    assert client.post("/api/v1/auth/reset-password", json={"token": r["reset_token"], "new_password": "Brand-new-pass1"}).status_code == 200
    assert client.post("/api/v1/auth/reset-password", json={"token": r["reset_token"], "new_password": "Another-pass12"}).status_code == 400  # single use
    assert client.post("/api/v1/auth/login", json={"email": patient.email, "password": "Brand-new-pass1"}).status_code == 200


def test_role_based_authorization(client, linked):
    p, c = linked
    assert c.get("/patients/me").status_code == 403
    assert p.get("/caregivers/me").status_code == 403
    assert c.post("/messages", {"patient_id": p.id, "message_text": "hi", "language": "en"}).status_code == 403
    assert p.post("/caregivers/connect-patient", {"connection_code": "ABCDEFGH"}).status_code == 403


def test_health(client):
    assert client.get("/health").json() == {"status": "ok", "database": "up"}
