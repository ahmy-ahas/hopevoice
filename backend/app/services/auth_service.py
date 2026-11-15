import logging
from datetime import timedelta

import jwt
from fastapi import HTTPException
from pymongo.errors import DuplicateKeyError

from app.core.config import settings
from app.core.security import (create_access_token, decode_token, hash_password, hash_token, new_connection_code,
                               new_reset_token, verify_password)
from app.models.caregiver import new_caregiver
from app.models.patient import new_patient
from app.models.user import new_user
from app.utils.serializers import serialize
from app.utils.time import utcnow
from bson import ObjectId

log = logging.getLogger("hopevoice.auth")
GENERIC_FORGOT = "If an account exists for that email, a reset link has been sent."


def register(db, data):
    email = data.email.lower()
    if db.users.find_one({"email": email}):
        raise HTTPException(409, "An account with this email already exists")
    user = new_user(data.full_name, email, hash_password(data.password), data.role, data.preferred_language)
    try:
        user["_id"] = db.users.insert_one(user).inserted_id
    except DuplicateKeyError:
        raise HTTPException(409, "An account with this email already exists")
    if data.role == "patient":
        for _ in range(8):  # connection codes are unique; retry on the (very unlikely) collision
            try:
                db.patients.insert_one(new_patient(user["_id"], new_connection_code(), data.profile_information, data.preferred_language))
                break
            except DuplicateKeyError:
                continue
    else:
        db.caregivers.insert_one(new_caregiver(user["_id"]))
    return serialize(user)


def login(db, data):
    user = db.users.find_one({"email": data.email.lower()})
    ok = verify_password(data.password, user["password_hash"] if user else None)
    if not user or not ok:
        raise HTTPException(401, "Incorrect email or password")
    if not user.get("is_active", True):
        raise HTTPException(403, "This account has been disabled")
    token, expires = create_access_token(str(user["_id"]), user["role"])
    return {"access_token": token, "token_type": "bearer", "expires_in": expires}


def authenticate_token(db, token: str):
    """Shared by REST and WebSocket auth. Returns (user, claims)."""
    try:
        claims = decode_token(token)
    except jwt.ExpiredSignatureError:
        raise HTTPException(401, "Token has expired", headers={"WWW-Authenticate": "Bearer"})
    except jwt.PyJWTError:
        raise HTTPException(401, "Invalid authentication token", headers={"WWW-Authenticate": "Bearer"})
    try:
        uid = ObjectId(claims["sub"])
    except Exception:
        raise HTTPException(401, "Invalid authentication token")
    user = db.users.find_one({"_id": uid})
    if not user or not user.get("is_active", True):
        raise HTTPException(401, "Invalid authentication token")
    changed = user.get("password_changed_at")
    if changed and claims["iat"] < int(changed.timestamp()):
        raise HTTPException(401, "Token is no longer valid. Log in again.")
    return user, claims


def forgot_password(db, email: str):
    """Always answers the same way (no account enumeration). Development returns the token so no email provider is needed."""
    out = {"message": GENERIC_FORGOT}
    user = db.users.find_one({"email": email.lower()})
    if not user or not user.get("is_active", True):
        return out
    raw, hashed = new_reset_token()
    db.users.update_one({"_id": user["_id"]}, {"$set": {"reset_token_hash": hashed, "reset_expires_at": utcnow() + timedelta(minutes=settings.reset_token_expire_minutes)}})
    if settings.is_dev:
        out["reset_token"] = raw
        out["reset_url"] = f"{settings.frontend_urls[0]}/reset-password?token={raw}"
        log.info("DEV password reset link for %s: %s", email, out["reset_url"])
    else:
        deliver_reset_email(user["email"], raw)
    return out


def deliver_reset_email(email: str, raw_token: str) -> None:
    """PRODUCTION HOOK. Send `{FRONTEND_URL}/reset-password?token=<raw_token>` with any provider you choose
    (SMTP, SES, Mailgun...). Never log the token. Until implemented no email leaves the server."""
    log.warning("Password reset requested for %s but no email provider is configured (see README).", email)


def reset_password(db, token: str, new_password: str):
    now = utcnow()
    user = db.users.find_one_and_update(
        {"reset_token_hash": hash_token(token), "reset_expires_at": {"$gt": now}},
        {"$set": {"password_hash": hash_password(new_password), "password_changed_at": now, "updated_at": now},
         "$unset": {"reset_token_hash": "", "reset_expires_at": ""}},
    )
    if not user:
        raise HTTPException(400, "This reset link is invalid or has expired")
    return {"message": "Password updated. You can now log in."}
