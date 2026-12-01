# OneStack backend (Django + DRF)

API contract: [`../docs/API.md`](../docs/API.md).

## Run

```bash
python -m venv .venv
.venv\Scripts\activate            # Windows (source .venv/bin/activate elsewhere)
pip install -r requirements.txt
copy .env.example .env            # fill in Supabase / Cloudinary values
python manage.py migrate
python manage.py runserver 8000
python manage.py test             # smoke tests for every module
```

With an empty `.env` it runs on sqlite, local media storage and in-process tasks, so you can start with zero services.

## Services

| Concern | Setup |
|---|---|
| Database | Supabase Postgres: paste the pooled connection string into `DATABASE_URL`. `python manage.py migrate` creates the tables. |
| Auth | Supabase Auth in the browser. Django verifies the access token (JWKS from `SUPABASE_URL`, or HS256 via `SUPABASE_JWT_SECRET`). Auth is optional; guests are identified by `X-Guest-Id`. |
| Images / outputs | Cloudinary holds **images** when `CLOUDINARY_URL` is set. PDFs, ZIPs and documents always stay on the server in `media/` (Cloudinary blocks PDF/ZIP delivery on its free plan). |
| Background jobs | Celery + Redis. Set `REDIS_URL` (hosted Upstash / Redis Cloud `rediss://...`, Memurai on Windows, or any Redis; no Docker required), then run a worker and beat: `celery -A config worker -l info -P solo` (Windows) and `celery -A config beat -l info`. Without `REDIS_URL` tasks run eagerly. |
| Document to PDF | LibreOffice headless (`soffice` on PATH or `LIBREOFFICE_PATH`). Without it a native fallback keeps text and tables but not full layout. |
| PDF compression | Ghostscript if available, plus PyMuPDF image recompression and a pikepdf pass. |
| Cleanup | `python manage.py cleanup_expired` (also scheduled every 15 minutes by Celery beat). |

## Layout

```
config/      settings, urls, celery app
accounts/    Supabase JWT auth, guest identity, /me, /claim, /dashboard
links/       short links, redirect /s/<code>, click tracking task, analytics
qrcodes/     QR content builders + PNG/SVG rendering (qrcode + Pillow)
files/       StoredFile model, Cloudinary/local storage, download/view, cleanup
tools/       views -> pipeline -> services/{images,pdf,docs}.py, Job model + Celery task
```

Libraries: Pillow, pypdf, PyMuPDF, pikepdf, Ghostscript, img2pdf, qrcode, python-docx, openpyxl, python-pptx, LibreOffice.
