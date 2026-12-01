# Google sign-in setup (the only login method)

OneStack signs people in with Google only. There are no passwords and no confirmation emails, so you do not need an email sender. Everything is free.

How it works: the site sends the visitor to Google, Google sends them back to **Supabase**, and Supabase sends them to `/auth/callback` on your site, which finishes the sign-in. Your API already accepts the Supabase login, so nothing changes there.

You need to set up three places: Google Cloud, Supabase and Vercel. Your Supabase project address is `https://gngnefmzggxfpohvsjcd.supabase.co` (that is the project ID `gngnefmzggxfpohvsjcd`).

> **Ignore Supabase's "OAuth Server" page.** That feature makes Supabase act as a login provider for *other* apps. You do not need it. Leave it switched off.

## A. Google Cloud (about 10 minutes)

1. Go to https://console.cloud.google.com and sign in. Create a project (top bar > New project), e.g. `OneStack`.
2. Open **APIs & Services > OAuth consent screen** (newer console: **Google Auth Platform**) and click **Get started** or **Configure**.
   - App name: `OneStack`
   - User support email: your email
   - Audience: **External**
   - Developer contact email: your email
3. Under **Data Access** (or Scopes) add these three, and nothing else: `openid`, `.../auth/userinfo.email`, `.../auth/userinfo.profile`. They are the basic ones, so Google does not require a review.
4. Under **Audience**, click **Publish app** so it moves from "Testing" to "In production". If you skip this, only people you list as "test users" can sign in.
5. Under **Branding > Authorized domains** add `supabase.co`.
6. Open **Credentials > Create credentials > OAuth client ID**.
   - Application type: **Web application**
   - Name: `OneStack web`
   - **Authorized JavaScript origins** (add each):
     - `https://YOUR-SITE.vercel.app` (your stable Vercel address)
     - `http://localhost:3000`
   - **Authorized redirect URIs** (exactly this one):
     - `https://gngnefmzggxfpohvsjcd.supabase.co/auth/v1/callback`
7. Click **Create**. Copy the **Client ID** and the **Client secret**. Keep the secret private.

## B. Supabase (3 minutes)

1. **Authentication > Sign In / Providers > Google**: switch it on, paste the Client ID and Client secret, **Save**.
2. Same page, **Email**: switch it **off**, so no one can sign up with an email and password through the API either. Do the same for any other provider you do not use.
3. **Authentication > URL Configuration**:
   - **Site URL**: `https://YOUR-SITE.vercel.app`. Your screen currently shows `http://localhost:3000`. Change it, or visitors on the live site are sent to localhost after signing in.
   - **Redirect URLs**: add `https://YOUR-SITE.vercel.app/**` and `http://localhost:3000/**`.
4. Save.

## C. Vercel

Nothing new to add. `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are already set. Push the code (below) and Vercel redeploys.

## D. Test it

1. Open your live site, then `/login` and click **Continue with Google**.
2. Choose an account. You should land on `/dashboard`, signed in, with a "You're signed in" message.
3. Try the same on `http://localhost:3000` while the site runs locally.
4. Make a short link as a guest first, then sign in: you should see "Moved 1 item to your account".

## If something goes wrong

| What you see | Cause and fix |
|---|---|
| Google says **redirect_uri_mismatch** | The redirect URI in Google Cloud must be exactly `https://gngnefmzggxfpohvsjcd.supabase.co/auth/v1/callback`. No trailing slash, https. |
| "Google sign-in isn't switched on for this site yet" | Supabase > Providers > Google is off, or the Client ID/secret was not saved. |
| After login you land on `localhost` | Supabase Site URL is still `http://localhost:3000`, or your live address is missing from Redirect URLs. |
| Google says **Access blocked: app not verified** or only test users can sign in | The consent screen is still in Testing. Publish it (A4). |
| "Sign-in didn't finish" on the callback page | The login was opened in a different browser or took too long. Click Try again. |
| Signed in on the site but dashboard says "Invalid token" | Backend cannot verify the login. Check `SUPABASE_URL` and `SUPABASE_JWT_SECRET` on Render. |
