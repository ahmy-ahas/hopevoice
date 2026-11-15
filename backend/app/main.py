import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pymongo.errors import ConnectionFailure, DuplicateKeyError, PyMongoError

from app.core.config import settings
from app.core.database import get_db, init_indexes
from app.routers import activity, alerts, auth, calibration, caregivers, emotions, messages, patients, phrases, predictions, usage, websockets
from app.services.phrase_service import seed_defaults

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
log = logging.getLogger("hopevoice")


@asynccontextmanager
async def lifespan(app: FastAPI):
    try:
        db = get_db()
        init_indexes(db)
        n = seed_defaults(db)
        log.info("Database ready (%d default phrases added)", n)
    except PyMongoError:
        log.exception("MongoDB is not reachable at startup. Requests will fail with 503 until it is.")
    yield


app = FastAPI(title="HopeVoice API", version="1.0.0", lifespan=lifespan,
              description="Backend for HopeVoice, an assistive communication system. In-app alerts need an active connected session and are not a guaranteed emergency service.")
app.add_middleware(CORSMiddleware, allow_origins=settings.frontend_urls, allow_credentials=True, allow_methods=["*"], allow_headers=["*"])

for r in (auth, patients, caregivers, messages, predictions, phrases, calibration, emotions, alerts, activity, usage):
    app.include_router(r.router, prefix="/api/v1")
app.include_router(websockets.router)


@app.exception_handler(DuplicateKeyError)
async def _dup(request: Request, exc: DuplicateKeyError):
    return JSONResponse({"detail": "This record already exists"}, status_code=409)


@app.exception_handler(ConnectionFailure)
async def _down(request: Request, exc: ConnectionFailure):
    log.error("Database connection failure: %s", exc)
    return JSONResponse({"detail": "The database is unavailable. Try again shortly."}, status_code=503)


@app.exception_handler(PyMongoError)
async def _db(request: Request, exc: PyMongoError):
    log.exception("Database error")
    return JSONResponse({"detail": "A database error occurred."}, status_code=500)


@app.exception_handler(Exception)
async def _unhandled(request: Request, exc: Exception):
    log.exception("Unhandled error on %s", request.url.path)
    return JSONResponse({"detail": "Internal server error"}, status_code=500)


@app.get("/health", tags=["Health"])
def health():
    try:
        get_db().command("ping")
        return {"status": "ok", "database": "up"}
    except Exception:  # noqa: BLE001
        return JSONResponse({"status": "degraded", "database": "down"}, status_code=503)
