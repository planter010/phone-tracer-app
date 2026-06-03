"""Service for managing hotspots."""

from __future__ import annotations

from typing import Dict, List, Optional

from hotspot_app.models.hotspot import Hotspot, HotspotStatus


class HotspotService:
    """In-memory hotspot management."""

    def __init__(self) -> None:
        self._hotspots: Dict[str, Hotspot] = {}

    def create(
        self,
        name: str,
        location: str,
        owner_id: str,
        ssid: str = "",
        max_clients: int = 50,
        bandwidth_limit_mbps: float = 10.0,
    ) -> Hotspot:
        hotspot = Hotspot(
            name=name,
            location=location,
            owner_id=owner_id,
            ssid=ssid or name.replace(" ", "_"),
            max_clients=max_clients,
            bandwidth_limit_mbps=bandwidth_limit_mbps,
        )
        self._hotspots[hotspot.id] = hotspot
        return hotspot

    def get(self, hotspot_id: str) -> Optional[Hotspot]:
        return self._hotspots.get(hotspot_id)

    def list_all(self) -> List[Hotspot]:
        return list(self._hotspots.values())

    def list_by_owner(self, owner_id: str) -> List[Hotspot]:
        return [h for h in self._hotspots.values() if h.owner_id == owner_id]

    def list_active(self) -> List[Hotspot]:
        return [
            h for h in self._hotspots.values()
            if h.status == HotspotStatus.ACTIVE
        ]

    def activate(self, hotspot_id: str) -> Hotspot:
        hotspot = self._require(hotspot_id)
        hotspot.activate()
        return hotspot

    def deactivate(self, hotspot_id: str) -> Hotspot:
        hotspot = self._require(hotspot_id)
        hotspot.deactivate()
        return hotspot

    def delete(self, hotspot_id: str) -> None:
        self._require(hotspot_id)
        del self._hotspots[hotspot_id]

    def _require(self, hotspot_id: str) -> Hotspot:
        hotspot = self._hotspots.get(hotspot_id)
        if hotspot is None:
            raise KeyError(f"Hotspot {hotspot_id} not found.")
        return hotspot
