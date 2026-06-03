"""Tests for VoucherService."""

import pytest

from hotspot_app.models.voucher import VoucherStatus
from hotspot_app.services.voucher_service import VoucherService


@pytest.fixture
def svc() -> VoucherService:
    return VoucherService()


class TestVoucherServiceGeneration:
    def test_generate_single(self, svc: VoucherService):
        vouchers = svc.generate("p1", "h1")
        assert len(vouchers) == 1
        assert svc.get(vouchers[0].id) is vouchers[0]

    def test_generate_batch(self, svc: VoucherService):
        vouchers = svc.generate("p1", "h1", count=10)
        assert len(vouchers) == 10
        codes = {v.code for v in vouchers}
        assert len(codes) == 10

    def test_generate_zero_raises(self, svc: VoucherService):
        with pytest.raises(ValueError, match="at least 1"):
            svc.generate("p1", "h1", count=0)


class TestVoucherServiceLookup:
    def test_find_by_code(self, svc: VoucherService):
        vouchers = svc.generate("p1", "h1")
        found = svc.find_by_code(vouchers[0].code)
        assert found is vouchers[0]

    def test_find_by_code_missing(self, svc: VoucherService):
        assert svc.find_by_code("XXXX-YYYY") is None

    def test_list_by_hotspot(self, svc: VoucherService):
        svc.generate("p1", "h1", count=3)
        svc.generate("p1", "h2", count=2)
        assert len(svc.list_by_hotspot("h1")) == 3

    def test_list_by_hotspot_with_status_filter(self, svc: VoucherService):
        vouchers = svc.generate("p1", "h1", count=3)
        svc.redeem(vouchers[0].code, "u1")
        available = svc.list_by_hotspot("h1", VoucherStatus.AVAILABLE)
        assert len(available) == 2

    def test_available_count(self, svc: VoucherService):
        vouchers = svc.generate("p1", "h1", count=5)
        svc.redeem(vouchers[0].code, "u1")
        assert svc.available_count("h1") == 4


class TestVoucherServiceRedeem:
    def test_redeem(self, svc: VoucherService):
        vouchers = svc.generate("p1", "h1")
        v = svc.redeem(vouchers[0].code, "u1")
        assert v.status == VoucherStatus.REDEEMED
        assert v.redeemed_by == "u1"

    def test_redeem_missing_code_raises(self, svc: VoucherService):
        with pytest.raises(KeyError, match="not found"):
            svc.redeem("BAD-CODE", "u1")

    def test_redeem_already_redeemed_raises(self, svc: VoucherService):
        vouchers = svc.generate("p1", "h1")
        svc.redeem(vouchers[0].code, "u1")
        with pytest.raises(ValueError, match="not available"):
            svc.redeem(vouchers[0].code, "u2")


class TestVoucherServiceRevoke:
    def test_revoke(self, svc: VoucherService):
        vouchers = svc.generate("p1", "h1")
        result = svc.revoke(vouchers[0].id)
        assert result.status == VoucherStatus.REVOKED

    def test_revoke_missing_raises(self, svc: VoucherService):
        with pytest.raises(KeyError):
            svc.revoke("nonexistent")
