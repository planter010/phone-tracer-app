"""Service for tracking WiFi sessions."""

from __future__ import annotations

from typing import Dict, List, Optional

from hotspot_app.models.session import Session, SessionStatus


class SessionService:
    """In-memory session tracking."""

    def __init__(self) -> None:
        self._sessions: Dict[str, Session] = {}

    def start(
        self,
        user_id: str,
        hotspot_id: str,
        plan_id: str,
        mac_address: str = "",
    ) -> Session:
        session = Session(
            user_id=user_id,
            hotspot_id=hotspot_id,
            plan_id=plan_id,
            mac_address=mac_address,
        )
        self._sessions[session.id] = session
        return session

    def get(self, session_id: str) -> Optional[Session]:
        return self._sessions.get(session_id)

    def end(self, session_id: str) -> Session:
        session = self._require(session_id)
        session.end()
        return session

    def expire(self, session_id: str) -> Session:
        session = self._require(session_id)
        session.expire()
        return session

    def active_sessions_for_hotspot(self, hotspot_id: str) -> List[Session]:
        return [
            s for s in self._sessions.values()
            if s.hotspot_id == hotspot_id and s.status == SessionStatus.ACTIVE
        ]

    def active_sessions_for_user(self, user_id: str) -> List[Session]:
        return [
            s for s in self._sessions.values()
            if s.user_id == user_id and s.status == SessionStatus.ACTIVE
        ]

    def sessions_for_hotspot(self, hotspot_id: str) -> List[Session]:
        return [s for s in self._sessions.values() if s.hotspot_id == hotspot_id]

    def record_usage(self, session_id: str, mb: float) -> Session:
        session = self._require(session_id)
        session.record_data_usage(mb)
        return session

    def _require(self, session_id: str) -> Session:
        session = self._sessions.get(session_id)
        if session is None:
            raise KeyError(f"Session {session_id} not found.")
        return session
