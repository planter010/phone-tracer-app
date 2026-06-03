"""Analytics / reporting service."""

from __future__ import annotations

from collections import defaultdict
from dataclasses import dataclass
from typing import Dict, List

from hotspot_app.models.payment import Payment, PaymentMethod, PaymentStatus
from hotspot_app.models.session import Session, SessionStatus


@dataclass
class HotspotStats:
    """Aggregated stats for a single hotspot."""

    hotspot_id: str
    total_sessions: int = 0
    active_sessions: int = 0
    total_data_mb: float = 0.0
    unique_users: int = 0


@dataclass
class RevenueReport:
    """Revenue breakdown."""

    total_tzs: int = 0
    by_method: Dict[str, int] = None  # type: ignore[assignment]

    def __post_init__(self) -> None:
        if self.by_method is None:
            self.by_method = {}


class AnalyticsService:
    """Read-only analytics computed from sessions and payments."""

    def hotspot_stats(self, sessions: List[Session]) -> Dict[str, HotspotStats]:
        stats: Dict[str, HotspotStats] = {}
        for s in sessions:
            if s.hotspot_id not in stats:
                stats[s.hotspot_id] = HotspotStats(hotspot_id=s.hotspot_id)
            st = stats[s.hotspot_id]
            st.total_sessions += 1
            st.total_data_mb += s.data_used_mb
            if s.status == SessionStatus.ACTIVE:
                st.active_sessions += 1
        # unique users per hotspot
        users_per_hotspot: Dict[str, set] = defaultdict(set)
        for s in sessions:
            users_per_hotspot[s.hotspot_id].add(s.user_id)
        for hid, user_set in users_per_hotspot.items():
            if hid in stats:
                stats[hid].unique_users = len(user_set)
        return stats

    def revenue_report(self, payments: List[Payment]) -> RevenueReport:
        total = 0
        by_method: Dict[str, int] = {}
        for p in payments:
            if p.status == PaymentStatus.COMPLETED:
                total += p.amount_tzs
                key = p.method.value
                by_method[key] = by_method.get(key, 0) + p.amount_tzs
        return RevenueReport(total_tzs=total, by_method=by_method)

    def top_hotspots_by_sessions(
        self, sessions: List[Session], limit: int = 5
    ) -> List[HotspotStats]:
        stats = self.hotspot_stats(sessions)
        ranked = sorted(stats.values(), key=lambda s: s.total_sessions, reverse=True)
        return ranked[:limit]

    def revenue_by_method(
        self, payments: List[Payment]
    ) -> Dict[PaymentMethod, int]:
        result: Dict[PaymentMethod, int] = {}
        for p in payments:
            if p.status == PaymentStatus.COMPLETED:
                result[p.method] = result.get(p.method, 0) + p.amount_tzs
        return result
