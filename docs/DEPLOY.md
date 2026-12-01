# Deploying OneStack to production (paid, more powerful setup)

> **Want zero cost?** Use [`DEPLOY-FREE.md`](DEPLOY-FREE.md) instead: Vercel + Render free + Supabase + Cloudinary. This guide is for when you rent a small server (LibreOffice, no sleeping).

Follow this top to bottom. Prices and dashboard labels change, so treat names and prices as a guide and trust what the dashboard shows.

## 1. The plan

| Piece | Where it runs | Cost (approx.) |
|---|---|---|
| Domain name | Cloudflare Registrar (sold at cost) | about $10 to $12 a year for a .com |
| DNS, CDN, HTTPS in front | Cloudflare | free |
| Website (Next.js, `frontend/`) | Vercel | Hobby is free but **non-commercial only**; Pro is paid |
| API (Django, `backend/`) | A small Linux server (VPS) | about $5 to $12 a month |
| Database and login | Supabase (you already have it) | free tier to start |
| Image/file storage | Cloudinary | free tier to start |
| Background jobs | Redis on Upstash (optional) | free tier |

## 2. Your questions, answered

**Does Cloudflare or Vercel give a free public domain?** No. Vercel gives you a free address like `onestack.vercel.app` and Cloudflare Pages gives `*.pages.dev`, but neither is a real domain of your own. Cloudflare sells real domains at cost (no markup, but not free). For search ranking and trust, buy a domain. You can start on the free `vercel.app` address to test and move later.

**Vercel or Cloudflare for the website?** Use **Vercel**: it is made for Next.js and is the least work. One rule: Vercel's free Hobby plan is for non-commercial use only ([Vercel fair use guidelines](https://vercel.com/docs/limits/fair-use-guidelines)). If you run ads or charge money, use their Pro plan. Cloudflare can host Next.js too and its free plan allows commercial use, but it needs an extra adapter and more setup, so start with Vercel.

**What does "server install" mean?** Django needs two ordinary programs on the computer it runs on, the same way Word must be installed to open a .docx:

- **LibreOffice** turns Word, Excel and PowerPoint files into PDFs that look right.
- **Ghostscript** helps shrink PDFs more.

They are programs, not Python packages, so they cannot be installed on Vercel. That is why the API runs on its own small Linux server, where one command installs them (step 6). Without them the app still works, but Word to PDF looks plainer and PDF compression is a bit weaker.

## 3. Everything you need to collect

### Accounts to create
Cloudflare, GitHub, Vercel, a VPS provider (Hetzner, DigitalOcean, Vultr or AWS Lightsail), Cloudinary. You already have Supabase. Optional: Upstash (Redis).

### Website variables (Vercel > your project > Settings > Environment Variables)

| Variable | Value | Where to get it |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | `https://api.yourdomain.com` | your own API address (step 7) |
| `NEXT_PUBLIC_SITE_URL` | `https://yourdomain.com` | your own domain |
| `NEXT_PUBLIC_SUPABASE_URL` | `https://xxxx.supabase.co` | Supabase dashboard > Project Settings > API > Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | long key | same page: the `anon` public key (newer dashboards call it the Publishable key) |
| `SHORT_LINK_PROXY` and `API_ORIGIN` | `1` and `https://api.yourdomain.com` | optional: makes short links look like `yourdomain.com/s/abc` (also set `SHORT_LINK_BASE_URL` on the server) |

These are public by design (they end up in the browser). The Supabase **service role** key is never needed here and must never go in these.

### API variables (`/srv/onestack/backend/.env` on the server)

| Variable | Value | Where to get it |
|---|---|---|
| `SECRET_KEY` | long random text | on your computer run `python -c "import secrets; print(secrets.token_urlsafe(50))"` |
| `DEBUG` | `False` | type it |
| `ALLOWED_HOSTS` | `api.yourdomain.com` | your API address |
| `FRONTEND_URL` | `https://yourdomain.com` | your domain |
| `PUBLIC_BASE_URL` | `https://api.yourdomain.com` | your API address |
| `SHORT_LINK_BASE_URL` | empty, or `https://yourdomain.com` | see the optional row above |
| `CORS_ALLOWED_ORIGINS` | `https://yourdomain.com,https://www.yourdomain.com` | your domain, with and without www |
| `NUM_PROXIES` | `2` | type it (Cloudflare plus nginx) |
| `HSTS_SECONDS` | `0` for now | raise to `31536000` after step 10 |
| `DATABASE_URL` | `postgresql://postgres.xxxx:PASSWORD@aws-0-REGION.pooler.supabase.com:5432/postgres` | Supabase: click **Connect** on the project page, choose **Session pooler**, copy the URI. Replace `[YOUR-PASSWORD]` with your database password (Project Settings > Database > Reset password if you forgot it). Use Session pooler because it works over IPv4; the Direct connection is IPv6-only unless you pay for the IPv4 add-on. |
| `SUPABASE_URL` | `https://xxxx.supabase.co` | same as the website variable |
| `SUPABASE_JWT_SECRET` | secret | Supabase > Project Settings > JWT Keys > legacy JWT secret. Needed only if your project signs logins with the legacy secret. If it uses the newer signing keys, leave it empty; the API then checks logins through `SUPABASE_URL`. If sign-in says "Invalid token" in production, fill it in. |
| `CLOUDINARY_URL` | `cloudinary://KEY:SECRET@CLOUDNAME` | Cloudinary Console > Settings (gear) > API Keys > copy the API environment variable |
| `REDIS_URL` | `rediss://default:PASSWORD@HOST:PORT` | optional: Upstash console > create Redis database > copy the `rediss://` URL |
| `MAX_UPLOAD_MB`, retention values | keep the defaults | see `backend/.env.example` |

Do not commit `.env` files. They are already git-ignored.

## 4. Step by step

### Step 1. Buy the domain
1. Create a Cloudflare account. Go to Domain Registration > Register Domains, search your name, buy it. Cloudflare becomes the DNS for it automatically.

### Step 2. Put the code on GitHub
```
cd C:\dev\OneStack
git init
git add .
git commit -m "OneStack"
```
Create a **private** repository on GitHub, then follow its "push an existing repository" commands. Check that no `.env` file appears in `git status` before committing.

### Step 3. Cloudinary
Sign up, open Settings > API Keys and copy the API environment variable. That is `CLOUDINARY_URL`.

### Step 4. Optional: Redis for background jobs
Without Redis, every conversion runs while the visitor waits. That is fine for small files but long conversions can hit Cloudflare's roughly 100 second limit. For a real launch, create a free Redis at Upstash and keep the `rediss://` URL for `REDIS_URL`. You will start two extra services in step 6.

### Step 5. Rent the server
1. Create a VPS: Ubuntu 24.04, **2 GB RAM** (LibreOffice needs memory), add your SSH key.
2. Note its IP address. In the provider's firewall allow ports 22, 80 and 443.

### Step 6. Set up the server
Connect and install the programs:
```
ssh root@SERVER_IP
apt update && apt upgrade -y
apt install -y python3-venv python3-pip nginx git ufw \
  libreoffice-writer libreoffice-calc libreoffice-impress ghostscript fonts-liberation fonts-dejavu
adduser --disabled-password --gecos "" onestack
mkdir -p /srv/onestack && chown onestack:onestack /srv/onestack
```
Get the code and install it (for a private repo, use a GitHub deploy key or a personal access token in the clone URL):
```
su - onestack
cd /srv/onestack
git clone https://github.com/YOURNAME/YOURREPO.git .
cd backend
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt
nano .env          # paste the API variables from section 3, save with Ctrl+O, exit with Ctrl+X
.venv/bin/python manage.py migrate
exit
```
Start the API as a service:
```
cp /srv/onestack/deploy/onestack-api.service /etc/systemd/system/
systemctl daemon-reload
systemctl enable --now onestack-api
systemctl status onestack-api
```
Cleanup of expired files, choose one:
```
# without Redis: a cron job every 15 minutes
touch /var/log/onestack-cleanup.log && chown onestack /var/log/onestack-cleanup.log
sudo -u onestack crontab /srv/onestack/deploy/cleanup.cron

# with Redis: run the worker and the scheduler instead
cp /srv/onestack/deploy/onestack-worker.service /srv/onestack/deploy/onestack-beat.service /etc/systemd/system/
systemctl daemon-reload && systemctl enable --now onestack-worker onestack-beat
```

### Step 7. Point your API address at the server (Cloudflare)
1. Cloudflare > your domain > DNS > Add record: type **A**, name `api`, value = server IP, proxy status **Proxied** (orange cloud).
2. SSL/TLS > Overview: set the mode to **Full (strict)**.
3. SSL/TLS > Origin Server > Create Certificate (keep the defaults). Copy the certificate and the private key. On the server:
```
mkdir -p /etc/ssl/cloudflare
nano /etc/ssl/cloudflare/origin.pem     # paste the certificate
nano /etc/ssl/cloudflare/origin.key     # paste the private key
chmod 600 /etc/ssl/cloudflare/origin.key
```
4. Install the web server config (edit `api.yourdomain.com` inside the file first):
```
cp /srv/onestack/deploy/nginx-api.conf /etc/nginx/sites-available/onestack-api
nano /etc/nginx/sites-available/onestack-api
ln -s /etc/nginx/sites-available/onestack-api /etc/nginx/sites-enabled/
rm -f /etc/nginx/sites-enabled/default
nginx -t && systemctl reload nginx
ufw allow OpenSSH && ufw allow 'Nginx Full' && ufw enable
```
5. Test in a browser: `https://api.yourdomain.com/api/health/` should show `{"ok": true}`, and `https://api.yourdomain.com/api/me/` should show `"libreoffice": true, "ghostscript": true`.

### Step 8. Deploy the website on Vercel
1. vercel.com > sign up with GitHub > Add New > Project > import your repository.
2. Framework: Next.js. **Root Directory: `frontend`**.
3. Add the website variables from section 3, then Deploy.
4. Project > Settings > Domains: add `yourdomain.com` and `www.yourdomain.com`. Vercel shows the DNS records to create; add exactly those in Cloudflare DNS and set their proxy status to **DNS only (grey cloud)**. Choose which of the two is the main address; Vercel redirects the other.
5. Any time you change a website variable, redeploy (they are baked in at build time).

### Step 9. Tell Supabase about your domain
Supabase > Authentication > URL Configuration:
- Site URL: `https://yourdomain.com`
- Redirect URLs: add `https://yourdomain.com/**`, `https://www.yourdomain.com/**` and `http://localhost:3000/**`

Also set up your own email sender (Authentication > SMTP Settings, for example Resend or Brevo). Supabase's built-in email is heavily rate limited and will block sign-ups during a launch.

## 5. After going live

1. **Smoke test as a guest:** open `/word-to-pdf`, `/compress-image-to-20kb`, `/merge-pdf`, `/qr-code-generator` and `/url-shortener`, run each with a real file, and download the result.
2. **Test an account:** sign up, confirm the email, sign in, make a short link, open it, check the click shows up in the dashboard, make a QR, save it.
3. **Check the browser console** on the live site. A red CORS message means `CORS_ALLOWED_ORIGINS` is wrong.
4. **Turn on HSTS:** once everything works over HTTPS, set `HSTS_SECONDS=31536000` in the server `.env` and run `systemctl restart onestack-api`.
5. **Cloudflare protection:** Security > Bots > turn on Bot Fight Mode. Add a rate-limiting rule for `/api/tools/` (the free plan includes one). Do not cache `/api/*`.
6. **Uptime alerts:** a free monitor such as UptimeRobot on `https://api.yourdomain.com/api/health/` and on the home page.
7. **Backups:** Supabase holds your data. Check its backup options on your plan. Processed files are temporary by design.
8. **Search:** submit the sitemap in Google Search Console and Bing Webmaster Tools (see `docs/SEO.md`).
9. **Logs when something breaks:** `journalctl -u onestack-api -f` on the server.

### Shipping an update later
```
ssh root@SERVER_IP
su - onestack
cd /srv/onestack && git pull
cd backend && .venv/bin/pip install -r requirements.txt && .venv/bin/python manage.py migrate
exit
systemctl restart onestack-api        # and onestack-worker if you use Redis
```
The website redeploys by itself on Vercel each time you push to GitHub.

## 6. Easier but pricier alternative for the API
Platforms like Railway can run the API without you managing a server, and can install LibreOffice and Ghostscript through a `nixpacks.toml` file (`aptPkgs`). You pay by usage and get less control. The environment variables are the same as in section 3.
