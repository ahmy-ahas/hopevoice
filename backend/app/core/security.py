import hashlib
import secrets
from datetime import timedelta

import jwt
from pwdlib import PasswordHash

from app.core.config import settings
from app.utils.time import utcnow

_hasher = PasswordHash.recommended()  # Argon2
_DUMMY = _hasher.hash("hopevoice-dummy-password")
CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"  # no 0/O/1/I


def hash_password(p: str) -> str:
    return _hasher.hash(p)


def verify_password(p: str, hashed: str | None) -> bool:
    """Always does one Argon2 verification so unknown emails cost the same time as wrong passwords."""
    try:
        return _hasher.verify(p, hashed or _DUMMY) and hashed is not None
    except Exception:
        return False


def create_access_token(user_id: str, role: str) -> tuple[str, int]:
    now = utcnow()
    exp = now + timedelta(minutes=settings.access_token_expire_minutes)
    token = jwt.encode({"sub": user_id, "role": role, "iat": int(now.timestamp()), "exp": exp}, settings.jwt_secret_key, algorithm=settings.jwt_algorithm)
    return token, settings.access_token_expire_minutes * 60


def decode_token(token: str) -> dict:
    return jwt.decode(token, settings.jwt_secret_key, algorithms=[settings.jwt_algorithm], options={"require": ["exp", "sub", "iat"]})


def hash_token(raw: str) -> str:
    return hashlib.sha256(raw.encode()).hexdigest()


def new_reset_token() -> tuple[str, str]:
    raw = secrets.token_urlsafe(32)
    return raw, hash_token(raw)


def new_connection_code(length: int = 10) -> str:
    return "".join(secrets.choice(CODE_ALPHABET) for _ in range(length))
