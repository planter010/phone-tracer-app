"""User / Customer model."""

from __future__ import annotations

import re
import uuid
from dataclasses import dataclass, field
from datetime import datetime, timezone
from enum import Enum
from typing import Optional

# Tanzanian phone number: +255 followed by 9 digits
TZ_PHONE_RE = re.compile(r"^\+255\d{9}$")


class UserRole(Enum):
    ADMIN = "admin"
    OPERATOR = "operator"
    CUSTOMER = "customer"


@dataclass
class User:
    """A user of the hotspot system (admin, operator, or customer)."""

    name: str
    phone: str
    role: UserRole = UserRole.CUSTOMER
    id: str = field(default_factory=lambda: str(uuid.uuid4()))
    email: Optional[str] = None
    is_active: bool = True
    created_at: datetime = field(default_factory=lambda: datetime.now(timezone.utc))

    def __post_init__(self) -> None:
        self.validate_phone(self.phone)

    @staticmethod
    def validate_phone(phone: str) -> None:
        if not TZ_PHONE_RE.match(phone):
            raise ValueError(
                f"Invalid Tanzanian phone number: {phone}. "
                "Expected format: +255XXXXXXXXX"
            )

    def deactivate(self) -> None:
        self.is_active = False

    def activate(self) -> None:
        self.is_active = True

    def change_role(self, new_role: UserRole) -> None:
        self.role = new_role
