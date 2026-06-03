"""Tests for UserService."""

import pytest

from hotspot_app.models.user import UserRole
from hotspot_app.services.user_service import UserService


@pytest.fixture
def svc() -> UserService:
    return UserService()


class TestUserServiceRegistration:
    def test_register(self, svc: UserService):
        u = svc.register("Juma", "+255712345678")
        assert u.name == "Juma"
        assert svc.get(u.id) is u

    def test_register_duplicate_phone_raises(self, svc: UserService):
        svc.register("A", "+255712345678")
        with pytest.raises(ValueError, match="already registered"):
            svc.register("B", "+255712345678")

    def test_register_with_role(self, svc: UserService):
        u = svc.register("Admin", "+255712345678", role=UserRole.ADMIN)
        assert u.role == UserRole.ADMIN


class TestUserServiceLookup:
    def test_find_by_phone(self, svc: UserService):
        u = svc.register("Juma", "+255712345678")
        assert svc.find_by_phone("+255712345678") is u

    def test_find_by_phone_missing(self, svc: UserService):
        assert svc.find_by_phone("+255799999999") is None

    def test_list_all(self, svc: UserService):
        svc.register("A", "+255712345678")
        svc.register("B", "+255712345679")
        assert len(svc.list_all()) == 2

    def test_list_by_role(self, svc: UserService):
        svc.register("A", "+255712345678", role=UserRole.ADMIN)
        svc.register("B", "+255712345679")
        assert len(svc.list_by_role(UserRole.ADMIN)) == 1
        assert len(svc.list_by_role(UserRole.CUSTOMER)) == 1

    def test_get_missing(self, svc: UserService):
        assert svc.get("nonexistent") is None


class TestUserServiceActions:
    def test_deactivate(self, svc: UserService):
        u = svc.register("A", "+255712345678")
        result = svc.deactivate(u.id)
        assert result.is_active is False

    def test_activate(self, svc: UserService):
        u = svc.register("A", "+255712345678")
        svc.deactivate(u.id)
        result = svc.activate(u.id)
        assert result.is_active is True

    def test_delete(self, svc: UserService):
        u = svc.register("A", "+255712345678")
        svc.delete(u.id)
        assert svc.get(u.id) is None

    def test_delete_missing_raises(self, svc: UserService):
        with pytest.raises(KeyError):
            svc.delete("nonexistent")
