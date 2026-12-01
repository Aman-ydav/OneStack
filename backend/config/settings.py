"""OneStack settings. Everything is environment-driven (see .env.example)."""
import os
import shutil
import sys
from pathlib import Path

import dj_database_url
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")


def env_bool(name, default=False):
    return os.getenv(name, str(default)).strip().lower() in ("1", "true", "yes", "on")


def env_list(name, default=""):
    return [x.strip() for x in (os.getenv(name) or default).split(",") if x.strip()]


DEBUG = env_bool("DEBUG", True)
SECRET_KEY = os.getenv("SECRET_KEY", "dev-insecure-change-me")
if not DEBUG and SECRET_KEY == "dev-insecure-change-me":
    raise RuntimeError("Set SECRET_KEY in production")
ALLOWED_HOSTS = env_list("ALLOWED_HOSTS", "localhost,127.0.0.1,testserver") if DEBUG else env_list("ALLOWED_HOSTS")

# Render sets these for the service it runs, so a wrong guess in the dashboard cannot lock the API out.
_render_host = os.getenv("RENDER_EXTERNAL_HOSTNAME")
if _render_host and _render_host not in ALLOWED_HOSTS:
    ALLOWED_HOSTS.append(_render_host)

FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:3000").rstrip("/")
PUBLIC_BASE_URL = (os.getenv("PUBLIC_BASE_URL") or os.getenv("RENDER_EXTERNAL_URL") or "http://localhost:8000").rstrip("/")
# Host shown in short links. Defaults to the API host; set to your main domain when /s/<code> is proxied there.
SHORT_LINK_BASE_URL = (os.getenv("SHORT_LINK_BASE_URL") or PUBLIC_BASE_URL).rstrip("/")

INSTALLED_APPS = [
    "django.contrib.contenttypes",
    "django.contrib.staticfiles",
    "corsheaders",
    "rest_framework",
    "accounts",
    "links",
    "qrcodes",
    "files",
    "tools",
]

MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "whitenoise.middleware.WhiteNoiseMiddleware",
    "corsheaders.middleware.CorsMiddleware",
    "django.middleware.common.CommonMiddleware",
]

ROOT_URLCONF = "config.urls"
WSGI_APPLICATION = "config.wsgi.application"
TEMPLATES = []

# ---- Database: Supabase Postgres via DATABASE_URL, sqlite fallback for local dev
_db_url = os.getenv("DATABASE_URL", "").strip()
if _db_url:
    DATABASES = {"default": dj_database_url.parse(_db_url, conn_max_age=60, ssl_require=not DEBUG)}
else:
    DATABASES = {"default": {"ENGINE": "django.db.backends.sqlite3", "NAME": BASE_DIR / "db.sqlite3"}}

# `manage.py test` must never touch a real database (Supabase included): always use a throwaway local one.
if "test" in sys.argv[1:2]:
    DATABASES = {"default": {"ENGINE": "django.db.backends.sqlite3", "NAME": ":memory:"}}

DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"
LANGUAGE_CODE = "en-us"
TIME_ZONE = "UTC"
USE_TZ = True

STATIC_URL = "/static/"
STATIC_ROOT = BASE_DIR / "staticfiles"
MEDIA_URL = "/media/"
MEDIA_ROOT = BASE_DIR / "media"

# ---- DRF
REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": ["accounts.authentication.SupabaseAuthentication"],
    "DEFAULT_PERMISSION_CLASSES": [],
    "UNAUTHENTICATED_USER": "accounts.authentication.AnonymousIdentity",
    "DEFAULT_RENDERER_CLASSES": ["rest_framework.renderers.JSONRenderer"],
    "DEFAULT_PARSER_CLASSES": [
        "rest_framework.parsers.JSONParser",
        "rest_framework.parsers.MultiPartParser",
        "rest_framework.parsers.FormParser",
    ],
    "EXCEPTION_HANDLER": "accounts.errors.exception_handler",
    "DEFAULT_THROTTLE_CLASSES": ["rest_framework.throttling.AnonRateThrottle", "rest_framework.throttling.UserRateThrottle"],
    "DEFAULT_THROTTLE_RATES": {"anon": os.getenv("THROTTLE_ANON", "300/hour"), "user": os.getenv("THROTTLE_USER", "2000/hour")},
    "UNAUTHENTICATED_TOKEN": None,
}

# ---- Behind a reverse proxy (nginx + Cloudflare) in production
if not DEBUG:
    SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
    USE_X_FORWARDED_HOST = True
    SECURE_HSTS_SECONDS = int(os.getenv("HSTS_SECONDS") or "0")  # raise to 31536000 once HTTPS is confirmed working
    SECURE_HSTS_INCLUDE_SUBDOMAINS = SECURE_HSTS_SECONDS > 0
# Cloudflare + nginx = 2 proxies in front of Django, so the real client is 2nd from the right in X-Forwarded-For.
REST_FRAMEWORK["NUM_PROXIES"] = int(os.getenv("NUM_PROXIES") or ("0" if DEBUG else "2"))

# ---- CORS
CORS_ALLOWED_ORIGINS = env_list("CORS_ALLOWED_ORIGINS", FRONTEND_URL + ",http://localhost:3000,http://127.0.0.1:3000")
# Vercel gives every deployment its own address (name-abc123-team.vercel.app). List patterns here to allow previews,
# e.g. CORS_ALLOWED_ORIGIN_REGEXES=^https://one-stack-.*-amans-projects-1dd8756b\.vercel\.app$
CORS_ALLOWED_ORIGIN_REGEXES = env_list("CORS_ALLOWED_ORIGIN_REGEXES")
CORS_ALLOW_HEADERS = ["accept", "authorization", "content-type", "x-guest-id", "origin"]
CORS_EXPOSE_HEADERS = ["content-disposition"]

# ---- Supabase auth
SUPABASE_URL = os.getenv("SUPABASE_URL", "").rstrip("/")
SUPABASE_JWT_SECRET = os.getenv("SUPABASE_JWT_SECRET", "")
# Supabase Storage keeps PDFs, ZIPs and documents durable on free hosting whose disk is wiped on restart.
# SUPABASE_SERVICE_KEY is a SECRET (Project Settings > API > service_role). Server only. Never in the website.
SUPABASE_SERVICE_KEY = os.getenv("SUPABASE_SERVICE_KEY", "")
SUPABASE_BUCKET = os.getenv("SUPABASE_BUCKET") or "onestack-files"
SUPABASE_STORAGE_CONFIGURED = bool(SUPABASE_URL and SUPABASE_SERVICE_KEY)

# ---- Cloudinary (optional; local media storage otherwise)
CLOUDINARY_CONFIGURED = bool(
    os.getenv("CLOUDINARY_URL") or (os.getenv("CLOUDINARY_CLOUD_NAME") and os.getenv("CLOUDINARY_API_KEY") and os.getenv("CLOUDINARY_API_SECRET"))
)
if CLOUDINARY_CONFIGURED and not os.getenv("CLOUDINARY_URL"):
    os.environ["CLOUDINARY_URL"] = "cloudinary://{}:{}@{}".format(
        os.environ["CLOUDINARY_API_KEY"], os.environ["CLOUDINARY_API_SECRET"], os.environ["CLOUDINARY_CLOUD_NAME"]
    )

# ---- Limits / retention
MAX_UPLOAD_MB = int(os.getenv("MAX_UPLOAD_MB", "25"))
DATA_UPLOAD_MAX_MEMORY_SIZE = (MAX_UPLOAD_MB * 20) * 1024 * 1024
FILE_UPLOAD_MAX_MEMORY_SIZE = 5 * 1024 * 1024
GUEST_FILE_RETENTION_HOURS = int(os.getenv("GUEST_FILE_RETENTION_HOURS", "1"))
USER_FILE_RETENTION_DAYS = int(os.getenv("USER_FILE_RETENTION_DAYS", "30"))
GUEST_LINK_DAYS = int(os.getenv("GUEST_LINK_DAYS", "30"))

# ---- External binaries
LIBREOFFICE_PATH = os.getenv("LIBREOFFICE_PATH") or shutil.which("soffice") or shutil.which("libreoffice") or ""
if not LIBREOFFICE_PATH:
    for p in (r"C:\Program Files\LibreOffice\program\soffice.exe", r"C:\Program Files (x86)\LibreOffice\program\soffice.exe"):
        if os.path.exists(p):
            LIBREOFFICE_PATH = p
            break
GHOSTSCRIPT_PATH = os.getenv("GHOSTSCRIPT_PATH") or shutil.which("gs") or shutil.which("gswin64c") or shutil.which("gswin32c") or ""

# ---- Celery + Redis. No REDIS_URL = eager mode (tasks run inline, same API).
REDIS_URL = os.getenv("REDIS_URL", "").strip()
CELERY_BROKER_URL = REDIS_URL or "memory://"
CELERY_RESULT_BACKEND = REDIS_URL or "cache+memory://"
CELERY_TASK_ALWAYS_EAGER = not REDIS_URL
if REDIS_URL.startswith("rediss://"):  # hosted Redis (Upstash, Redis Cloud) over TLS
    import ssl

    CELERY_BROKER_USE_SSL = {"ssl_cert_reqs": ssl.CERT_REQUIRED}
    CELERY_REDIS_BACKEND_USE_SSL = {"ssl_cert_reqs": ssl.CERT_REQUIRED}
CELERY_TASK_EAGER_PROPAGATES = False
CELERY_TASK_TIME_LIMIT = 600
CELERY_TASK_SERIALIZER = "json"
CELERY_BEAT_SCHEDULE = {
    "cleanup-expired": {"task": "files.tasks.cleanup_expired_task", "schedule": 15 * 60},
}

LOGGING = {
    "version": 1,
    "disable_existing_loggers": False,
    "handlers": {"console": {"class": "logging.StreamHandler"}},
    "root": {"handlers": ["console"], "level": "INFO"},
}
