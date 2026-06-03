"""Tests for the Payment model."""

import pytest

from hotspot_app.models.payment import Payment, PaymentMethod, PaymentStatus


class TestPaymentCreation:
    def test_valid_payment(self):
        p = Payment(
            user_id="u1",
            plan_id="p1",
            amount_tzs=5000,
            method=PaymentMethod.MPESA,
        )
        assert p.status == PaymentStatus.PENDING
        assert p.amount_tzs == 5000
        assert p.is_successful is False

    def test_zero_amount_raises(self):
        with pytest.raises(ValueError, match="positive"):
            Payment(
                user_id="u1",
                plan_id="p1",
                amount_tzs=0,
                method=PaymentMethod.MPESA,
            )

    def test_negative_amount_raises(self):
        with pytest.raises(ValueError, match="positive"):
            Payment(
                user_id="u1",
                plan_id="p1",
                amount_tzs=-100,
                method=PaymentMethod.CASH,
            )

    def test_amount_display(self):
        p = Payment(
            user_id="u1",
            plan_id="p1",
            amount_tzs=10000,
            method=PaymentMethod.TIGO_PESA,
        )
        assert p.amount_display == "TZS 10,000"


class TestPaymentLifecycle:
    def _make(self) -> Payment:
        return Payment(
            user_id="u1",
            plan_id="p1",
            amount_tzs=5000,
            method=PaymentMethod.MPESA,
        )

    def test_complete(self):
        p = self._make()
        p.complete("REF123")
        assert p.status == PaymentStatus.COMPLETED
        assert p.reference == "REF123"
        assert p.completed_at is not None
        assert p.is_successful is True

    def test_complete_already_completed_raises(self):
        p = self._make()
        p.complete()
        with pytest.raises(ValueError, match="pending"):
            p.complete()

    def test_fail(self):
        p = self._make()
        p.fail()
        assert p.status == PaymentStatus.FAILED

    def test_fail_completed_raises(self):
        p = self._make()
        p.complete()
        with pytest.raises(ValueError, match="pending"):
            p.fail()

    def test_refund(self):
        p = self._make()
        p.complete()
        p.refund()
        assert p.status == PaymentStatus.REFUNDED

    def test_refund_pending_raises(self):
        p = self._make()
        with pytest.raises(ValueError, match="completed"):
            p.refund()


class TestPaymentMethods:
    def test_all_methods(self):
        for method in PaymentMethod:
            p = Payment(
                user_id="u1", plan_id="p1", amount_tzs=1000, method=method
            )
            assert p.method == method
