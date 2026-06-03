"""Tests for the Plan model."""

import pytest

from hotspot_app.models.plan import Plan, PlanDuration


class TestPlanCreation:
    def test_valid_plan(self):
        p = Plan(
            name="Daily 1GB",
            price_tzs=2000,
            duration=PlanDuration.DAILY,
            data_limit_mb=1024,
            speed_mbps=5.0,
        )
        assert p.name == "Daily 1GB"
        assert p.price_tzs == 2000
        assert p.is_active is True

    def test_negative_price_raises(self):
        with pytest.raises(ValueError, match="Price"):
            Plan(
                name="Bad",
                price_tzs=-100,
                duration=PlanDuration.DAILY,
                data_limit_mb=1024,
                speed_mbps=5.0,
            )

    def test_zero_data_limit_raises(self):
        with pytest.raises(ValueError, match="Data limit"):
            Plan(
                name="Bad",
                price_tzs=1000,
                duration=PlanDuration.DAILY,
                data_limit_mb=0,
                speed_mbps=5.0,
            )

    def test_zero_speed_raises(self):
        with pytest.raises(ValueError, match="Speed"):
            Plan(
                name="Bad",
                price_tzs=1000,
                duration=PlanDuration.DAILY,
                data_limit_mb=1024,
                speed_mbps=0,
            )


class TestPlanActions:
    def _make_plan(self) -> Plan:
        return Plan(
            name="Test",
            price_tzs=5000,
            duration=PlanDuration.WEEKLY,
            data_limit_mb=2048,
            speed_mbps=10.0,
        )

    def test_deactivate(self):
        p = self._make_plan()
        p.deactivate()
        assert p.is_active is False

    def test_activate(self):
        p = self._make_plan()
        p.deactivate()
        p.activate()
        assert p.is_active is True

    def test_update_price(self):
        p = self._make_plan()
        p.update_price(3000)
        assert p.price_tzs == 3000

    def test_update_price_negative_raises(self):
        p = self._make_plan()
        with pytest.raises(ValueError, match="Price"):
            p.update_price(-1)

    def test_price_display(self):
        p = self._make_plan()
        assert p.price_display == "TZS 5,000"

    def test_all_durations(self):
        for dur in PlanDuration:
            p = Plan(
                name="X",
                price_tzs=100,
                duration=dur,
                data_limit_mb=1,
                speed_mbps=1,
            )
            assert p.duration == dur
