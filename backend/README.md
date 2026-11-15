# HopeVoice — Backend (FastAPI + MongoDB)

Backend for the HopeVoice assistive communication system. It matches the React frontend contract exactly
(routes, field names, WebSocket events, alert statuses). Python 3.11+, FastAPI, PyMongo, PyJWT, Argon2 (pwdlib). No paid services.

## Quick start

```bash
python -m venv .venv && source .venv/bin/activate      # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env                                   # then set JWT_SECRET_KEY (see below)
python scripts/seed.py                                 # optional: indexes + default phrases (also runs at startup)
uvicorn app.main:app --reload
```

- API: http://localhost:8000/api/v1 · Swagger: http://localhost:8000/docs · Health: http://localhost:8000/health
- Needs MongoDB: local Community Edition (`MONGODB_URI=mongodb://localhost:27017`) or Atlas (`mongodb+srv://…`).
- Generate a secret: `python -c "import secrets; print(secrets.token_urlsafe(48))"`.
  If `JWT_SECRET_KEY` is empty in development a temporary one is used (logins reset on restart). With `APP_ENV=production` the server refuses to start without a secret of 32+ characters.

Frontend `.env`: `VITE_API_BASE_URL=http://localhost:8000/api/v1`, `VITE_WS_BASE_URL=ws://localhost:8000`. Set `FRONTEND_URL` here to the frontend origin (comma-separate several).

## Tests

```bash
pytest                      # runs against an isolated in-memory MongoDB (mongomock): never touches real data
TEST_MONGODB_URI=mongodb://localhost:27017 pytest   # optional: real MongoDB, uses a throw-away database that is dropped afterwards
```
30 tests cover auth, JWT, roles, ownership, caregiver connection, messages, predictions, phrases, calibration, emotions, alerts, acknowledgement, activity and WebSocket authorization/events.

## Contract with the frontend

| Endpoint | Notes |
|---|---|
| `POST /auth/register` | `{full_name,email,password,role,preferred_language,profile_information?}` → user. Patients get a private **connection code** |
| `POST /auth/login` | JSON `{email,password}` → `{access_token,token_type,expires_in}` (frontend default mode) |
| `GET /auth/me` | user |
| `POST /auth/forgot-password`, `/reset-password` | `{email}` / `{token,new_password}` — see *Password reset* |
| `GET /patients/me` | includes `id`, `profile_information`, `connection_code` (owner only) |
| `GET/PATCH /patients/{id}`, `/settings` | owner; caregivers read-only and never see the connection code |
| `GET /caregivers/me`, `GET /caregivers/patients` | |
| `POST /caregivers/connect-patient` | `{connection_code}` |
| `POST/GET /messages`, `GET /messages/{id}` | `{patient_id,message_text,language,source}`; filters `patient_id, language, source, date, date_from, date_to, skip, limit(≤100)` |
| `POST /predictions/suggest` | `{patient_id,input_text,language,limit?}` → `{suggestions,language}` |
| `GET/POST /phrases`, `POST /phrases/{id}/use` | `text_en`, `text_ur`, `category`, per-patient `usage_count` |
| `POST/GET/PATCH /calibration` | `{patient_id,calibration_data,sensitivity,dwell_time(seconds)}`; GET returns the latest (404 if none) |
| `POST /emotions` | `{patient_id,expression,confidence}` |
| `POST/GET /alerts`, `PATCH /alerts/{id}/acknowledge` | see *Emergency alerts* |
| `GET /activity` | `activity_type, description, metadata, created_at`; filters `patient_id, activity_type, date…, skip, limit` |

Settings keys (`PATCH /patients/{id}/settings`, unknown keys are rejected): `language, sensitivity(0.5–2), dwell_time(0.3–10 s), blink_ms, selection_mode(dwell|blink), tts_rate, emotion_detection_enabled, high_contrast, large_text, camera_id, show_preview`.

Errors are always `{"detail": "..."}` (422 returns FastAPI's list). IDs are strings, timestamps are UTC ISO-8601 ending in `Z`.

### WebSockets
`/ws/patient/{patient_id}?token=<jwt>` and `/ws/caregiver/{caregiver_id}?token=<jwt>` (ids are the `id` from `/patients/me` / `/caregivers/me`).
Rejected sockets are closed with 4401 (bad/expired token) or 4403 (wrong role / not yours). Sockets are closed when the token expires. Send `ping` to receive `{"type":"pong"}`.

Events: `new_message`, `emergency_alert`, `alert_acknowledged` (payloads exactly as in the specification, plus `source`, `patient_name`, `alert_type`) and `patient_status` `{patient_id, online}` (presence, sent to a patient's caregivers). Events go only to the patient's own connected caregivers (and the patient for acknowledgements). Several sockets per user are supported; dead ones are dropped.

### Emergency alerts
`status` always reflects reality: `pending` = saved, but no caregiver session was reachable; `sent` = pushed to at least one live caregiver session; `failed` = a delivery attempt errored; `acknowledged` = a caregiver acknowledged. Alerts left `pending` are delivered when a linked caregiver connects. A repeat alert within `ALERT_COOLDOWN_SECONDS` (default 30) returns the existing alert (`"duplicate": true`) instead of notifying again.
**These are in-app alerts that need an active connected browser session. This is not a guaranteed emergency medical notification service.**

### Sentence prediction
`app/ai/` is a **dataset-driven** predictor: prefix and word matching over the seeded phrases, a small bilingual sentence dataset (`app/ai/data/sentences.json`) and the patient's own message history, ranked by that patient's usage. It is not a generative model. To add a local NLP model, implement `BasePredictor` and register it with `prediction_service.set_predictor(...)`.

### Emotions
Stores expression estimates computed in the browser. No video is received or analysed. Stored only when the patient's `emotion_detection_enabled` setting is on; otherwise `{"stored": false}` is returned.

## Security notes
- Argon2 password hashes, never returned. JWT (HS256) with `sub, role, iat, exp`; tokens issued before a password reset are rejected. Default lifetime 30 min with no refresh endpoint — consider a longer lifetime for patient accounts.
- Caregivers only access patients connected on both sides (patient's `caregiver_ids` and caregiver's `connected_patient_ids`); patients only their own data; caregivers cannot write patient data.
- Connection codes: 10 characters from an unambiguous alphabet, shown only to the patient, connect endpoint rate-limited. Anyone holding the code can connect as a caregiver, so tell patients to share it only with trusted people.
- Rate limits (in memory, per IP) on login, register, forgot/reset and connect. Use a gateway or Redis if you run several workers.
- WebSocket connections and the rate limiter are per process: run a single worker, or add a message broker, to scale out.

## Password reset
Development (`APP_ENV=development`): `POST /auth/forgot-password` also returns `reset_token` and `reset_url`, and logs the URL, so no email provider is needed. The frontend shows that link.
Production: the response is always generic and no token is returned. Implement `deliver_reset_email()` in `app/services/auth_service.py` with any provider (SMTP, SES, Mailgun, …) to send `{FRONTEND_URL}/reset-password?token=<token>`. Tokens are stored hashed, single-use, expire after `RESET_TOKEN_EXPIRE_MINUTES`.

## Collections
`users, patients, caregivers, messages, phrases, alerts, activity_logs, predictions, calibration_profiles` as specified, plus `emotion_events`. Phrases also carry `owner_patient_id` (custom phrases are private to that patient) and `seed_key` (makes seeding idempotent). Indexes are created at startup.

## Layout
`app/core` (config, security, database, dependencies) · `app/models` · `app/schemas` · `app/routers` · `app/services` · `app/ai` · `app/utils` · `tests` · `scripts/seed.py`

## Usage API (usage page)

Powers the page shown right after login. Both endpoints need a Bearer token. Patients see their own usage; caregivers see the patients connected to them (all, or one with `patient_id`; 403 for anyone else's).

| Endpoint | Query | Returns |
|---|---|---|
| `GET /api/v1/usage/summary` | `days` (1–365, default 30), `tz_offset` (minutes east of UTC, default 0, e.g. 300 for Pakistan), `patient_id` (caregivers) | messages (total, by source, by language, average words), alerts (total, acknowledged, open, failed, average response time), prediction acceptance, phrase uses, top phrases (patients), calibration info (patients), emotion estimate counts, activity totals by type, recent activity, per-patient breakdown (caregivers) |
| `GET /api/v1/usage/timeline` | same | zero-filled per-day counts `{date, messages, phrases, alerts, total}` for charts |

Everything is computed from stored records (messages, alerts, predictions, activity_logs, emotion_events, calibration_profiles). Days are bucketed in the time zone given by `tz_offset`. Response schemas are in Swagger at `/docs` under **Usage** (`app/schemas/usage.py`, logic in `app/services/usage_service.py`).
