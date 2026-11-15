import logging
import os
import secrets
from dataclasses import dataclass

from dotenv import load_dotenv

load_dotenv()
log = logging.getLogger("hopevoice")


def _bool(name: str, default: bool) -> bool:
    return os.getenv(name, str(default)).strip().lower() in ("1", "true", "yes", "on")


@dataclass(frozen=True)
class Settings:
    app_env: str
    mongodb_uri: str
    database_name: str
    jwt_secret_key: str
    jwt_algorithm: str
    access_token_expire_minutes: int
    reset_token_expire_minutes: int
    frontend_urls: list
    rate_limit_enabled: bool
    alert_cooldown_seconds: int
    prediction_default_limit: int
    prediction_max_limit: int = 10

    @property
    def is_dev(self) -> bool:
        return self.app_env != "production"


def load_settings() -> Settings:
    env = os.getenv("APP_ENV", "development").lower()
    secret = os.getenv("JWT_SECRET_KEY", "").strip()
    if env == "production" and len(secret) < 32:
        raise RuntimeError("JWT_SECRET_KEY must be set to a random value of at least 32 characters in production")
    if not secret:
        secret = secrets.token_urlsafe(48)
        log.warning("JWT_SECRET_KEY is not set: using a temporary random secret. Logins will not survive a restart.")
    urls = [u.strip().rstrip("/") for u in os.getenv("FRONTEND_URL", "http://localhost:5173").split(",") if u.strip()]
    return Settings(
        app_env=env,
        mongodb_uri=os.getenv("MONGODB_URI", "mongodb://localhost:27017"),
        database_name=os.getenv("DATABASE_NAME", "hopevoice"),
        jwt_secret_key=secret,
        jwt_algorithm=os.getenv("JWT_ALGORITHM", "HS256"),
        access_token_expire_minutes=int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "30")),
        reset_token_expire_minutes=int(os.getenv("RESET_TOKEN_EXPIRE_MINUTES", "30")),
        frontend_urls=urls,
        rate_limit_enabled=_bool("RATE_LIMIT_ENABLED", True),
        alert_cooldown_seconds=int(os.getenv("ALERT_COOLDOWN_SECONDS", "30")),
        prediction_default_limit=int(os.getenv("PREDICTION_DEFAULT_LIMIT", "6")),
    )


settings = load_settings()
