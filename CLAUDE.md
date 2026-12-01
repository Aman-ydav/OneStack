# OneStack: agent rules

OneStack is an all-in-one digital utility platform: URL shortener with analytics, QR Studio, image tools, PDF tools, document converter, file history and a user dashboard. **Authentication is optional** for every tool; only persistence and management need an account.

Read this file, then `docs/REQUIREMENTS.md` (the checklist) and `docs/API.md` (the contract) before touching code. Work only on items in the checklist. Do not invent features, pages or dependencies that are not listed there. When you finish an item, tick it in `docs/REQUIREMENTS.md`.

## Stack (fixed, do not swap)

| Layer | Choice |
|---|---|
| Backend | **Python + Django 5 + Django REST Framework** in `backend/` |
| Frontend | **Next.js (App Router, TypeScript) + Tailwind** in `frontend/` |
| Database | **Supabase Postgres** via `DATABASE_URL` (sqlite fallback for local dev only) |
| Auth | **Supabase Auth** in the browser (`@supabase/ssr`/`supabase-js`); Django verifies the JWT. Never mandatory for tools. |
| Images / outputs | **Cloudinary** when configured, local `backend/media/` otherwise |
| File libraries | Pillow (image convert/compress/resize), pypdf (PDF read/merge/split), PyMuPDF (advanced PDF, PDF to images, text), pikepdf + Ghostscript (PDF compression), img2pdf (images to PDF), qrcode (QR), python-docx, openpyxl, python-pptx, LibreOffice headless (document to PDF) |

## UI rules (mandatory)

1. **Use the `stageshow` skill** (`.claude/skills/stageshow`, source in `.agents/skills/stageshow`) for every bento grid, product-illustration tile, animated demo and cursor walkthrough. Read `SKILL.md`, `references/bento.md`, `references/craft.md` and the kit entries for the parts you use. Copy `kit/` into `frontend/src/stageshow/` and start from the closest gold example (`bento`, `dark-bento`, `hero-grid`, `ruled-bento`, `upload`). Do not hand-draw windows, phones or bubbles.
2. Bento rules: one hero tile, about a third to half of tiles show UI, neighbors contrast, one `Stage` per tile (never wrap the whole grid), short copy outside the picture, each tile loops its own motion while on screen (offset start times so tiles never beat together).
3. **Aceternity-style premium look** (https://ui.aceternity.com): Spotlight, background beams / grid + dots, Bento Grid, Card Spotlight, Hover Border Gradient button, Floating Navbar, File Upload dropzone, Text Generate Effect, Meteors, Tabs. Built as local components in `frontend/src/components/aceternity/` with `motion` + Tailwind (no paid/pro code is copied; pro designs are re-created from their look and animation).
4. Dark-first, responsive down to 360px, accessible (focus rings, reduced-motion respected).
5. **No glows or drop shadows**, ever, and no hover shadows. Hover animates the object itself (lift, tilt, nudge, sweep). Bento pictures loop continuously (`play="loop"`) and end each loop in their starting state.
6. Images and logo live in `frontend/public/` and are listed, with generation prompts, in `docs/ASSETS.md`. Every image slot must fall back gracefully when the file is missing.

## SEO rules (mandatory)

- Every user-facing tool must have search-intent landing pages. Add them in `frontend/src/lib/seo/pages.ts`; never hand-write a separate route. Copy must be unique and specific per page (see `docs/SEO.md`, "How to add a landing page").
- Do not make claims the product cannot back up (ratings, "#1", "files never stored", perfect layout fidelity).
- Tool UIs are reusable components in `frontend/src/components/tools/`; pages under `app/` are thin server wrappers with metadata.

## Process rules

- Build, do not over-test. One `npm run build` / `python manage.py check` pass per milestone is enough; fix errors, then move on.
- Backend stays thin per layer: `views` (HTTP) call `services` (pure Python logic). All file processing lives in `backend/tools/services/`. Never process files in views.
- Never trust uploads: enforce `MAX_UPLOAD_MB`, extension + magic checks, sanitize filenames, never execute or path-join user input.
- Secrets only in `.env` files (git-ignored). `.env.example` files are the documentation.
- Guest data is temporary (cleanup via `python manage.py cleanup_expired`); user data is scoped by Supabase user id.
- Keep the API contract in `docs/API.md` and the code in sync. Change the doc first.

## Commands

```
# backend
cd backend && python -m venv .venv && .venv\Scripts\activate && pip install -r requirements.txt
python manage.py migrate && python manage.py runserver 8000
# frontend
cd frontend && npm install && npm run dev      # http://localhost:3000
```
