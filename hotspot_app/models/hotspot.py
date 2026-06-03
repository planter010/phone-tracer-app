"""Hotspot / Access Point model."""

from __future__ import annotations

import uuid
from dataclasses import dataclass, field
from datetime import datetime, timezone
from enum import Enum
from typing import Optional


class HotspotStatus(Enum):
    ACTIVE = "active"
    INACTIVE = "inactive"
    MAINTENANCE = "maintenance"


@dataclass
class Hotspot:
    """Represents a physical WiFi hotspot access point."""

    name: str
    location: str
    owner_id: str
    id: str = field(default_factory=lambda: str(uuid.uuid4()))
    status: HotspotStatus = HotspotStatus.INACTIVE
    ssid: str = ""
    max_clients: int = 50
    bandwidth_limit_mbps: float = 10.0
    created_at: datetime = field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: Optional[datetime] = None

    def activate(self) -> None:
        if self.status == HotspotStatus.MAINTENANCE:
            raise ValueError("Cannot activate a hotspot under maintenance.")
        self.status = HotspotStatus.ACTIVE
        self.updated_at = datetime.now(timezone.utc)

    def deactivate(self) -> None:
        self.status = HotspotStatus.INACTIVE
        self.updated_at = datetime.now(timezone.utc)

    def set_maintenance(self) -> None:
        self.status = HotspotStatus.MAINTENANCE
        self.updated_at = datetime.now(timezone.utc)

    def update_bandwidth(self, mbps: float) -> None:
        if mbps <= 0:
            raise ValueError("Bandwidth must be positive.")
        self.bandwidth_limit_mbps = mbps
        self.updated_at = datetime.now(timezone.utc)

    def update_max_clients(self, max_clients: int) -> None:
        if max_clients < 1:
            raise ValueError("Max clients must be at least 1.")
        self.max_clients = max_clients
        self.updated_at = datetime.now(timezone.utc)
