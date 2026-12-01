# OneStack API contract

Single source of truth for backend (Django/DRF) and frontend (Next.js). Change this file FIRST if the contract changes.

Base URL: `NEXT_PUBLIC_API_URL` (default `http://localhost:8000`). All API routes are under `/api/`. Short-link redirects are at `/s/<code>` (not under `/api`).

## Identity (auth is OPTIONAL)

Every request may carry:

| Header | Meaning |
|---|---|
| `Authorization: Bearer <supabase access_token>` | Optional. Supabase Auth JWT. Present = registered user. |
| `X-Guest-Id: <uuid>` | Always sent by the frontend (uuid generated once, kept in localStorage). Identifies a guest session. |

- Tools, link creation and QR generation work with neither header, with only a guest id, or with a user token.
- **Auth-required** (401 `{"error":"Sign in required","code":"auth_required"}` for guests): link list/edit/delete/analytics, saved-QR list/delete, dashboard, claim.
- Guest outputs are temporary (default retention 1 hour for files, 30 days for links). User outputs persist (30 days for files, links until expiry/delete).

Errors: JSON `{"error": "message", "code": "snake_case"}` with proper HTTP status (400, 401, 403, 404, 410, 413, 415, 422, 500). Validation errors also return `{"error": "...", "fields": {"field": ["msg"]}}`.

## Shared shapes

```ts
type FileOut = {
  id: string;            // uuid. Also the capability token for download.
  name: string;
  mime: string;
  kind: "image" | "pdf" | "doc" | "zip" | "text" | "other";
  size: number;          // bytes
  url: string;           // absolute URL, viewable inline (Cloudinary URL for images when configured, else backend /media or /api/files/<id>/view/)
  download_url: string;  // absolute URL, forces download: /api/files/<id>/download/
  tool: string;          // e.g. "image.compress"
  created_at: string;    // ISO
  expires_at: string | null;
  original_name?: string;
  original_size?: number;
};

type ToolResult = {
  files: FileOut[];
  archive: FileOut | null;     // zip of `files` when more than one output
  original_size: number;       // sum of input bytes
  output_size: number;         // sum of output bytes
  savings_pct: number;         // (1 - out/in) * 100, may be negative
  meta: Record<string, any>;   // tool-specific, see below
  persisted: boolean;          // true when saved to a signed-in user's history
};
```

## Session

`GET /api/health/` → `{ "ok": true }`

`GET /api/me/` → 
```json
{ "authenticated": true, "user": { "id": "uuid", "email": "a@b.c" },
  "limits": { "max_upload_mb": 25, "guest_file_retention_hours": 1, "user_file_retention_days": 30, "guest_link_days": 30 },
  "capabilities": { "libreoffice": false, "ghostscript": false, "cloudinary": true } }
```
`user` is `null` and `authenticated` false for guests.

`POST /api/claim/` (auth required, with `X-Guest-Id`) → moves the guest's links, QR codes and unexpired files to the user. → `{ "links": 2, "qr": 1, "files": 5 }`

## Links

```ts
type Link = {
  id: string; code: string; short_url: string; target_url: string;
  title: string; is_active: boolean; expires_at: string | null;
  click_count: number; created_at: string;
  is_custom_alias: boolean; owned: boolean;
};
```

| Method + path | Auth | Body / query | Returns |
|---|---|---|---|
| `POST /api/links/` | optional | `{ target_url, alias?, title?, expires_at? }` (alias 3-32 chars `[A-Za-z0-9_-]`) | `Link` (201) |
| `GET /api/links/` | required | `?q=&ordering=-created_at\|-click_count&page=` | `{ count, results: Link[] }` |
| `PATCH /api/links/<id>/` | required | any of `target_url, title, alias, is_active, expires_at` | `Link` |
| `DELETE /api/links/<id>/` | required | | 204 |
| `GET /api/links/<id>/analytics/?days=30` | required | | see below |
| `GET /api/links/alias-available/?alias=x` | none | | `{ available: boolean, reason?: string }` |

Analytics:
```ts
{ link: Link, total_clicks: number, unique_visitors: number,
  by_day: { date: "YYYY-MM-DD", clicks: number }[],      // zero-filled for the window
  referrers: { name: string, clicks: number }[],
  devices:   { name: string, clicks: number }[],          // Desktop | Mobile | Tablet | Bot
  browsers:  { name: string, clicks: number }[],
  os:        { name: string, clicks: number }[],
  recent:    { at: string, referrer: string, device: string, browser: string, os: string }[] }
```

Redirect: `GET /s/<code>` → 302 to target, records a click. Expired/disabled/unknown → 302 to `${FRONTEND_URL}/link-unavailable?reason=expired|disabled|missing`.

## QR codes

```ts
type QrStyle = {
  fg?: string;            // hex, default "#0a0a0a"
  bg?: string;            // hex, default "#ffffff"; "transparent" allowed
  size?: number;          // px of PNG, 128-2048, default 512
  margin?: number;        // modules, 0-8, default 2
  error_correction?: "L" | "M" | "Q" | "H";   // default "M"
  shape?: "square" | "rounded" | "dots";      // default "square"
};
type QrKind = "url" | "text" | "email" | "phone" | "sms" | "wifi" | "vcard";
type Qr = {
  id: string | null;         // null when not saved
  kind: QrKind | "file" | "link";
  label: string;
  content: string;           // exact string encoded in the QR
  style: QrStyle;
  png_url: string | null;    // set when saved
  image_data_url: string;    // "data:image/png;base64,..." always present
  svg: string;               // inline SVG markup always present
  created_at: string | null;
  persisted: boolean;
};
```

`POST /api/qr/` (JSON, optional auth) body `{ kind, data, style?, label?, save?: boolean, link_id?: string }`

`data` per kind: `url {url}`, `text {text}`, `email {to, subject?, body?}`, `phone {number}`, `sms {number, message?}`, `wifi {ssid, password?, security: "WPA"|"WEP"|"nopass", hidden?: boolean}`, `vcard {name, org?, phone?, email?, url?, address?, title?}`.
`save: true` only persists for signed-in users (guests just get the preview payload).

`POST /api/qr/from-file/` (multipart: `file` (image or pdf), `style?` JSON string, `label?`, `save?`) → uploads the file (Cloudinary when configured), returns `{ qr: Qr, file: FileOut }`. The QR encodes `file.url`.

`GET /api/qr/` (auth) → `{ count, results: Qr[] }`  ·  `DELETE /api/qr/<id>/` (auth) → 204

## Files / history

`GET /api/files/?tool=&page=` → `{ count, results: FileOut[] }`. Signed-in: all unexpired files of the user. Guest: only the unexpired files of that `X-Guest-Id` (temporary session).
`DELETE /api/files/<id>/` → 204 (owner or guest id match).
`GET /api/files/<id>/download/` → bytes with `Content-Disposition: attachment`. `GET /api/files/<id>/view/` → inline.
`GET /api/dashboard/` (auth) →
```ts
{ links: { total, active, clicks_total },
  qr: { total },
  files: { total, storage_bytes },
  usage: { files_this_month, bytes_saved },
  clicks_by_day: { date, clicks }[],      // last 30 days
  top_links: Link[],                       // up to 5 by clicks
  recent_files: FileOut[],                 // up to 8
  recent_qr: Qr[] }                        // up to 4
```

## Tools (all multipart/form-data, optional auth, return `ToolResult`)

Max upload per file: `limits.max_upload_mb`. Unsupported type → 415. Repeatable `files` field = multiple files.

| Path | Fields | `meta` |
|---|---|---|
| `POST /api/tools/image/convert/` | `files[]`, `format` = png\|jpg\|jpeg\|webp\|bmp\|tiff\|gif | `{ format }` |
| `POST /api/tools/image/resize/` | `files[]`, `mode` = pixels\|percent, `width?`, `height?`, `keep_aspect` (default true), `percent?`, `format?` | `{ width, height }` of first output |
| `POST /api/tools/image/compress/` | `files[]`, `quality` 1-100 (default 75), `target_kb?` (overrides quality; search quality then downscale), `format?` = keep\|jpg\|webp\|png (default keep), `max_width?` | `{ quality_used, target_kb, target_met }` |
| `POST /api/tools/pdf/merge/` | `files[]` (2+ pdfs, in order) | `{ pages }` |
| `POST /api/tools/pdf/split/` | `file`, `mode` = ranges\|every\|each, `ranges?` ("1-3,5,7-9": one output per range), `every?` (n pages per file) | `{ pages, parts }` |
| `POST /api/tools/pdf/rotate/` | `file`, `angle` 90\|180\|270, `pages?` ("1,3-4"; default all) | `{ pages }` |
| `POST /api/tools/pdf/organize/` | `file`, `order` ("3,1,2" = new order using 1-based source pages; omitted pages are deleted) | `{ pages }` |
| `POST /api/tools/pdf/compress/` | `file`, `level` = low\|medium\|high (default medium), `target_kb?` | `{ level, engine, pages }` |
| `POST /api/tools/pdf/to-images/` | `file`, `format` = png\|jpg\|webp, `dpi` 72-300 (default 150), `pages?` | `{ pages, dpi }` (files = one per page, plus `archive`) |
| `POST /api/tools/pdf/extract-text/` | `file` | `{ pages, chars, text_preview }` (output is a .txt) |
| `POST /api/tools/pdf/from-images/` | `files[]` (images, in order), `page_size` = fit\|a4\|letter (default fit) | `{ pages }` |
| `POST /api/tools/docs/convert/` | `file`, `target` | `{ source, target, engine }` where engine = libreoffice\|native |
| `GET  /api/tools/docs/formats/` | | `{ "docx": ["pdf","txt"], "pptx": ["pdf","txt"], "xlsx": ["pdf","csv"], "txt": ["pdf","docx"], "pdf": ["docx","txt"], "csv": ["xlsx","pdf"] }` |

Document conversion uses LibreOffice headless when available (`capabilities.libreoffice`), otherwise a native fallback (python-docx / openpyxl / python-pptx + PyMuPDF) that preserves text and tables but not full layout.

## Background jobs (Celery + Redis)

Every `/api/tools/*` POST (except `docs/formats`) accepts an optional form field `async=true`. Instead of the `ToolResult` it then returns **202** `{ "job_id": "uuid", "status": "pending" }` and the work runs in a Celery worker. Poll:

`GET /api/jobs/<job_id>/` → `{ id, tool, status: "pending"|"running"|"done"|"failed", progress: 0-100, result: ToolResult | null, error: string | null, created_at }`

Recommended in the UI for `pdf/compress`, `docs/convert`, `pdf/to-images` and any batch of 5+ files; poll every 1s until `done`/`failed`. Without `async` everything stays synchronous. If Redis is not configured, Celery runs in eager mode (the job is already `done` on the first poll), so the client code path is identical. `GET /api/me/` capabilities gain `"async_jobs": true`.

## Config contract (env)

Backend `backend/.env`: `SECRET_KEY, DEBUG, ALLOWED_HOSTS, DATABASE_URL (Supabase Postgres; sqlite fallback if empty), SUPABASE_URL, SUPABASE_JWT_SECRET, CLOUDINARY_URL | CLOUDINARY_CLOUD_NAME/API_KEY/API_SECRET, FRONTEND_URL, PUBLIC_BASE_URL, MAX_UPLOAD_MB, LIBREOFFICE_PATH, GHOSTSCRIPT_PATH, REDIS_URL (Celery broker/result; empty = eager mode)`.
Frontend `frontend/.env.local`: `NEXT_PUBLIC_API_URL, NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY`.
