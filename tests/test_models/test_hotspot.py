"""Tests for the Hotspot model."""

import pytest

from hotspot_app.models.hotspot import Hotspot, HotspotStatus


class TestHotspotCreation:
    def test_default_values(self):
        h = Hotspot(name="Cafe", location="Dar es Salaam", owner_id="o1")
        assert h.name == "Cafe"
        assert h.status == HotspotStatus.INACTIVE
        assert h.max_clients == 50
        assert h.bandwidth_limit_mbps == 10.0
        assert h.updated_at is None

    def test_id_is_unique(self):
        h1 = Hotspot(name="A", location="B", owner_id="o1")
        h2 = Hotspot(name="A", location="B", owner_id="o1")
        assert h1.id != h2.id


class TestHotspotActivation:
    def test_activate(self):
        h = Hotspot(name="X", location="Y", owner_id="o1")
        h.activate()
        assert h.status == HotspotStatus.ACTIVE
        assert h.updated_at is not None

    def test_deactivate(self):
        h = Hotspot(name="X", location="Y", owner_id="o1")
        h.activate()
        h.deactivate()
        assert h.status == HotspotStatus.INACTIVE

    def test_activate_from_maintenance_raises(self):
        h = Hotspot(name="X", location="Y", owner_id="o1")
        h.set_maintenance()
        with pytest.raises(ValueError, match="maintenance"):
            h.activate()

    def test_set_maintenance(self):
        h = Hotspot(name="X", location="Y", owner_id="o1")
        h.set_maintenance()
        assert h.status == HotspotStatus.MAINTENANCE


class TestHotspotSettings:
    def test_update_bandwidth(self):
        h = Hotspot(name="X", location="Y", owner_id="o1")
        h.update_bandwidth(25.0)
        assert h.bandwidth_limit_mbps == 25.0

    def test_update_bandwidth_zero_raises(self):
        h = Hotspot(name="X", location="Y", owner_id="o1")
        with pytest.raises(ValueError, match="positive"):
            h.update_bandwidth(0)

    def test_update_max_clients(self):
        h = Hotspot(name="X", location="Y", owner_id="o1")
        h.update_max_clients(100)
        assert h.max_clients == 100

    def test_update_max_clients_zero_raises(self):
        h = Hotspot(name="X", location="Y", owner_id="o1")
        with pytest.raises(ValueError, match="at least 1"):
            h.update_max_clients(0)
