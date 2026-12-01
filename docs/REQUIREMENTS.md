# OneStack requirements checklist

Tick items when DONE. Agents work top to bottom inside their own area (Backend / Frontend). Do not add scope.

## Backend (`backend/`)

- [x] Django project `config`, apps: `accounts`, `links`, `qrcodes`, `files`, `tools`
- [x] Settings: env-driven, Supabase Postgres via `DATABASE_URL` (sqlite fallback), CORS, media, limits
- [x] Optional Supabase JWT auth (HS256 secret + JWKS ES256/RS256), guest id header, `/api/me/`, `/api/claim/`
- [x] Storage layer: Cloudinary when configured, local media otherwise; retention + `cleanup_expired` command
- [x] Links: create (alias, expiry), list/edit/delete, alias check, redirect `/s/<code>` with click tracking, analytics
- [x] QR: url/text/email/phone/sms/wifi/vcard, styles (colors, shape, EC, size), PNG + SVG, save/list/delete, QR from file
- [x] Image: convert (PNG/JPG/JPEG/WEBP/BMP/TIFF/GIF), resize (px/%/aspect), compress (quality + target size)
- [x] PDF: merge, split, rotate, organize, compress (pikepdf/PyMuPDF/Ghostscript), to images, extract text, from images
- [x] Docs: DOCX/PPTX/XLSX/TXT/CSV/PDF conversions (LibreOffice headless + native fallback)
- [x] Files history API, download/view endpoints, dashboard API
- [x] `requirements.txt`, `.env.example`, README
- [x] Celery + Redis background jobs (`async=true`, `/api/jobs/<id>/`, eager mode without Redis), click recording and cleanup tasks

## Frontend (`frontend/`)

- [x] Next.js app, Tailwind, motion, stageshow kit copied in, Aceternity-style components
- [x] Supabase Auth: login, signup, logout, session context, optional everywhere, guest id, claim-on-login
- [x] Landing page: hero + stageshow bento grid of the 10 modules + how it works + guest vs registered
- [x] Tools hub + pages: shorten, QR studio, image convert / resize / compress, PDF tools, PDF compress, doc converter
- [x] Results UI: before/after sizes, preview, download, archive download
- [x] Dashboard (auth): links (+ analytics detail), QR codes, files history, usage; guest "temporary files" panel with sign-in nudge
- [x] `/link-unavailable` page, 404, loading and error states, responsive
- [x] `.env.example`, README

## SEO (`frontend/src/lib/seo`, see `docs/SEO.md`)

- [x] Search-intent landing pages generated from `pages.ts` (tool embedded above the fold, unique copy, FAQ)
- [x] Per-page metadata, canonical URLs, JSON-LD (WebApplication, FAQPage, HowTo, BreadcrumbList, Organization, WebSite)
- [x] `sitemap.xml`, `robots.txt`, generated Open Graph images
- [x] Internal linking: footer, `/tools` hub, related tools on every page
- [ ] Set `NEXT_PUBLIC_SITE_URL` to the real domain, submit sitemap in Search Console and Bing Webmaster Tools
- [ ] Guides (`/guides/...`), more tool pages and translations (roadmap in `docs/SEO.md`)
