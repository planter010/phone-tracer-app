"""Tests for BillingService."""

import pytest

from hotspot_app.models.payment import PaymentMethod, PaymentStatus
from hotspot_app.models.plan import Plan, PlanDuration
from hotspot_app.services.billing_service import BillingService


def _plan(**overrides) -> Plan:
    defaults = dict(
        name="Daily 1GB",
        price_tzs=2000,
        duration=PlanDuration.DAILY,
        data_limit_mb=1024,
        speed_mbps=5.0,
    )
    defaults.update(overrides)
    return Plan(**defaults)


@pytest.fixture
def svc() -> BillingService:
    return BillingService()


class TestBillingPlans:
    def test_add_and_get_plan(self, svc: BillingService):
        p = _plan()
        svc.add_plan(p)
        assert svc.get_plan(p.id) is p

    def test_list_active_plans(self, svc: BillingService):
        p1 = _plan(name="A")
        p2 = _plan(name="B")
        p2.deactivate()
        svc.add_plan(p1)
        svc.add_plan(p2)
        active = svc.list_plans(active_only=True)
        assert len(active) == 1

    def test_list_all_plans(self, svc: BillingService):
        p1 = _plan(name="A")
        p2 = _plan(name="B")
        p2.deactivate()
        svc.add_plan(p1)
        svc.add_plan(p2)
        assert len(svc.list_plans(active_only=False)) == 2


class TestBillingPayments:
    def test_initiate_payment(self, svc: BillingService):
        p = _plan()
        svc.add_plan(p)
        pay = svc.initiate_payment("u1", p.id, PaymentMethod.MPESA)
        assert pay.amount_tzs == 2000
        assert pay.status == PaymentStatus.PENDING

    def test_initiate_payment_missing_plan_raises(self, svc: BillingService):
        with pytest.raises(KeyError):
            svc.initiate_payment("u1", "bad", PaymentMethod.MPESA)

    def test_initiate_payment_free_plan_raises(self, svc: BillingService):
        p = _plan(price_tzs=0)
        svc.add_plan(p)
        with pytest.raises(ValueError, match="free plan"):
            svc.initiate_payment("u1", p.id, PaymentMethod.MPESA)

    def test_initiate_payment_inactive_plan_raises(self, svc: BillingService):
        p = _plan()
        p.deactivate()
        svc.add_plan(p)
        with pytest.raises(ValueError, match="inactive"):
            svc.initiate_payment("u1", p.id, PaymentMethod.MPESA)

    def test_complete_payment(self, svc: BillingService):
        p = _plan()
        svc.add_plan(p)
        pay = svc.initiate_payment("u1", p.id, PaymentMethod.TIGO_PESA)
        result = svc.complete_payment(pay.id, "REF001")
        assert result.status == PaymentStatus.COMPLETED
        assert result.reference == "REF001"

    def test_fail_payment(self, svc: BillingService):
        p = _plan()
        svc.add_plan(p)
        pay = svc.initiate_payment("u1", p.id, PaymentMethod.AIRTEL_MONEY)
        result = svc.fail_payment(pay.id)
        assert result.status == PaymentStatus.FAILED

    def test_refund_payment(self, svc: BillingService):
        p = _plan()
        svc.add_plan(p)
        pay = svc.initiate_payment("u1", p.id, PaymentMethod.MPESA)
        svc.complete_payment(pay.id)
        result = svc.refund_payment(pay.id)
        assert result.status == PaymentStatus.REFUNDED

    def test_payments_for_user(self, svc: BillingService):
        p = _plan()
        svc.add_plan(p)
        svc.initiate_payment("u1", p.id, PaymentMethod.MPESA)
        svc.initiate_payment("u1", p.id, PaymentMethod.CASH)
        svc.initiate_payment("u2", p.id, PaymentMethod.MPESA)
        assert len(svc.payments_for_user("u1")) == 2


class TestBillingRevenue:
    def test_total_revenue(self, svc: BillingService):
        p = _plan(price_tzs=3000)
        svc.add_plan(p)
        pay1 = svc.initiate_payment("u1", p.id, PaymentMethod.MPESA)
        pay2 = svc.initiate_payment("u2", p.id, PaymentMethod.TIGO_PESA)
        svc.complete_payment(pay1.id)
        svc.complete_payment(pay2.id)
        # pending payment should not count
        svc.initiate_payment("u3", p.id, PaymentMethod.CASH)
        assert svc.total_revenue_tzs() == 6000

    def test_total_revenue_empty(self, svc: BillingService):
        assert svc.total_revenue_tzs() == 0
