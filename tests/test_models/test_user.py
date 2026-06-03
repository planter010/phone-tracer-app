"""Tests for the User model."""

import pytest

from hotspot_app.models.user import User, UserRole


class TestUserCreation:
    def test_valid_phone(self):
        u = User(name="Juma", phone="+255712345678")
        assert u.phone == "+255712345678"
        assert u.role == UserRole.CUSTOMER
        assert u.is_active is True

    def test_invalid_phone_raises(self):
        with pytest.raises(ValueError, match="Invalid Tanzanian phone"):
            User(name="Bad", phone="0712345678")

    def test_invalid_phone_too_short(self):
        with pytest.raises(ValueError):
            User(name="Bad", phone="+25571234")

    def test_invalid_phone_wrong_prefix(self):
        with pytest.raises(ValueError):
            User(name="Bad", phone="+254712345678")

    def test_unique_ids(self):
        u1 = User(name="A", phone="+255712345678")
        u2 = User(name="B", phone="+255712345679")
        assert u1.id != u2.id


class TestUserActions:
    def test_deactivate(self):
        u = User(name="Juma", phone="+255712345678")
        u.deactivate()
        assert u.is_active is False

    def test_activate(self):
        u = User(name="Juma", phone="+255712345678")
        u.deactivate()
        u.activate()
        assert u.is_active is True

    def test_change_role(self):
        u = User(name="Juma", phone="+255712345678")
        u.change_role(UserRole.ADMIN)
        assert u.role == UserRole.ADMIN


class TestUserRoles:
    def test_all_roles(self):
        for role in UserRole:
            u = User(name="Test", phone="+255712345678", role=role)
            assert u.role == role
