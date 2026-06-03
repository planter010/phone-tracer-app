"""Tests for timezone utilities."""

import pytest
from datetime import datetime, timezone, timedelta

from hotspot_app.utils.timezone import EAT, now_eat, to_eat


class TestEAT:
    def test_offset(self):
        assert EAT.utcoffset(None) == timedelta(hours=3)


class TestNowEat:
    def test_returns_eat_aware(self):
        dt = now_eat()
        assert dt.tzinfo == EAT

    def test_reasonable_time(self):
        dt = now_eat()
        utc_now = datetime.now(timezone.utc)
        diff = abs((dt - utc_now).total_seconds())
        assert diff < 2  # should be < 1s in practice


class TestToEat:
    def test_from_utc(self):
        utc_dt = datetime(2024, 1, 15, 12, 0, 0, tzinfo=timezone.utc)
        eat_dt = to_eat(utc_dt)
        assert eat_dt.hour == 15
        assert eat_dt.tzinfo == EAT

    def test_naive_raises(self):
        with pytest.raises(ValueError, match="naive"):
            to_eat(datetime(2024, 1, 1, 12, 0))

    def test_from_other_tz(self):
        other_tz = timezone(timedelta(hours=5))
        dt = datetime(2024, 6, 1, 10, 0, tzinfo=other_tz)
        eat_dt = to_eat(dt)
        assert eat_dt.hour == 8  # 10:00 +5 = 05:00 UTC → 08:00 EAT
