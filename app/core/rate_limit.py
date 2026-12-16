import time
from threading import Lock

from fastapi import Request

from app.core.config import settings
from app.core.exceptions import TooManyRequestsError


class RateLimiter:
    """Лічильник спроб у пам'яті процесу. Синхронні ендпоінти виконуються в пулі потоків, тому стан захищено блокуванням.

    Це захист від примітивного перебору: у serverless-середовищі стан не спільний між інстансами.
    """

    def __init__(self) -> None:
        self._buckets: dict[str, tuple[int, float]] = {}
        self._lock = Lock()

    def hit(self, key: str, limit: int, window_seconds: int) -> bool:
        now = time.monotonic()
        with self._lock:
            if len(self._buckets) > 5000:
                self._buckets = {k: v for k, v in self._buckets.items() if v[1] > now}
            count, reset_at = self._buckets.get(key, (0, 0.0))
            if reset_at <= now:
                count, reset_at = 0, now + window_seconds
            count += 1
            self._buckets[key] = (count, reset_at)
            return count <= limit

    def reset(self) -> None:
        with self._lock:
            self._buckets.clear()


limiter = RateLimiter()


def client_ip(request: Request) -> str:
    # Береться останній елемент X-Forwarded-For: його дописує найближчий довірений проксі (на Vercel заголовок
    # перезаписується платформою). Перший елемент задає сам клієнт, тож за ним ліміт легко обійти.
    forwarded = request.headers.get("x-forwarded-for", "")
    return forwarded.split(",")[-1].strip() or (request.client.host if request.client else "unknown")


def enforce(scope: str, identifier: str, limit: int, window_seconds: int) -> None:
    if not settings.RATE_LIMIT_ENABLED:
        return
    if not limiter.hit(f"{scope}:{identifier}", limit, window_seconds):
        raise TooManyRequestsError()
