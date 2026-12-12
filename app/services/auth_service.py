from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.exceptions import EmailAlreadyExistsError, InvalidCredentialsError
from app.core.security import create_access_token, hash_password, verify_password
from app.models.user import User
from app.repositories import user_repository


_DUMMY_HASH = hash_password("dummy-password-for-timing")


def register_user(db: Session, email: str, password: str) -> User:
    if user_repository.get_by_email(db, email):
        raise EmailAlreadyExistsError()
    try:
        return user_repository.create(db, email=email, password_hash=hash_password(password))
    except IntegrityError:
        db.rollback()
        raise EmailAlreadyExistsError()


def authenticate_user(db: Session, email: str, password: str) -> User:
    user = user_repository.get_by_email(db, email)
    # Для неіснуючого користувача теж перевіряємо хеш, щоб час відповіді не видавав, чи є такий email.
    password_hash = user.password_hash if user else _DUMMY_HASH
    if not verify_password(password, password_hash) or not user:
        raise InvalidCredentialsError()
    return user


def issue_token_for(user: User) -> str:
    return create_access_token(subject=user.id)
