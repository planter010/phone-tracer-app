"""Tests for SessionService."""

import pytest

from hotspot_app.models.session import SessionStatus
from hotspot_app.services.session_service import SessionService


@pytest.fixture
def svc() -> SessionService:
    return SessionService()


class TestSessionServiceLifecycle:
    def test_start(self, svc: SessionService):
        s = svc.start("u1", "h1", "p1", mac_address="AA:BB:CC:DD:EE:FF")
        assert s.user_id == "u1"
        assert s.hotspot_id == "h1"
        assert s.status == SessionStatus.ACTIVE
        assert svc.get(s.id) is s

    def test_end(self, svc: SessionService):
        s = svc.start("u1", "h1", "p1")
        result = svc.end(s.id)
        assert result.status == SessionStatus.DISCONNECTED

    def test_expire(self, svc: SessionService):
        s = svc.start("u1", "h1", "p1")
        result = svc.expire(s.id)
        assert result.status == SessionStatus.EXPIRED

    def test_end_missing_raises(self, svc: SessionService):
        with pytest.raises(KeyError):
            svc.end("nonexistent")


class TestSessionServiceQueries:
    def test_active_for_hotspot(self, svc: SessionService):
        svc.start("u1", "h1", "p1")
        svc.start("u2", "h1", "p1")
        s3 = svc.start("u3", "h1", "p1")
        svc.end(s3.id)
        assert len(svc.active_sessions_for_hotspot("h1")) == 2

    def test_active_for_user(self, svc: SessionService):
        svc.start("u1", "h1", "p1")
        svc.start("u1", "h2", "p1")
        assert len(svc.active_sessions_for_user("u1")) == 2

    def test_sessions_for_hotspot(self, svc: SessionService):
        svc.start("u1", "h1", "p1")
        s2 = svc.start("u2", "h1", "p1")
        svc.end(s2.id)
        assert len(svc.sessions_for_hotspot("h1")) == 2

    def test_get_missing(self, svc: SessionService):
        assert svc.get("nonexistent") is None


class TestSessionServiceUsage:
    def test_record_usage(self, svc: SessionService):
        s = svc.start("u1", "h1", "p1")
        result = svc.record_usage(s.id, 50.0)
        assert result.data_used_mb == 50.0

    def test_record_usage_missing_raises(self, svc: SessionService):
        with pytest.raises(KeyError):
            svc.record_usage("bad", 10.0)
