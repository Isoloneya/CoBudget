from typing import Annotated, Any

from pydantic import BeforeValidator, StringConstraints


def _blank_to_none(value: Any) -> Any:
    """Порожній рядок або рядок із пробілів трактуємо як відсутнє значення (NULL)."""
    if isinstance(value, str):
        value = value.strip()
        return value or None
    return value


Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)]


def optional_text(max_length: int):
    return Annotated[
        Annotated[str, StringConstraints(max_length=max_length)] | None,
        BeforeValidator(_blank_to_none),
    ]


def reject_explicit_null(value: Any, field_name: str) -> Any:
    if value is None:
        raise ValueError(f"Поле {field_name} не може бути порожнім")
    return value
