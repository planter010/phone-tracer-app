"""Tests for AnalyticsService."""

from hotspot_app.models.payment import Payment, PaymentMethod, PaymentStatus
from hotspot_app.models.session import Session, SessionStatus
from hotspot_app.services.analytics_service import AnalyticsService


def _session(user_id: str, hotspot_id: str, data_mb: float = 0.0) -> Session:
    s = Session(user_id=user_id, hotspot_id=hotspot_id, plan_id="p1")
    if data_mb:
        s.record_data_usage(data_mb)
    return s


def _payment(amount: int, method: PaymentMethod, completed: bool = True) -> Payment:
    p = Payment(user_id="u1", plan_id="p1", amount_tzs=amount, method=method)
    if completed:
        p.complete()
    return p


class TestHotspotStats:
    def test_basic_stats(self):
        svc = AnalyticsService()
        sessions = [
            _session("u1", "h1", 100),
            _session("u2", "h1", 50),
            _session("u1", "h2", 200),
        ]
        stats = svc.hotspot_stats(sessions)
        assert stats["h1"].total_sessions == 2
        assert stats["h1"].total_data_mb == 150
        assert stats["h1"].unique_users == 2
        assert stats["h2"].total_sessions == 1
        assert stats["h2"].unique_users == 1

    def test_active_sessions_count(self):
        svc = AnalyticsService()
        s1 = _session("u1", "h1")
        s2 = _session("u2", "h1")
        s2.end()
        stats = svc.hotspot_stats([s1, s2])
        assert stats["h1"].active_sessions == 1

    def test_empty_sessions(self):
        svc = AnalyticsService()
        assert svc.hotspot_stats([]) == {}


class TestRevenueReport:
    def test_basic_revenue(self):
        svc = AnalyticsService()
        payments = [
            _payment(5000, PaymentMethod.MPESA),
            _payment(3000, PaymentMethod.TIGO_PESA),
        ]
        report = svc.revenue_report(payments)
        assert report.total_tzs == 8000
        assert report.by_method["mpesa"] == 5000
        assert report.by_method["tigo_pesa"] == 3000

    def test_excludes_pending(self):
        svc = AnalyticsService()
        payments = [
            _payment(5000, PaymentMethod.MPESA, completed=True),
            _payment(3000, PaymentMethod.CASH, completed=False),
        ]
        report = svc.revenue_report(payments)
        assert report.total_tzs == 5000

    def test_empty(self):
        svc = AnalyticsService()
        report = svc.revenue_report([])
        assert report.total_tzs == 0


class TestTopHotspots:
    def test_ranking(self):
        svc = AnalyticsService()
        sessions = [
            _session("u1", "h1"),
            _session("u2", "h1"),
            _session("u3", "h1"),
            _session("u1", "h2"),
            _session("u2", "h2"),
            _session("u1", "h3"),
        ]
        top = svc.top_hotspots_by_sessions(sessions, limit=2)
        assert len(top) == 2
        assert top[0].hotspot_id == "h1"
        assert top[1].hotspot_id == "h2"


class TestRevenueByMethod:
    def test_breakdown(self):
        svc = AnalyticsService()
        payments = [
            _payment(1000, PaymentMethod.MPESA),
            _payment(2000, PaymentMethod.MPESA),
            _payment(3000, PaymentMethod.AIRTEL_MONEY),
        ]
        result = svc.revenue_by_method(payments)
        assert result[PaymentMethod.MPESA] == 3000
        assert result[PaymentMethod.AIRTEL_MONEY] == 3000
