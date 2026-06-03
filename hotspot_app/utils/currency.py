"""TZS currency helpers."""

from __future__ import annotations

import re


def format_tzs(amount: int) -> str:
    """Format an integer amount as a TZS string, e.g. 'TZS 5,000'."""
    if amount < 0:
        return f"-TZS {abs(amount):,}"
    return f"TZS {amount:,}"


def parse_tzs(text: str) -> int:
    """Parse a TZS string like 'TZS 5,000' or '5000' into an integer."""
    cleaned = re.sub(r"[^\d\-]", "", text)
    if not cleaned or cleaned == "-":
        raise ValueError(f"Cannot parse TZS amount from: {text!r}")
    return int(cleaned)
