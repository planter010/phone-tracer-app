"""Validation helpers for Tanzanian data."""

from __future__ import annotations

import re

TZ_PHONE_RE = re.compile(r"^\+255\d{9}$")
MAC_RE = re.compile(r"^([0-9A-Fa-f]{2}:){5}[0-9A-Fa-f]{2}$|^([0-9A-Fa-f]{2}-){5}[0-9A-Fa-f]{2}$")


def validate_tz_phone(phone: str) -> bool:
    """Return True if phone matches +255XXXXXXXXX."""
    return bool(TZ_PHONE_RE.match(phone))


def validate_mac_address(mac: str) -> bool:
    """Return True if mac matches XX:XX:XX:XX:XX:XX or XX-XX-XX-XX-XX-XX."""
    return bool(MAC_RE.match(mac))
