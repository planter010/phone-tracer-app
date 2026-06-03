"""WiFi session model — tracks a customer's connection to a hotspot."""

from __future__ import annotations

import uuid
from dataclasses import dataclass, field
from datetime import datetime, timezone
from enum import Enum
from typing import Optional


class SessionStatus(Enum):
    ACTIVE = "active"
    EXPIRED = "expired"
    DISCONNECTED = "disconnected"


@dataclass
class Session:
    """A single connection session between a customer and a hotspot."""

    user_id: str
    hotspot_id: str
    plan_id: str
    id: str = field(default_factory=lambda: str(uuid.uuid4()))
    status: SessionStatus = SessionStatus.ACTIVE
    started_at: datetime = field(default_factory=lambda: datetime.now(timezone.utc))
    ended_at: Optional[datetime] = None
    data_used_mb: float = 0.0
    mac_address: str = ""

    def end(self) -> None:
        if self.status != SessionStatus.ACTIVE:
            raise ValueError("Session is not active.")
        self.status = SessionStatus.DISCONNECTED
        self.ended_at = datetime.now(timezone.utc)

    def expire(self) -> None:
        if self.status != SessionStatus.ACTIVE:
            raise ValueError("Session is not active.")
        self.status = SessionStatus.EXPIRED
        self.ended_at = datetime.now(timezone.utc)

    def record_data_usage(self, mb: float) -> None:
        if mb < 0:
            raise ValueError("Data usage cannot be negative.")
        self.data_used_mb += mb

    @property
    def duration_seconds(self) -> Optional[float]:
        if self.ended_at is None:
            return None
        return (self.ended_at - self.started_at).total_seconds()

    @property
    def is_active(self) -> bool:
        return self.status == SessionStatus.ACTIVE
