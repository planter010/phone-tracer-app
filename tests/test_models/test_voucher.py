"""Tests for the Voucher model."""

import pytest

from hotspot_app.models.voucher import Voucher, VoucherStatus


class TestVoucherCreation:
    def test_defaults(self):
        v = Voucher(plan_id="p1", hotspot_id="h1")
        assert v.status == VoucherStatus.AVAILABLE
        assert v.is_usable is True
        assert v.redeemed_at is None
        assert v.redeemed_by is None

    def test_code_generated(self):
        v = Voucher(plan_id="p1", hotspot_id="h1")
        assert len(v.code) > 0
        assert "-" in v.code

    def test_unique_codes(self):
        codes = {Voucher(plan_id="p1", hotspot_id="h1").code for _ in range(20)}
        assert len(codes) == 20


class TestVoucherRedeem:
    def test_redeem(self):
        v = Voucher(plan_id="p1", hotspot_id="h1")
        v.redeem("user1")
        assert v.status == VoucherStatus.REDEEMED
        assert v.redeemed_by == "user1"
        assert v.redeemed_at is not None
        assert v.is_usable is False

    def test_redeem_already_redeemed_raises(self):
        v = Voucher(plan_id="p1", hotspot_id="h1")
        v.redeem("user1")
        with pytest.raises(ValueError, match="not available"):
            v.redeem("user2")


class TestVoucherRevoke:
    def test_revoke_available(self):
        v = Voucher(plan_id="p1", hotspot_id="h1")
        v.revoke()
        assert v.status == VoucherStatus.REVOKED

    def test_revoke_redeemed_raises(self):
        v = Voucher(plan_id="p1", hotspot_id="h1")
        v.redeem("user1")
        with pytest.raises(ValueError, match="Cannot revoke"):
            v.revoke()


class TestVoucherExpire:
    def test_expire(self):
        v = Voucher(plan_id="p1", hotspot_id="h1")
        v.expire()
        assert v.status == VoucherStatus.EXPIRED
        assert v.is_usable is False

    def test_expire_redeemed_raises(self):
        v = Voucher(plan_id="p1", hotspot_id="h1")
        v.redeem("user1")
        with pytest.raises(ValueError, match="Only available"):
            v.expire()
