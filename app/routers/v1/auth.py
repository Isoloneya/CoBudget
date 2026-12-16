from fastapi import APIRouter, Depends, Request, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session

from app.core.rate_limit import client_ip, enforce
from app.db.session import get_db
from app.schemas.user import Token, UserCreate, UserOut
from app.services import auth_service

router = APIRouter(prefix="/auth", tags=["auth"])

LOGIN_WINDOW = 15 * 60


@router.post("/register", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def register(payload: UserCreate, request: Request, db: Session = Depends(get_db)):
    enforce("register", client_ip(request), limit=10, window_seconds=60 * 60)
    return auth_service.register_user(db, email=payload.email, password=payload.password)


@router.post("/login", response_model=Token)
def login(request: Request, form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    enforce("login-ip", client_ip(request), limit=30, window_seconds=LOGIN_WINDOW)
    enforce("login-email", form_data.username.strip().lower(), limit=10, window_seconds=LOGIN_WINDOW)
    user = auth_service.authenticate_user(db, email=form_data.username, password=form_data.password)
    return Token(access_token=auth_service.issue_token_for(user))