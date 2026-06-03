"""Internet plan / package model with TZS pricing."""

from __future__ import annotations

import uuid
from dataclasses import dataclass, field
from enum import Enum


class PlanDuration(Enum):
    HOURLY = "hourly"
    DAILY = "daily"
    WEEKLY = "weekly"
    MONTHLY = "monthly"


@dataclass
class Plan:
    """A purchasable internet plan (priced in TZS)."""

    name: str
    price_tzs: int
    duration: PlanDuration
    data_limit_mb: float
    speed_mbps: float
    id: str = field(default_factory=lambda: str(uuid.uuid4()))
    is_active: bool = True
    description: str = ""

    def __post_init__(self) -> None:
        self._validate()

    def _validate(self) -> None:
        if self.price_tzs < 0:
            raise ValueError("Price cannot be negative.")
        if self.data_limit_mb <= 0:
            raise ValueError("Data limit must be positive.")
        if self.speed_mbps <= 0:
            raise ValueError("Speed must be positive.")

    def deactivate(self) -> None:
        self.is_active = False

    def activate(self) -> None:
        self.is_active = True

    def update_price(self, new_price_tzs: int) -> None:
        if new_price_tzs < 0:
            raise ValueError("Price cannot be negative.")
        self.price_tzs = new_price_tzs

    @property
    def price_display(self) -> str:
        return f"TZS {self.price_tzs:,}"
