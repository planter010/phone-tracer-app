"""Tests for HotspotService."""

import pytest

from hotspot_app.models.hotspot import HotspotStatus
from hotspot_app.services.hotspot_service import HotspotService


@pytest.fixture
def svc() -> HotspotService:
    return HotspotService()


class TestHotspotServiceCRUD:
    def test_create(self, svc: HotspotService):
        h = svc.create("Cafe", "Dar es Salaam", "owner1")
        assert h.name == "Cafe"
        assert svc.get(h.id) is h

    def test_create_auto_ssid(self, svc: HotspotService):
        h = svc.create("My Cafe Spot", "Arusha", "o1")
        assert h.ssid == "My_Cafe_Spot"

    def test_list_all(self, svc: HotspotService):
        svc.create("A", "X", "o1")
        svc.create("B", "Y", "o2")
        assert len(svc.list_all()) == 2

    def test_list_by_owner(self, svc: HotspotService):
        svc.create("A", "X", "o1")
        svc.create("B", "Y", "o2")
        svc.create("C", "Z", "o1")
        assert len(svc.list_by_owner("o1")) == 2

    def test_delete(self, svc: HotspotService):
        h = svc.create("X", "Y", "o1")
        svc.delete(h.id)
        assert svc.get(h.id) is None

    def test_delete_missing_raises(self, svc: HotspotService):
        with pytest.raises(KeyError):
            svc.delete("nonexistent")

    def test_get_missing(self, svc: HotspotService):
        assert svc.get("nonexistent") is None


class TestHotspotServiceStatus:
    def test_activate(self, svc: HotspotService):
        h = svc.create("X", "Y", "o1")
        result = svc.activate(h.id)
        assert result.status == HotspotStatus.ACTIVE

    def test_deactivate(self, svc: HotspotService):
        h = svc.create("X", "Y", "o1")
        svc.activate(h.id)
        result = svc.deactivate(h.id)
        assert result.status == HotspotStatus.INACTIVE

    def test_list_active(self, svc: HotspotService):
        h1 = svc.create("A", "X", "o1")
        svc.create("B", "Y", "o1")
        svc.activate(h1.id)
        assert len(svc.list_active()) == 1

    def test_activate_missing_raises(self, svc: HotspotService):
        with pytest.raises(KeyError):
            svc.activate("bad")
