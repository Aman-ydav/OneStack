"""Owner scoping shared by links, QR codes, files and jobs."""
from django.db.models import Q


def owned_q(identity):
    if identity.is_authenticated:
        return Q(owner_id=identity.user_id)
    if identity.guest_id:
        return Q(guest_id=identity.guest_id, owner_id="")
    return Q(pk__in=[])


def owner_fields(identity):
    return {"owner_id": identity.user_id, "guest_id": identity.guest_id}
