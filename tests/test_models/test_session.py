"""Tests for the Session model."""

import pytest
from datetime import datetime, timezone

from hotspot_app.models.session import Session, SessionStatus


class TestSessionCreation:
    def test_defaults(self):
        s = Session(user_id="u1", hotspot_id="h1", plan_id="p1")
        assert s.status == SessionStatus.ACTIVE
        assert s.data_used_mb == 0.0
        assert s.ended_at is None
        assert s.is_active is True

    def test_duration_none_when_active(self):
        s = Session(user_id="u1", hotspot_id="h1", plan_id="p1")
        assert s.duration_seconds is None


class TestSessionLifecycle:
    def test_end_session(self):
        s = Session(user_id="u1", hotspot_id="h1", plan_id="p1")
        s.end()
        assert s.status == SessionStatus.DISCONNECTED
        assert s.ended_at is not None
        assert s.is_active is False

    def test_expire_session(self):
        s = Session(user_id="u1", hotspot_id="h1", plan_id="p1")
        s.expire()
        assert s.status == SessionStatus.EXPIRED

    def test_end_already_ended_raises(self):
        s = Session(user_id="u1", hotspot_id="h1", plan_id="p1")
        s.end()
        with pytest.raises(ValueError, match="not active"):
            s.end()

    def test_expire_already_ended_raises(self):
        s = Session(user_id="u1", hotspot_id="h1", plan_id="p1")
        s.end()
        with pytest.raises(ValueError, match="not active"):
            s.expire()

    def test_duration_after_end(self):
        s = Session(user_id="u1", hotspot_id="h1", plan_id="p1")
        s.end()
        assert s.duration_seconds is not None
        assert s.duration_seconds >= 0


class TestSessionDataUsage:
    def test_record_data(self):
        s = Session(user_id="u1", hotspot_id="h1", plan_id="p1")
        s.record_data_usage(100.5)
        assert s.data_used_mb == 100.5

    def test_record_data_accumulates(self):
        s = Session(user_id="u1", hotspot_id="h1", plan_id="p1")
        s.record_data_usage(50)
        s.record_data_usage(30)
        assert s.data_used_mb == 80

    def test_negative_data_raises(self):
        s = Session(user_id="u1", hotspot_id="h1", plan_id="p1")
        with pytest.raises(ValueError, match="negative"):
            s.record_data_usage(-10)
