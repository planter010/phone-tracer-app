"""East Africa Time (EAT / UTC+3) helpers."""

from __future__ import annotations

from datetime import datetime, timezone, timedelta

EAT = timezone(timedelta(hours=3))


def now_eat() -> datetime:
    """Return the current datetime in EAT."""
    return datetime.now(EAT)


def to_eat(dt: datetime) -> datetime:
    """Convert any aware datetime to EAT."""
    if dt.tzinfo is None:
        raise ValueError("Cannot convert a naive datetime; supply tzinfo.")
    return dt.astimezone(EAT)
