# OneStack

All-in-one digital utility platform: URL shortener with analytics, QR Studio, image convert / resize / compress, PDF tools, PDF compression, document conversion, file history and a dashboard. **No account needed**: guests can use every tool and download instantly; signing in adds a dashboard, saved links with analytics, saved QR codes and persistent file history.

| Layer | Tech |
|---|---|
| Backend | Python, Django 5, Django REST Framework, Celery + Redis |
| Frontend | Next.js (App Router), TypeScript, Tailwind, motion, Aceternity-style components, stageshow bento tiles |
| Database + Auth | Supabase (Postgres + Auth) |
| Image storage | Cloudinary (local media fallback) |
| File processing | Pillow, pypdf, PyMuPDF, pikepdf, Ghostscript, img2pdf, qrcode, python-docx, openpyxl, python-pptx, LibreOffice headless |

## Quick start

```bash
# 1. backend  (works with an empty .env: sqlite + local files + inline tasks)
cd backend
python -m venv .venv && .venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
python manage.py migrate && python manage.py runserver 8000

# 2. frontend
cd frontend
copy .env.example .env.local      # Supabase URL + anon key, API URL
npm install && npm run dev        # http://localhost:3000
```

**No Docker needed.** Background jobs (Celery) are optional: leave `REDIS_URL` empty and every task runs inline. To use real Redis without Docker, either create a free hosted Redis (Upstash or Redis Cloud, paste its `rediss://` URL into `REDIS_URL`) or install Memurai (Windows-native Redis). Then run `celery -A config worker -l info -P solo` and `celery -A config beat -l info` in `backend`. LibreOffice and Ghostscript are optional too; install them from their websites and they are auto-detected.

## Docs

- [`CLAUDE.md`](CLAUDE.md): rules for AI agents working on this repo (stack, UI rules, process)
- [`docs/REQUIREMENTS.md`](docs/REQUIREMENTS.md): the scope checklist
- [`docs/GOOGLE-LOGIN.md`](docs/GOOGLE-LOGIN.md): Google sign-in setup (Google Cloud + Supabase)
- [`docs/DEPLOY-FREE.md`](docs/DEPLOY-FREE.md): go live for free (Vercel + Render + Supabase + Cloudinary)
- [`docs/DEPLOY.md`](docs/DEPLOY.md): paid setup on your own server, every env value and where to get it
- [`docs/SEO.md`](docs/SEO.md): search and marketing plan
- [`docs/API.md`](docs/API.md): the API contract between frontend and backend
- [`backend/README.md`](backend/README.md), [`frontend/README.md`](frontend/README.md)
