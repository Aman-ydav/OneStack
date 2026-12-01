from rest_framework.exceptions import NotAuthenticated
from rest_framework.permissions import BasePermission


class IsSignedIn(BasePermission):
    """Guests get 401 auth_required (every request resolves to an identity, so DRF would otherwise say 403)."""

    def has_permission(self, request, view):
        if not (request.user and request.user.is_authenticated):
            raise NotAuthenticated()
        return True
