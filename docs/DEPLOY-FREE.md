# Free deployment (nothing to pay)

This is the zero-cost way to put OneStack online. The paid, more powerful setup is in `DEPLOY.md`.

| Piece | Free service | What you get |
|---|---|---|
| Website | **Vercel** | the site on `yourname.vercel.app` |
| API (Django) | **Render**, free web service | the API on `onestack-api.onrender.com` |
| Database + login + file storage | **Supabase** (you have it) | Postgres, Auth, 1 GB storage for PDFs and documents |
| Images | **Cloudinary** (you have it) | 25 credits a month, no card |
| Keep the API awake (optional) | **UptimeRobot** | free pings every 5 minutes |

Facts checked while writing this: Render's free web service has 512 MB RAM and 0.1 CPU, sleeps after 15 minutes without traffic (waking takes up to about a minute), has a disk that is wiped on every restart, and gets 750 free hours a month ([Render docs](https://render.com/docs/free)). Cloudinary's free plan is 25 credits a month with no card ([Cloudinary pricing](https://cloudinary.com/documentation/pricing.md)). Vercel's free Hobby plan is for non-commercial use only ([Vercel fair use](https://vercel.com/docs/limits/fair-use-guidelines)). Check each page again before you rely on a number, since free tiers change.

## What the free setup cannot do (be honest with yourself)

- **The API sleeps.** After 15 idle minutes, the first tool use waits up to a minute while it wakes. Pages load instantly (they are on Vercel); only the first conversion is slow. UptimeRobot pinging `/api/health/` every 5 minutes keeps it awake. Render does not like pings used this way, so it is allowed to change, but it is the usual trick.
- **It is small.** 512 MB RAM and a slow CPU. The blueprint caps uploads at 10 MB (which also matches Cloudinary's free image limit). Big PDFs take longer or can fail.
- **No LibreOffice.** Render's free Python service cannot install programs, so Word, Excel and PowerPoint to PDF use the built-in converter (keeps text, headings and tables, simpler layout). Everything else works fully. For real LibreOffice, use a free Oracle Cloud VM and follow `DEPLOY.md`; Oracle reclaims idle free VMs and reports in 2026 say the free ARM limits were reduced ([InfoQ](https://infoq.com/news/2026/07/oracle-cloud-free-tier-limits/)), so it is less dependable.
- **No custom domain yet.** You use `*.vercel.app` and `*.onrender.com`. A domain is the one thing that is not free (about $10 a year) and is worth adding later for search ranking.
- **Vercel Hobby is non-commercial.** If you start earning from the site (ads, subscriptions), move to a plan that allows it.
- **Supabase free projects can pause** after a period without activity. Keep the site in use or open the dashboard now and then, and check Supabase's current rules.

Files are kept safe from Render's wiped disk: PDFs, ZIPs and documents go to Supabase Storage, images go to Cloudinary. Nothing important lives on Render's disk.

## Step by step

### 1. Put the code on GitHub
Create a **private** repository, then in `C:\dev\OneStack`: `git init`, `git add .`, `git commit -m "OneStack"` and push using the commands GitHub shows. The `.env` files are git-ignored. Check that none shows up in `git status`.

### 2. Supabase (storage and keys)
1. **Storage** > New bucket > name `onestack-files`, keep it **Private**.
2. **Project Settings > API**: copy the Project URL, the `anon` key (for Vercel) and the **`service_role` key** (for Render only; it is a master key, never put it on Vercel or in the browser).
3. Click **Connect** > **Session pooler** and copy the connection string; replace `[YOUR-PASSWORD]` with your database password (Project Settings > Database > reset it if you forgot). Session pooler works over IPv4, which Render needs.
4. Optional: **Project Settings > JWT Keys** > the legacy JWT secret, only if sign-in later says "Invalid token".

### 3. Deploy the API on Render
1. render.com > sign up with GitHub > **New > Blueprint** > pick your repo. Render reads `render.yaml`.
2. It asks for the values below. For the three address values you do not know yet, type a guess now and fix them in step 5.

| Variable | Value |
|---|---|
| `ALLOWED_HOSTS` | `onestack-api.onrender.com` (the host part of your Render address; the dashboard shows it) |
| `PUBLIC_BASE_URL` | `https://onestack-api.onrender.com` |
| `FRONTEND_URL` | your Vercel address (step 4) |
| `CORS_ALLOWED_ORIGINS` | the same Vercel address |
| `DATABASE_URL` | the Session pooler string from step 2 |
| `SUPABASE_URL` | the Project URL |
| `SUPABASE_JWT_SECRET` | leave empty unless you needed step 2.4 |
| `SUPABASE_SERVICE_KEY` | the `service_role` key |
| `CLOUDINARY_URL` | Cloudinary Console > Settings > API Keys > the API environment variable |

3. Deploy. When it is live open `https://YOUR-API.onrender.com/api/health/` (should show `{"ok": true}`) and `/api/me/` (should show `"durable_storage": true`, `"cloudinary": true`).

### 4. Deploy the website on Vercel
1. vercel.com > sign up with GitHub > Add New > Project > your repo. **Root Directory: `frontend`**. Framework: Next.js.
2. Environment variables:

| Variable | Value |
|---|---|
| `NEXT_PUBLIC_API_URL` | your Render address, e.g. `https://onestack-api.onrender.com` |
| `NEXT_PUBLIC_SITE_URL` | your Vercel address, e.g. `https://onestack.vercel.app` |
| `NEXT_PUBLIC_SUPABASE_URL` | the Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | the `anon` key |

3. Deploy. Short links will look like `onestack-api.onrender.com/s/abc`. To make them `onestack.vercel.app/s/abc`, also set on Vercel `SHORT_LINK_PROXY=1` and `API_ORIGIN=<your Render address>`, and on Render `SHORT_LINK_BASE_URL=<your Vercel address>`, then redeploy both.

### 5. Connect the two (fix the guesses)
On Render, set `FRONTEND_URL` and `CORS_ALLOWED_ORIGINS` to your real Vercel address (no trailing slash) and let it redeploy. If the browser console shows a CORS error later, this is the setting to check.

### 6. Supabase login settings
Supabase > Authentication > URL Configuration: Site URL = your Vercel address; add `https://YOUR-SITE.vercel.app/**` and `http://localhost:3000/**` to Redirect URLs. Supabase's built-in sign-up email is heavily rate limited; for a real launch add a free email sender under Authentication > SMTP Settings (Brevo and Resend both have free plans).

### 7. Optional: keep the API awake
uptimerobot.com (free) > New monitor > HTTP(s) > `https://YOUR-API.onrender.com/api/health/` every 5 minutes. A side benefit: it alerts you if the API goes down.

### 8. Test it
As a guest: open `/compress-image-to-20kb`, `/merge-pdf` and `/qr-code-generator`, run each with a real file, download the result. Then sign up, sign in, make a short link, open it, and check the click shows in the dashboard. The first request after a quiet period may take a minute. That is the free tier, not a bug.

## Updating later
Push to GitHub. Vercel and Render both redeploy on their own.

## When you outgrow it
Buy a domain (point it at Vercel), move the API to a small VPS with LibreOffice (see `DEPLOY.md`), and add Redis for background jobs. None of that requires changing the code.
