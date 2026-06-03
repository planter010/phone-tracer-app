"""Voucher / access code model."""

from __future__ import annotations

import secrets
import string
import uuid
from dataclasses import dataclass, field
from datetime import datetime, timezone
from enum import Enum
from typing import Optional


class VoucherStatus(Enum):
    AVAILABLE = "available"
    REDEEMED = "redeemed"
    EXPIRED = "expired"
    REVOKED = "revoked"


def _generate_code(length: int = 8) -> str:
    alphabet = string.ascii_uppercase + string.digits
    return "-".join(
        "".join(secrets.choice(alphabet) for _ in range(4))
        for _ in range(length // 4)
    )


@dataclass
class Voucher:
    """A redeemable voucher code tied to a plan."""

    plan_id: str
    hotspot_id: str
    id: str = field(default_factory=lambda: str(uuid.uuid4()))
    code: str = field(default_factory=_generate_code)
    status: VoucherStatus = VoucherStatus.AVAILABLE
    created_at: datetime = field(default_factory=lambda: datetime.now(timezone.utc))
    redeemed_at: Optional[datetime] = None
    redeemed_by: Optional[str] = None

    def redeem(self, user_id: str) -> None:
        if self.status != VoucherStatus.AVAILABLE:
            raise ValueError(f"Voucher is not available (status={self.status.value}).")
        self.status = VoucherStatus.REDEEMED
        self.redeemed_at = datetime.now(timezone.utc)
        self.redeemed_by = user_id

    def revoke(self) -> None:
        if self.status == VoucherStatus.REDEEMED:
            raise ValueError("Cannot revoke a redeemed voucher.")
        self.status = VoucherStatus.REVOKED

    def expire(self) -> None:
        if self.status != VoucherStatus.AVAILABLE:
            raise ValueError("Only available vouchers can be expired.")
        self.status = VoucherStatus.EXPIRED

    @property
    def is_usable(self) -> bool:
        return self.status == VoucherStatus.AVAILABLE
