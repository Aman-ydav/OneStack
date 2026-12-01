"""Optional Supabase auth. Every request resolves to an Identity: signed-in user or guest."""
import logging
import re

import jwt
from django.conf import settings
from rest_framework.authentication import BaseAuthentication, get_authorization_header
from rest_framework.exceptions import AuthenticationFailed

log = logging.getLogger(__name__)
GUEST_RE = re.compile(r"^[A-Za-z0-9_-]{8,64}$")
_jwks_client = None


class Identity:
    """request.user. `user_id` is the Supabase user id (empty for guests)."""

    def __init__(self, user_id="", email="", guest_id=""):
        self.user_id = user_id
        self.email = email
        self.guest_id = guest_id

    @property
    def is_authenticated(self):
        return bool(self.user_id)

    @property
    def is_anonymous(self):
        return not self.user_id

    @property
    def pk(self):
        return self.user_id or self.guest_id or None


class AnonymousIdentity(Identity):
    def __init__(self):
        super().__init__()


def _jwks():
    global _jwks_client
    if _jwks_client is None and settings.SUPABASE_URL:
        _jwks_client = jwt.PyJWKClient(settings.SUPABASE_URL + "/auth/v1/.well-known/jwks.json", cache_keys=True)
    return _jwks_client


def decode_supabase_token(token):
    header = jwt.get_unverified_header(token)
    alg = header.get("alg", "")
    if alg == "HS256":
        if not settings.SUPABASE_JWT_SECRET:
            return None
        return jwt.decode(token, settings.SUPABASE_JWT_SECRET, algorithms=["HS256"], audience="authenticated")
    client = _jwks()
    if not client:
        return None
    key = client.get_signing_key_from_jwt(token).key
    return jwt.decode(token, key, algorithms=["ES256", "RS256"], audience="authenticated")


class SupabaseAuthentication(BaseAuthentication):
    def authenticate_header(self, request):
        return "Bearer"

    def authenticate(self, request):
        guest = request.META.get("HTTP_X_GUEST_ID", "").strip()
        guest = guest if GUEST_RE.match(guest) else ""
        parts = get_authorization_header(request).split()
        if len(parts) == 2 and parts[0].lower() == b"bearer":
            try:
                claims = decode_supabase_token(parts[1].decode())
            except jwt.ExpiredSignatureError:
                raise AuthenticationFailed("Session expired, sign in again")
            except Exception as exc:  # an invalid token is never trusted
                log.info("Rejected token: %s", exc)
                raise AuthenticationFailed("Invalid token")
            if claims and claims.get("sub"):
                return Identity(claims["sub"], claims.get("email", ""), guest), None
            log.warning("Bearer token ignored: Supabase auth is not configured on the server")
        return Identity(guest_id=guest), None
