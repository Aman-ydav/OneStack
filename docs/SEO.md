# OneStack: SEO and marketing plan

Goal: when someone searches "word to pdf", "compress image to 20kb", "merge pdf" or "qr code generator", OneStack shows up and the result opens **the exact tool for that search**, ready to use.

**Honest expectations.** Nobody can guarantee a #1 ranking. These queries are dominated by large, old sites, and a new domain usually needs several months and some backlinks before it ranks. What this plan does is remove every technical reason not to rank, and aim at the searches where a small site can win first (see "Where to win first").

## 1. Market research

Third-party keyword snapshots (Ahrefs data as shown on public pages, 2025; treat as approximate and re-check in Search Console or a paid tool):

| Search | Approx. monthly searches (global) |
|---|---|
| jpg to pdf | 4.8 M |
| pdf to word | 4.0 M |
| word to pdf | 2.5 M |
| merge pdf | 1.6 to 1.7 M |
| compress pdf | 1.6 M |

Sources: [pdf.io keyword snapshot](https://ahrefs.com/websites/pdf.io), [pdf24 keyword snapshot](https://ahrefs.com/websites/pdf24.org).

What the winners do:

- **iLovePDF** grew through organic search first and reached very large traffic (see [YourStory](https://yourstory.com/2026/02/ilovepdf-beats-amazon-india-traffic)). **Smallpdf** gets roughly 45% of its visits from Google organic (Semrush estimate) and has a huge, translated sitemap ([Hype School analysis](https://dev.to/hypeschool/how-smallpdf-gets-customers-for-its-pdf-tool-suite-p32)).
- The playbook is "free tools SEO": one tool, many landing pages, each matching a specific search. Ahrefs describes it, including one page per format pair, in [The Free Tools SEO Strategy](https://ahrefs.com/blog/the-free-tools-seo-strategy/).
- **Target-size compression is a real niche.** Exam, job and government forms demand photos and signatures under 20, 50 or 100 KB, and many small sites exist only for this (for example [codia.ai](https://codia.ai/tools/compress-image-to-20kb), [edesy](https://edesy.in/tools/compress-image-to-20kb)). Some forms also demand exact pixel dimensions, so our resizer is linked from those pages.

## 2. Positioning

- **One-liner:** every link, file and QR code in one place, with no account needed.
- **Why users pick us over single-purpose tools:** no sign-up and no watermark; one site for PDF, images, documents, QR and short links; exact-size compression (KB targets); optional account for history and analytics.
- **Audiences:** students and job or exam applicants (size-limited uploads, Word/PDF conversion); office workers (merge, compress, convert); small businesses and creators (QR codes, short links with analytics); developers and marketers (links, QR, image formats for the web).

## 3. Keyword map (what is built)

Every row is a live page generated from `frontend/src/lib/seo/pages.ts`.

| Cluster | Example searches | Pages |
|---|---|---|
| PDF basics | merge pdf, split pdf, compress pdf, rotate pdf, reorder pdf pages | `/merge-pdf` `/split-pdf` `/compress-pdf` `/rotate-pdf` `/reorder-pdf-pages` |
| PDF and images | pdf to jpg, pdf to png, jpg to pdf, png to pdf, image to pdf | `/pdf-to-jpg` `/pdf-to-png` `/jpg-to-pdf` `/png-to-pdf` `/image-to-pdf` |
| PDF to size | compress pdf to 100kb / 200kb / 500kb / 1mb | `/compress-pdf-to-100kb` and 3 more |
| Office to PDF | word to pdf, excel to pdf, powerpoint to pdf, text to pdf | `/word-to-pdf` `/excel-to-pdf` `/powerpoint-to-pdf` `/text-to-pdf` |
| From PDF | pdf to word, pdf to text | `/pdf-to-word` `/pdf-to-text` |
| Data | csv to excel, excel to csv, word to text | `/csv-to-excel` `/excel-to-csv` `/word-to-text` |
| Image formats | png to jpg, jpg to png, webp to png, webp to jpg, png to webp, jpg to webp, tiff to jpg | one page per pair |
| Image size | compress image, compress image to 20kb / 50kb / 100kb / 200kb, resize image | `/compress-image` `/compress-image-to-20kb` ... `/resize-image` |
| Links and QR | url shortener, qr code generator, wifi qr code, vcard qr code, link to qr code, pdf to qr code | `/url-shortener` `/qr-code-generator` `/wifi-qr-code-generator` `/contact-qr-code-generator` `/link-to-qr-code` `/pdf-to-qr-code` |

### Where to win first

Head terms ("word to pdf", "merge pdf") are brutal for a new site. Realistic early wins, in order:

1. **Size-specific searches:** compress image to 20/50/100 KB, compress pdf to 100/200 KB. Lower competition, high intent, and we have a genuine edge (exact target size).
2. **Format pairs:** webp to png, webp to jpg, tiff to jpg, png to webp.
3. **QR long-tail:** wifi qr code, vcard qr code, pdf to qr code.
4. **Head terms** come later, with backlinks and time.

## 4. What the site already does for SEO

- One indexable URL per intent, the working tool embedded above the fold, unique H1, title, meta description, intro, steps, benefits, tips and FAQ per page.
- Titles of about 50 to 58 characters with the brand appended; descriptions of up to 158 characters; canonical URLs on every page.
- Structured data on each landing page: `WebApplication` (free offer), `FAQPage`, `HowTo`, `BreadcrumbList`; site-wide `Organization` and `WebSite`. No fake ratings or reviews.
- `sitemap.xml` and `robots.txt` generated from the same data; private pages (dashboard, login) are disallowed.
- Generated social cards per page (`opengraph-image`), so shared links always have a proper preview.
- Static generation: pages are pre-rendered HTML, fast to load, and content is readable without JavaScript.
- Internal linking: footer (keyword-rich links to the top pages), `/tools` hub (every page grouped), "More free tools" block on every page, home page links.
- Honest copy: limits and caveats are stated (for example Word layout can differ, PDF to Word is not OCR).

## 5. Before you launch (checklist)

1. **Domain and HTTPS.** Pick a short, memorable domain. Redirect `www` to the bare domain (or the reverse) with a 301.
2. **Set `NEXT_PUBLIC_SITE_URL`** in the frontend environment to the real domain (no trailing slash) and rebuild. Canonicals, the sitemap and structured data all use it. Right now they point at localhost.
3. **Set `FRONTEND_URL` and `PUBLIC_BASE_URL`** on the backend, and `CORS_ALLOWED_ORIGINS` to the real frontend origin.
4. **Install LibreOffice and Ghostscript on the server.** People judge a converter by the output. With LibreOffice, Word, Excel and PowerPoint to PDF look far closer to the original than the built-in fallback.
5. **Add `public/logo-mark.svg`** (see `docs/ASSETS.md`) so the favicon and structured-data logo resolve.
6. **Google Search Console:** verify the domain, submit `/sitemap.xml`, then use URL Inspection to request indexing for the top 10 pages. Do the same in **Bing Webmaster Tools** (also covers DuckDuckGo and Ecosystem search).
7. **Analytics:** add a privacy-friendly tool (Plausible, Umami, or Cloudflare Web Analytics) and track tool completions as events.
8. **Speed check:** run PageSpeed Insights on `/`, `/word-to-pdf` and `/compress-image-to-20kb`. Aim for good Core Web Vitals on mobile.
9. **Monitoring:** uptime check on `/api/health/`, and error tracking (Sentry) so a broken tool is noticed before Google notices.

## 6. Growing it (90 days)

**Weeks 1 to 2: launch and index.** Submit sitemaps, request indexing, fix anything Search Console flags (coverage, mobile usability).

**Weeks 2 to 6: content that earns links and long-tail traffic.**

- Publish 8 to 12 guides under `/guides/...`, each linking to the tools: "Photo and signature size for common exam forms" (a reference table people will link to; verify each limit on the official portal), "How to compress a PDF without losing quality", "PNG vs JPG vs WEBP", "How to make a Wi-Fi QR code", "Word to PDF without Word".
- Add the next tool pages (each is one entry in `pages.ts`, plus a backend feature when needed): `heic-to-jpg` (very high demand, needs HEIC support in the backend), `pdf-to-excel`, `unlock-pdf`, `add-page-numbers-to-pdf`, `watermark-pdf`, `jpg-to-webp` bulk, `image-to-text` (OCR).

**Weeks 4 to 12: links and distribution.**

- Directories and launches: Product Hunt, Show HN, Indie Hackers, BetaList, AlternativeTo (list as an alternative to the big PDF suites), Toolify and similar "free tools" directories, relevant subreddits (r/InternetIsBeautiful, r/SideProject; follow each community's self-promotion rules).
- Helpful answers where people ask "how do I compress a photo to 50 KB" (Quora, Reddit, StackExchange, student and job-prep forums), linking to the relevant page only when it truly answers the question.
- Outreach for the exam-size guide to job-prep blogs and college sites.
- Optional embeddable "powered by OneStack" widget (QR and shortener) to earn attribution links.

**Later: translations.** Smallpdf-style multilingual pages drive a lot of traffic. Hindi, Spanish, Portuguese, Indonesian and Turkish are the usual first picks. Translate the page data, add `hreflang` alternates, and only ship a language when the copy is properly localized.

## 7. Measuring

| Metric | Where | Target (guide, not a promise) |
|---|---|---|
| Pages indexed | Search Console > Pages | 90%+ of the sitemap within 4 to 6 weeks |
| Impressions and average position per page | Search Console > Performance | Impressions growing monthly; the size and format-pair pages reach page 1 first |
| CTR | Search Console | 3%+ on page-1 results; improve titles where lower |
| Tool completion rate | Analytics events | 30%+ of visitors who add a file get a result |
| Core Web Vitals | PageSpeed / Search Console | Good on mobile |
| Referring domains | Search Console > Links | Steady growth; quality over count |

Review monthly. Rewrite the title and description of any page with many impressions and a low CTR. Expand any page that sits at positions 8 to 20 with more specific answers in its FAQ.

## 8. How to add a landing page

1. Open `frontend/src/lib/seo/pages.ts` and add a `make({...})` entry (or a generator call like `imgPair`, `imgSize`, `pdfSize`).
2. Give it a unique slug, title (50 to 58 characters), H1, lead, two intro paragraphs, three FAQ answers and a couple of tips that are specific to that search. Copy that merely swaps a word is thin content and will not rank.
3. Point it at an existing tool with `tool: { kind: ... }`. A new kind needs a case in `frontend/src/components/seo/SeoTool.tsx`.
4. Add the slug to `related` on 3 to 5 neighbouring pages so it is linked internally.
5. Rebuild. The route, sitemap entry, structured data, social card and `/tools` listing appear automatically.

## 9. Risks and limits

- **New domain:** expect a slow start. Early traffic usually comes from long-tail pages, not head terms.
- **Output quality is the ranking factor you cannot fake.** If conversions look worse than competitors, users bounce and rankings suffer. Install LibreOffice and keep improving the tools.
- **No OCR yet:** scanned PDFs cannot become editable Word or text. This is a very common need, so OCR is a strong next feature.
- **Abuse and cost:** public file tools attract bots. Keep the throttles, upload limits and file expiry on, and put the site behind a CDN with bot protection (Cloudflare).
- **Policy:** do not promise "no data stored" or "#1" in copy. The site states what actually happens to files.
