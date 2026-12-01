# OneStack frontend

Next.js 15 (App Router, TypeScript) + Tailwind v4 + `motion`. Talks to the Django API described in `../docs/API.md`.

## Run

```
cp .env.example .env.local     # then fill in values
npm install
npm run dev                    # http://localhost:3000
npm run build && npm start
```

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_API_URL` | Django backend, default `http://localhost:8000` |
| `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase Auth. Leave empty to run guest-only: every tool works, sign-in and the dashboard show a friendly "not configured" state. |

## Structure

- `src/app/` pages: `/` landing, `/tools`, `/shorten`, `/qr`, `/image/{convert,resize,compress}`, `/pdf`, `/pdf/compress`, `/convert`, `/login`, `/signup`, `/dashboard/**` (auth required), `/link-unavailable`.
- `src/lib/api.ts` typed client for every endpoint. Always sends `X-Guest-Id`; adds `Authorization: Bearer` when a Supabase session exists. `runToolSmart` uses background jobs (`async=true` + 1s polling) for PDF compress, document convert, PDF to images, and batches of 5+ files.
- `src/components/AuthProvider.tsx` Supabase session context. Calls `POST /api/claim/` once per user after login so guest links, QR codes and files move to the account.
- `src/components/ToolRunner.tsx` + `ToolResult.tsx` shared upload, options, progress and result UI (before/after sizes, previews, downloads, ZIP, sign-in nudge for guests).
- `src/components/aceternity/` local, Aceternity-style components (Spotlight, Background Beams, Bento Grid, Card Spotlight, Hover Border Gradient, Floating Navbar, File Upload, Text Generate Effect, Meteors, Tabs). Recreated from the look and motion of ui.aceternity.com; no pro source is copied.
- `src/stageshow/kit/` the Stageshow kit (from `.agents/skills/stageshow`). The landing bento grid (`src/components/landing/Bento.tsx`) follows `references/bento.md`: one hero, one window, one `Stage` per tile, copy outside the picture, each tile plays once on scroll-in.

## Notes

- Auth is optional everywhere. Only `/dashboard/**` redirects to `/login?next=...`.
- Do not wrap the bento grid in a single `Stage`; each tile measures its own picture width.

## Windows note

Run `npm run build` from PowerShell or cmd. In Git Bash the lower-case drive letter (`c:\...`) makes Next 15 fail with `Invariant: no direct app page entry found for /_not-found`. The code is fine; the same build passes from PowerShell.
