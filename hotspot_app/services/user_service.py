"""Service for managing users / customers."""

from __future__ import annotations

from typing import Dict, List, Optional

from hotspot_app.models.user import User, UserRole


class UserService:
    """In-memory user management."""

    def __init__(self) -> None:
        self._users: Dict[str, User] = {}

    def register(
        self,
        name: str,
        phone: str,
        role: UserRole = UserRole.CUSTOMER,
        email: Optional[str] = None,
    ) -> User:
        if self.find_by_phone(phone) is not None:
            raise ValueError(f"Phone number {phone} is already registered.")
        user = User(name=name, phone=phone, role=role, email=email)
        self._users[user.id] = user
        return user

    def get(self, user_id: str) -> Optional[User]:
        return self._users.get(user_id)

    def find_by_phone(self, phone: str) -> Optional[User]:
        for user in self._users.values():
            if user.phone == phone:
                return user
        return None

    def list_all(self) -> List[User]:
        return list(self._users.values())

    def list_by_role(self, role: UserRole) -> List[User]:
        return [u for u in self._users.values() if u.role == role]

    def deactivate(self, user_id: str) -> User:
        user = self._require(user_id)
        user.deactivate()
        return user

    def activate(self, user_id: str) -> User:
        user = self._require(user_id)
        user.activate()
        return user

    def delete(self, user_id: str) -> None:
        self._require(user_id)
        del self._users[user_id]

    def _require(self, user_id: str) -> User:
        user = self._users.get(user_id)
        if user is None:
            raise KeyError(f"User {user_id} not found.")
        return user
