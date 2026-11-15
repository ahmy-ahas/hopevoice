import time
from collections import defaultdict, deque

from fastapi import Depends, HTTPException, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.core.config import settings
from app.core.database import get_db
from app.services import auth_service
from app.utils.validators import FORBIDDEN

bearer = HTTPBearer(auto_error=False)


def db_dep():
    return get_db()


def get_current_user(creds: HTTPAuthorizationCredentials | None = Depends(bearer), db=Depends(db_dep)):
    if not creds:
        raise HTTPException(401, "Not authenticated", headers={"WWW-Authenticate": "Bearer"})
    return auth_service.authenticate_token(db, creds.credentials)[0]


def require_role(role: str):
    def dep(user=Depends(get_current_user)):
        if user["role"] != role:
            raise HTTPException(403, FORBIDDEN)
        return user
    return dep


patient_user = require_role("patient")
caregiver_user = require_role("caregiver")


class RateLimit:
    """Small in-memory sliding window per client IP and scope (single process). Use a gateway/Redis when scaling out."""
    hits: dict = defaultdict(deque)

    def __init__(self, calls: int, seconds: int, scope: str):
        self.calls, self.seconds, self.scope = calls, seconds, scope

    def __call__(self, request: Request):
        if not settings.rate_limit_enabled:
            return
        key = (self.scope, request.client.host if request.client else "unknown")
        q, now = self.hits[key], time.monotonic()
        while q and now - q[0] > self.seconds:
            q.popleft()
        if len(q) >= self.calls:
            raise HTTPException(429, "Too many requests. Try again later.", headers={"Retry-After": str(self.seconds)})
        q.append(now)
