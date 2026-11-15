"""Tests run against an isolated in-memory MongoDB (mongomock) by default.
Set TEST_MONGODB_URI to run them against a real MongoDB instead; a throw-away database is created and dropped."""
import os
import uuid

os.environ.setdefault("APP_ENV", "development")
os.environ["JWT_SECRET_KEY"] = "test-secret-key-test-secret-key-1234567890"
os.environ["RATE_LIMIT_ENABLED"] = "false"
os.environ["ALERT_COOLDOWN_SECONDS"] = "30"

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402

from app.core import database  # noqa: E402
from app.main import app  # noqa: E402


@pytest.fixture()
def db():
    uri = os.getenv("TEST_MONGODB_URI")
    if uri:
        from pymongo import MongoClient
        client = MongoClient(uri, tz_aware=True)
        d = client[f"hopevoice_test_{uuid.uuid4().hex[:8]}"]
        database.set_db(d)
        yield d
        client.drop_database(d.name)
    else:
        import mongomock
        d = mongomock.MongoClient(tz_aware=True)["hopevoice_test"]
        database.set_db(d)
        yield d


@pytest.fixture()
def client(db):
    with TestClient(app) as c:  # lifespan creates indexes and seeds default phrases
        yield c


class Acct:
    def __init__(self, client, role, name="Test User"):
        self.client, self.role = client, role
        self.email = f"{role}-{uuid.uuid4().hex[:6]}@example.com"
        self.password = "Str0ng-pass!"
        r = client.post("/api/v1/auth/register", json={"full_name": name, "email": self.email, "password": self.password, "role": role, "preferred_language": "en"})
        assert r.status_code == 201, r.text
        self.token = client.post("/api/v1/auth/login", json={"email": self.email, "password": self.password}).json()["access_token"]
        self.h = {"Authorization": f"Bearer {self.token}"}
        self.me = client.get("/api/v1/patients/me" if role == "patient" else "/api/v1/caregivers/me", headers=self.h).json()
        self.id = self.me["id"]

    def get(self, url, **kw):
        return self.client.get("/api/v1" + url, headers=self.h, **kw)

    def post(self, url, json=None):
        return self.client.post("/api/v1" + url, headers=self.h, json=json)

    def patch(self, url, json=None):
        return self.client.patch("/api/v1" + url, headers=self.h, json=json)


@pytest.fixture()
def patient(client):
    return Acct(client, "patient", "Pat Ient")


@pytest.fixture()
def caregiver(client):
    return Acct(client, "caregiver", "Care Giver")


@pytest.fixture()
def linked(client, patient, caregiver):
    """A caregiver connected to the patient through the patient's connection code."""
    r = caregiver.post("/caregivers/connect-patient", {"connection_code": patient.me["connection_code"]})
    assert r.status_code == 200, r.text
    return patient, caregiver
