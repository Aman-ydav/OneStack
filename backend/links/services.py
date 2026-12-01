import re
import secrets
import string
from datetime import timedelta
from urllib.parse import urlparse

from django.conf import settings
from django.utils import timezone

from accounts.errors import ApiError
from links.models import ShortLink

ALIAS_RE = re.compile(r"^[A-Za-z0-9_-]{3,32}$")
RESERVED = {"api", "s", "admin", "media", "static", "login", "signup", "dashboard", "health", "link-unavailable"}
ALPHABET = string.ascii_letters + string.digits


def validate_target(url):
    url = (url or "").strip()
    if not url:
        raise ApiError("Enter a URL to shorten", "validation_error", fields={"target_url": ["This field is required."]})
    if "://" not in url:
        url = "https://" + url
    p = urlparse(url)
    host = p.hostname or ""
    if p.scheme not in ("http", "https") or not host or not ("." in host or host == "localhost") or len(url) > 2048:
        raise ApiError("Enter a valid http(s) URL", "validation_error", fields={"target_url": ["Enter a valid URL."]})
    own_hosts = {urlparse(settings.PUBLIC_BASE_URL).netloc, urlparse(settings.SHORT_LINK_BASE_URL).netloc}
    if p.netloc in own_hosts and p.path.startswith("/s/"):
        raise ApiError("That is already a OneStack short link", "validation_error", fields={"target_url": ["Already shortened."]})
    return url


def alias_problem(alias, exclude_id=None):
    if not ALIAS_RE.match(alias or ""):
        return "Use 3-32 letters, numbers, - or _"
    if alias.lower() in RESERVED:
        return "That alias is reserved"
    qs = ShortLink.objects.filter(code__iexact=alias)
    if exclude_id:
        qs = qs.exclude(pk=exclude_id)
    if qs.exists():
        return "That alias is taken"
    return None


def new_code():
    for _ in range(20):
        code = "".join(secrets.choice(ALPHABET) for _ in range(7))
        if not ShortLink.objects.filter(code__iexact=code).exists():
            return code
    raise ApiError("Could not allocate a short code", "server_busy", 503)


def default_expiry(identity):
    if identity.is_authenticated:
        return None
    return timezone.now() + timedelta(days=settings.GUEST_LINK_DAYS)


def link_state(link):
    if not link.is_active:
        return "disabled"
    if link.expires_at and link.expires_at <= timezone.now():
        return "expired"
    return "ok"
