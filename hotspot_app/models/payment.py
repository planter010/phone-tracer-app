"""Payment model with Tanzanian mobile money support."""

from __future__ import annotations

import uuid
from dataclasses import dataclass, field
from datetime import datetime, timezone
from enum import Enum
from typing import Optional


class PaymentMethod(Enum):
    MPESA = "mpesa"
    TIGO_PESA = "tigo_pesa"
    AIRTEL_MONEY = "airtel_money"
    CASH = "cash"


class PaymentStatus(Enum):
    PENDING = "pending"
    COMPLETED = "completed"
    FAILED = "failed"
    REFUNDED = "refunded"


@dataclass
class Payment:
    """A payment record (amounts in TZS)."""

    user_id: str
    plan_id: str
    amount_tzs: int
    method: PaymentMethod
    id: str = field(default_factory=lambda: str(uuid.uuid4()))
    status: PaymentStatus = PaymentStatus.PENDING
    reference: str = ""
    created_at: datetime = field(default_factory=lambda: datetime.now(timezone.utc))
    completed_at: Optional[datetime] = None

    def __post_init__(self) -> None:
        if self.amount_tzs <= 0:
            raise ValueError("Payment amount must be positive.")

    def complete(self, reference: str = "") -> None:
        if self.status != PaymentStatus.PENDING:
            raise ValueError("Only pending payments can be completed.")
        self.status = PaymentStatus.COMPLETED
        self.reference = reference
        self.completed_at = datetime.now(timezone.utc)

    def fail(self) -> None:
        if self.status != PaymentStatus.PENDING:
            raise ValueError("Only pending payments can be marked as failed.")
        self.status = PaymentStatus.FAILED

    def refund(self) -> None:
        if self.status != PaymentStatus.COMPLETED:
            raise ValueError("Only completed payments can be refunded.")
        self.status = PaymentStatus.REFUNDED

    @property
    def is_successful(self) -> bool:
        return self.status == PaymentStatus.COMPLETED

    @property
    def amount_display(self) -> str:
        return f"TZS {self.amount_tzs:,}"
