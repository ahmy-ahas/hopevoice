import asyncio
import logging
import time

from fastapi import APIRouter, HTTPException, WebSocket
from starlette.concurrency import run_in_threadpool
from starlette.websockets import WebSocketDisconnect
from bson import ObjectId

from app.core.database import get_db
from app.services import alert_service, auth_service, caregiver_service
from app.services.websocket_manager import ck, manager, pk

router = APIRouter()
log = logging.getLogger("hopevoice.ws")


def _status(pid, online):
    return {"type": "patient_status", "data": {"patient_id": str(pid), "online": online}}


def _entity(role, ident, user):
    db = get_db()
    try:
        oid = ObjectId(ident)
    except Exception:
        return None
    return db.patients.find_one({"_id": oid, "user_id": user["_id"]}) if role == "patient" else db.caregivers.find_one({"_id": oid, "user_id": user["_id"]})


async def _authorize(ws: WebSocket, role: str, ident: str):
    """Token comes from ?token=. Rejected sockets are closed before the handshake completes."""
    try:
        user, claims = await run_in_threadpool(auth_service.authenticate_token, get_db(), ws.query_params.get("token", ""))
    except HTTPException:
        await ws.close(code=4401)
        return None
    entity = await run_in_threadpool(_entity, role, ident, user) if user["role"] == role else None
    if not entity:
        await ws.close(code=4403)
        return None
    return entity, claims["exp"]


async def _pump(ws: WebSocket, exp: int):
    """Keeps the socket open, answers pings, and closes it when the token expires."""
    while True:
        remaining = exp - time.time()
        if remaining <= 0:
            await ws.close(code=4401)
            return
        try:
            msg = await asyncio.wait_for(ws.receive(), timeout=min(remaining, 45))
        except asyncio.TimeoutError:
            continue
        if msg["type"] == "websocket.disconnect":
            return
        if msg.get("text") and "ping" in msg["text"]:
            await ws.send_json({"type": "pong"})


@router.websocket("/ws/patient/{patient_id}")
async def patient_ws(ws: WebSocket, patient_id: str):
    auth = await _authorize(ws, "patient", patient_id)
    if not auth:
        return
    patient, exp = auth
    await ws.accept()
    keys = [ck(c) for c in patient.get("caregiver_ids", [])]
    if manager.connect(pk(patient["_id"]), ws):
        await manager.send_many(keys, _status(patient["_id"], True))
    try:
        await _pump(ws, exp)
    except (WebSocketDisconnect, RuntimeError):
        pass
    finally:
        if manager.disconnect(pk(patient["_id"]), ws):
            await manager.send_many(keys, _status(patient["_id"], False))


@router.websocket("/ws/caregiver/{caregiver_id}")
async def caregiver_ws(ws: WebSocket, caregiver_id: str):
    auth = await _authorize(ws, "caregiver", caregiver_id)
    if not auth:
        return
    cg, exp = auth
    await ws.accept()
    key = ck(cg["_id"])
    manager.connect(key, ws)
    try:
        db = get_db()
        for p in await run_in_threadpool(caregiver_service.connected_patients, db, cg):
            await ws.send_json(_status(p["_id"], manager.is_online(pk(p["_id"]))))
        pending = await run_in_threadpool(alert_service.pending_for_caregiver, db, cg["_id"])
        names = {}
        for a in pending:  # alerts raised while no caregiver was connected are delivered now
            u = await run_in_threadpool(lambda a=a: db.users.find_one({"_id": db.patients.find_one({"_id": a["patient_id"]})["user_id"]}))
            await ws.send_json(alert_service.alert_event(a, (u or {}).get("full_name", "")))
        await run_in_threadpool(alert_service.mark_sent, db, [a["_id"] for a in pending])
        await _pump(ws, exp)
    except (WebSocketDisconnect, RuntimeError):
        pass
    finally:
        manager.disconnect(key, ws)
