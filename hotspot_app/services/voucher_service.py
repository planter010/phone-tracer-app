"""Service for creating and redeeming vouchers."""

from __future__ import annotations

from typing import Dict, List, Optional

from hotspot_app.models.voucher import Voucher, VoucherStatus


class VoucherService:
    """In-memory voucher management."""

    def __init__(self) -> None:
        self._vouchers: Dict[str, Voucher] = {}
        self._code_index: Dict[str, str] = {}  # code → voucher_id

    def generate(self, plan_id: str, hotspot_id: str, count: int = 1) -> List[Voucher]:
        if count < 1:
            raise ValueError("Count must be at least 1.")
        vouchers: List[Voucher] = []
        for _ in range(count):
            v = Voucher(plan_id=plan_id, hotspot_id=hotspot_id)
            self._vouchers[v.id] = v
            self._code_index[v.code] = v.id
            vouchers.append(v)
        return vouchers

    def get(self, voucher_id: str) -> Optional[Voucher]:
        return self._vouchers.get(voucher_id)

    def find_by_code(self, code: str) -> Optional[Voucher]:
        vid = self._code_index.get(code)
        if vid is None:
            return None
        return self._vouchers.get(vid)

    def redeem(self, code: str, user_id: str) -> Voucher:
        voucher = self.find_by_code(code)
        if voucher is None:
            raise KeyError(f"Voucher with code {code} not found.")
        voucher.redeem(user_id)
        return voucher

    def revoke(self, voucher_id: str) -> Voucher:
        voucher = self._require(voucher_id)
        voucher.revoke()
        return voucher

    def list_by_hotspot(
        self, hotspot_id: str, status: Optional[VoucherStatus] = None
    ) -> List[Voucher]:
        result = [v for v in self._vouchers.values() if v.hotspot_id == hotspot_id]
        if status is not None:
            result = [v for v in result if v.status == status]
        return result

    def available_count(self, hotspot_id: str) -> int:
        return len(self.list_by_hotspot(hotspot_id, VoucherStatus.AVAILABLE))

    def _require(self, voucher_id: str) -> Voucher:
        voucher = self._vouchers.get(voucher_id)
        if voucher is None:
            raise KeyError(f"Voucher {voucher_id} not found.")
        return voucher
