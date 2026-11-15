# HopeVoice — Frontend

React + Vite + Tailwind frontend for **HopeVoice**, an assistive communication system for paralysed patients.
It talks only to the FastAPI backend (REST + WebSockets). It contains no fake data: if an endpoint is missing, the UI says so.

## Run

```bash
npm install
cp .env.example .env     # adjust URLs if needed
npm run dev              # http://localhost:5173
npm run build            # production build in dist/
```

`.env`
```
VITE_API_BASE_URL=http://localhost:8000/api/v1
VITE_WS_BASE_URL=ws://localhost:8000
VITE_AUTH_LOGIN_MODE=json      # or "form" for OAuth2 password form (username/password)
```
The FastAPI backend must allow CORS from `http://localhost:5173`.

Eye tracking loads the MediaPipe WASM (jsDelivr) and face model (Google storage) at runtime, so the first start needs internet.
To self-host, set `VITE_MP_WASM_URL` and `VITE_MP_MODEL_URL`. The webcam needs `https://` or `localhost`.

## What is implemented

- **Auth**: login, register (patient / caregiver), forgot + reset password (`/reset-password?token=…`), logout, route guards by role, automatic logout on expired session (401).
- **Patient**: home, virtual keyboard (English + Urdu), backend sentence suggestions, text-to-speech, phrase library (categories, favourites, usage tracking, add phrase), emergency alert with confirmation + 60 s repeat lock, eye calibration, settings.
- **Eye control** (`components/camera/TrackerProvider.jsx`): MediaPipe Face Landmarker → iris/eyelid ratios → least-squares calibration (9 points) → smoothed gaze point. Any element with `data-gaze` can be selected by **dwell** (configurable) or **long blink** (configurable; short natural blinks are ignored). After a selection the same key is locked until the gaze leaves it. Mouse, touch and keyboard always work.
- **Emotion**: expression read-out from MediaPipe blendshapes (happy / sad / angry / neutral / unknown). It is a movement-based estimate, never shown as a diagnosis, can be disabled, and only stable happy/sad/angry results are sent to `POST /emotions` (max once per 30 s per emotion). "Crying/distressed" is not offered because this model has no reliable class for it.
- **Caregiver**: overview, live messages, alerts with acknowledge, activity, history filters (date / type), patient connection, profile. One managed WebSocket with reconnect + backoff.
- **i18n**: English and Urdu (react-i18next), RTL layout, Nastaliq font, language persisted locally and, for patients, on the server.

## Backend contract used

Built against the HopeVoice backend definition (FastAPI, `/api/v1`). Field names are mapped in `src/services/api/normalize.js` and `settingsMap.js`; endpoint calls are in `src/services/api/index.js`.

| Area | Frontend sends / reads |
|---|---|
| Login | `POST /auth/login` `{email,password}` → `{access_token}` (set `VITE_AUTH_LOGIN_MODE=form` if the backend uses the OAuth2 form) |
| Register | `{full_name,email,password,role,preferred_language,profile_information?}` |
| Forgot / reset | `{email}`; `{token,new_password}`. If the forgot response contains `reset_token`/`token` (dev mode) a reset link is shown |
| Messages | send `{patient_id,message_text,language,source: keyboard\|prediction\|phrase}`; read `message_text`, `created_at` |
| Predictions | `{patient_id,input_text,language}` → `{suggestions:[…]}` |
| Phrases | read `text_en`, `text_ur`, `category`, `usage_count`; add `{text_en?,text_ur?,category}`; `POST /phrases/{id}/use` |
| Calibration | `{patient_id,calibration_data:{model,points,error,screen},sensitivity,dwell_time}`; `GET` returns latest |
| Emotions | `{patient_id,expression,confidence}` – only stable happy / sad / angry; `confidence` is the strength of the facial-movement signal (0–1), not a classifier probability |
| Alerts | send `{patient_id,alert_type:"emergency",message,language}`; UI follows the returned `status` (`pending` = saved but not delivered, `sent`, `failed`, `acknowledged`) |
| Activity | read `activity_type`, `description`, `created_at` |
| Caregiver connect | `POST /caregivers/connect-patient` `{connection_code}`; the patient's code is read from `GET /patients/me` (`connection_code`) and shown in patient Settings |
| Settings | `settings` fields: `language, sensitivity, dwell_time (seconds), blink_ms, selection_mode, tts_rate, emotion_detection_enabled, high_contrast, large_text, camera_id, show_preview` |

WebSockets: `/ws/patient/{patient_id}` and `/ws/caregiver/{caregiver_id}` with `?token=<jwt>`. Events handled: `new_message`, `emergency_alert`, `alert_acknowledged` (payloads exactly as in the backend definition). The activity list refetches when any of them arrives. Patient online/offline is shown as "not reported" because the backend defines no presence event (an optional `patient_status` event `{patient_id, online}` is honoured if you add one).

## Notes and limits

- The JWT is kept in `localStorage` so patients stay signed in. An httpOnly cookie issued by the backend would be safer; swap it in `services/api/client.js` if you add one.
- Selecting a phrase speaks it, records its use, **and** sends it to the caregiver (`source: phrase`).
- Access tokens expire (30 min by default) and there is no refresh endpoint: the app warns 5 minutes before and then signs out. Consider a longer expiry for patient accounts.
- Field names the spec leaves open (connection-code field, settings keys, `dwell_time` units, category strings) are guesses; change them in the two mapping files if they differ.
- Eye tracking accuracy depends on lighting, camera position and head movement; it was not tested with real users or against your backend.
- Caregiver language is stored in the browser only (no caregiver settings endpoint in the spec).

## Usage page

After login, patients land on `/patient/usage` and caregivers on `/caregiver/usage`: key figures, activity per day, how messages were written, languages, emergency alerts, top phrases and calibration (patients), a per-patient table (caregivers), and recent activity. Choose 7 / 30 / 90 days. It is also in the navigation as **Usage**, and "Continue" goes to Home / Overview. Data comes from `GET /usage/summary` and `GET /usage/timeline` (see the backend README).

## Guidelines page

After login everyone first sees **Guidelines** (`/patient/guidelines`, `/caregiver/guidelines`): short, role-specific instructions on eye control, writing and speaking, emergency alerts and their statuses, connecting a caregiver, privacy and limits. "Continue to Usage" leads on to the usage page, which leads to Home / Overview. The page stays available from the **Guidelines** link in the navigation. Text is in `src/translations` (`guide.*`, English and Urdu).
