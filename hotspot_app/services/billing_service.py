"""Billing service with Tanzanian mobile-money support."""

from __future__ import annotations

from typing import Dict, List, Optional

from hotspot_app.models.payment import Payment, PaymentMethod, PaymentStatus
from hotspot_app.models.plan import Plan


class BillingService:
    """Handles plan management and payments (TZS)."""

    def __init__(self) -> None:
        self._plans: Dict[str, Plan] = {}
        self._payments: Dict[str, Payment] = {}

    # ── plan management ──────────────────────────────────────────────

    def add_plan(self, plan: Plan) -> Plan:
        self._plans[plan.id] = plan
        return plan

    def get_plan(self, plan_id: str) -> Optional[Plan]:
        return self._plans.get(plan_id)

    def list_plans(self, active_only: bool = True) -> List[Plan]:
        if active_only:
            return [p for p in self._plans.values() if p.is_active]
        return list(self._plans.values())

    # ── payment processing ───────────────────────────────────────────

    def initiate_payment(
        self,
        user_id: str,
        plan_id: str,
        method: PaymentMethod,
    ) -> Payment:
        plan = self._plans.get(plan_id)
        if plan is None:
            raise KeyError(f"Plan {plan_id} not found.")
        if not plan.is_active:
            raise ValueError("Cannot pay for an inactive plan.")
        if plan.price_tzs == 0:
            raise ValueError("Cannot initiate payment for a free plan.")
        payment = Payment(
            user_id=user_id,
            plan_id=plan_id,
            amount_tzs=plan.price_tzs,
            method=method,
        )
        self._payments[payment.id] = payment
        return payment

    def complete_payment(self, payment_id: str, reference: str = "") -> Payment:
        payment = self._require_payment(payment_id)
        payment.complete(reference)
        return payment

    def fail_payment(self, payment_id: str) -> Payment:
        payment = self._require_payment(payment_id)
        payment.fail()
        return payment

    def refund_payment(self, payment_id: str) -> Payment:
        payment = self._require_payment(payment_id)
        payment.refund()
        return payment

    def get_payment(self, payment_id: str) -> Optional[Payment]:
        return self._payments.get(payment_id)

    def payments_for_user(self, user_id: str) -> List[Payment]:
        return [p for p in self._payments.values() if p.user_id == user_id]

    def total_revenue_tzs(self) -> int:
        return sum(
            p.amount_tzs
            for p in self._payments.values()
            if p.status == PaymentStatus.COMPLETED
        )

    # ── helpers ──────────────────────────────────────────────────────

    def _require_payment(self, payment_id: str) -> Payment:
        payment = self._payments.get(payment_id)
        if payment is None:
            raise KeyError(f"Payment {payment_id} not found.")
        return payment
