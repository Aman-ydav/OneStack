# Google Search Console: step by step

Goal: tell Google your site exists, prove it is yours, hand it the sitemap, and ask it to look at your best pages first.

## Before you start (5 minutes, important)

1. **Know your exact address.** In Vercel > your project > Domains, copy the stable name, e.g. `https://one-stack.vercel.app`. Do not use the long one-off addresses like `one-stack-eoqi2l63u-...vercel.app` (they change on every push).
2. In Vercel > Settings > Environment Variables, set `NEXT_PUBLIC_SITE_URL` to that exact address (with `https://`, no trailing slash), for **Production**. Then redeploy (Deployments > the latest > ... > Redeploy).
3. Check both files show your address, not `localhost`:
   - `https://YOUR-SITE/sitemap.xml` lists about 50 URLs that all start with your address.
   - `https://YOUR-SITE/robots.txt` ends with `Sitemap: https://YOUR-SITE/sitemap.xml`.

If you skip step 2, the sitemap lists `localhost` and Google ignores it.

## Step 1: Add the property
1. Open https://search.google.com/search-console and sign in with your Google account.
2. Click the property picker (top left) > **Add property**.
3. Choose **URL prefix** (the right-hand box). Type your exact address, e.g. `https://one-stack.vercel.app`, and click **Continue**.

Why not "Domain"? That option needs you to edit DNS records, which you cannot do on a `vercel.app` address. Once you own a real domain, use Domain.

## Step 2: Verify ownership
1. In the verification screen, expand **HTML tag**.
2. You will see something like `<meta name="google-site-verification" content="abc123XYZ..." />`. Copy **only the value inside content="..."**.
3. In Vercel > Settings > Environment Variables add:
   - Name: `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION`
   - Value: the code you copied
   - Environment: Production
4. Redeploy (Deployments > latest > ... > Redeploy). Wait until it says Ready.
5. Check it: open your site, right-click > View page source, search for `google-site-verification`. Your code should be there.
6. Back in Search Console click **Verify**. You should see "Ownership verified".

Do not remove that env var later. Google re-checks it now and then.

Alternative (file method): choose **HTML file**, download `googleXXXXXXXX.html`, put it in `frontend/public/`, push to GitHub, wait for the deploy, then click Verify.

## Step 3: Submit the sitemap
1. Left menu > **Indexing > Sitemaps**.
2. In "Add a new sitemap" type `sitemap.xml` and click **Submit**.
3. Status should become **Success** with about 50 discovered pages. If it says "Couldn't fetch", wait a few minutes and retry; also open the sitemap URL in your browser to be sure it loads.

## Step 4: Ask Google to look at your best pages
1. Paste a full URL into the search bar at the top (URL inspection).
2. If it says "URL is not on Google", click **Request indexing** and wait for the confirmation.
3. Do this for your top pages (there is a daily limit of roughly 10, so spread them over a few days):
   - `/`
   - `/word-to-pdf`
   - `/merge-pdf`
   - `/compress-pdf`
   - `/compress-image-to-20kb`
   - `/compress-image-to-100kb`
   - `/png-to-jpg`
   - `/pdf-to-word`
   - `/qr-code-generator`
   - `/url-shortener`

The rest are found through the sitemap and the links in the footer.

## Step 5: Add Bing too (2 minutes)
Go to https://www.bing.com/webmasters, sign in, and choose **Import from Google Search Console**. It copies your site and sitemap. Optional meta-tag method: set `NEXT_PUBLIC_BING_SITE_VERIFICATION` the same way as Google's.

## What to expect
- **First few days:** most pages show "Discovered, currently not indexed" or "Crawled, currently not indexed". That is normal for a brand new site. It does not mean something is broken.
- **1 to 4 weeks:** pages start appearing under **Indexing > Pages** as "Indexed". Impressions appear under **Performance**.
- **Months:** ranking for real searches. Small sites usually win the specific searches first ("compress image to 20kb", "webp to png"), not "word to pdf". See `SEO.md`.

## Weekly 5-minute check
- **Indexing > Pages:** how many pages are indexed, and the reasons for the others.
- **Performance:** which searches show your pages, impressions, clicks, average position. If a page has many impressions but few clicks, rewrite its title and description in `frontend/src/lib/seo/pages.ts`.
- **Experience > Core Web Vitals** (appears after enough visits): fix anything marked Poor.

## Things not to do
- Do not submit Vercel preview addresses (the long ones).
- Do not request indexing again and again for the same page. It does not speed anything up.
- Do not buy backlinks. Earn them (see `SEO.md`).

## Heads-up about the address
Ranking on `*.vercel.app` is possible but weaker, and everything you build there belongs to that address. If you later buy a domain, you must move with 301 redirects and Google needs time to relearn everything. If you plan to buy one anyway, do it before you push hard on SEO, then add it as a **Domain** property: Search Console gives you a TXT record to add in your DNS.
