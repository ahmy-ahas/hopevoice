from typing import Optional

from pydantic import BaseModel, EmailStr, Field, field_validator

from app.schemas.common import Lang
from app.utils.validators import validate_profile_information


class RegisterRequest(BaseModel):
    full_name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    role: str = Field(pattern="^(patient|caregiver)$")
    preferred_language: Lang = "en"
    profile_information: Optional[dict[str, str]] = None

    @field_validator("full_name")
    @classmethod
    def _strip(cls, v):
        v = " ".join(v.split())
        if len(v) < 2:
            raise ValueError("Full name is too short")
        return v

    profile_check = field_validator("profile_information")(lambda cls, v: validate_profile_information(v))


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    token: str = Field(min_length=10, max_length=200)
    new_password: str = Field(min_length=8, max_length=128)
