from django.conf import settings


def link_out(link, request=None):
    owned = False
    if request is not None:
        u = request.user
        owned = bool(
            (u.is_authenticated and link.owner_id == u.user_id)
            or (not u.is_authenticated and u.guest_id and link.guest_id == u.guest_id and not link.owner_id)
        )
    return {
        "id": str(link.id),
        "code": link.code,
        "short_url": f"{settings.SHORT_LINK_BASE_URL}/s/{link.code}",
        "target_url": link.target_url,
        "title": link.title,
        "is_active": link.is_active,
        "expires_at": link.expires_at.isoformat() if link.expires_at else None,
        "click_count": link.click_count,
        "created_at": link.created_at.isoformat(),
        "is_custom_alias": link.is_custom_alias,
        "owned": owned,
    }
