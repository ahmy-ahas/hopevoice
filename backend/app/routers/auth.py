from fastapi import APIRouter, Depends

from app.core.dependencies import RateLimit, db_dep, get_current_user
from app.schemas.auth import ForgotPasswordRequest, LoginRequest, RegisterRequest, ResetPasswordRequest, TokenResponse
from app.services import auth_service
from app.utils.serializers import serialize

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/register", status_code=201, dependencies=[Depends(RateLimit(10, 60, "register"))])
def register(data: RegisterRequest, db=Depends(db_dep)):
    return auth_service.register(db, data)


@router.post("/login", response_model=TokenResponse, dependencies=[Depends(RateLimit(10, 60, "login"))])
def login(data: LoginRequest, db=Depends(db_dep)):
    return auth_service.login(db, data)


@router.get("/me")
def me(user=Depends(get_current_user)):
    return serialize(user)


@router.post("/forgot-password", dependencies=[Depends(RateLimit(5, 60, "forgot"))])
def forgot(data: ForgotPasswordRequest, db=Depends(db_dep)):
    return auth_service.forgot_password(db, data.email)


@router.post("/reset-password", dependencies=[Depends(RateLimit(10, 60, "reset"))])
def reset(data: ResetPasswordRequest, db=Depends(db_dep)):
    return auth_service.reset_password(db, data.token, data.new_password)
