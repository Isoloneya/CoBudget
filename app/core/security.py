from datetime import datetime, timedelta, timezone

import bcrypt
import jwt

from app.core.config import settings

# bcrypt використовує лише перші 72 байти пароля. passlib мовчки обрізав довші паролі, а bcrypt >= 5 кидає
# ValueError (тобто реєстрація та вхід дали б 500). Обрізаємо явно: хеші наявних користувачів лишаються чинними.
_BCRYPT_MAX_BYTES = 72


def _secret(plain_password: str) -> bytes:
    return plain_password.encode("utf-8")[:_BCRYPT_MAX_BYTES]


def hash_password(plain_password: str) -> str:
    return bcrypt.hashpw(_secret(plain_password), bcrypt.gensalt()).decode("ascii")


def verify_password(plain_password: str, password_hash: str) -> bool:
    try:
        return bcrypt.checkpw(_secret(plain_password), password_hash.encode("ascii"))
    except ValueError:  # некоректний формат хеша
        return False


def create_access_token(subject: str) -> str:
    """Create a signed JWT whose subject (`sub`) is the user's id."""
    expire = datetime.now(timezone.utc) + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    payload = {"sub": subject, "exp": expire}
    return jwt.encode(payload, settings.SECRET_KEY, algorithm=settings.ALGORITHM)


def decode_access_token(token: str) -> str:
    """Decode a JWT and return the user id stored in `sub`. Raises jwt.PyJWTError if invalid."""
    payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
    subject = payload.get("sub")
    if not subject:
        raise jwt.InvalidTokenError("Missing subject")
    return subject
