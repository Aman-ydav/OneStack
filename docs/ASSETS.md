# Images and logo

**Logo: done.** It was traced from your image into `frontend/public/logo-mark.svg`, with favicon (`src/app/favicon.ico`, `src/app/icon.svg`), `src/app/apple-icon.png`, `public/icon-192.png`, `public/icon-512.png` and a web manifest. The logo prompts below are no longer needed.

Everything below goes in `frontend/public/`. **The site works without any of them**: every image slot falls back to a soft gradient (and the logo to a built-in mark) until the file exists. Add a file with the exact name and refresh.

| File (in `frontend/public/`) | Used in | Size | Format |
|---|---|---|---|
| `img/bento/photo-1.jpg` | Compress tile (thumbnail), Dashboard tile (row 1) | 1200 x 800 | JPG, under 300 KB |
| `img/bento/photo-2.jpg` | Convert tile (PNG and WEBP chips), Dashboard tile (row 2) | 1200 x 800 | JPG, under 300 KB |
| `img/bento/photo-3.jpg` | Compress tile (second file on the belt), Dashboard tile (row 3) | 1200 x 800 | JPG, under 300 KB |
| `img/bento/pdf-page-1.png` | PDF tile, page 1 (merge / split / reorder) | 600 x 780 | PNG |
| `img/bento/pdf-page-2.png` | PDF tile, page 2 | 600 x 780 | PNG |
| `img/bento/pdf-page-3.png` | PDF tile, page 3 | 600 x 780 | PNG |
| `logo-mark.svg` | Navbar, footer, browser tab icon | square, `viewBox="0 0 64 64"`, transparent background | SVG |
| `logo.svg` (optional) | Wordmark lockup for later use | any ratio | SVG |
| `og.png` | Link previews (social cards) | 1200 x 630 | PNG |

The photos are shown very small (20 to 34 px) inside the tiles, so pick images with **big, simple color shapes** rather than detail. They also need to look good when "compressed", so avoid pure flat gradients.

## Prompts: photos (Midjourney / DALL-E / Gemini / Firefly)

Add `no text, no watermark, no people` to each. Ask for 3:2 landscape.

1. **photo-1.jpg**: `A tropical beach at golden hour seen from above, turquoise water meeting warm sand, a single red umbrella, bold color blocks, clean composition, high saturation, 3:2`
2. **photo-2.jpg**: `Colorful ceramic mugs and bowls arranged on a pastel pink table, top-down flat lay, soft studio light, strong shapes, indigo and orange accents, 3:2`
3. **photo-3.jpg**: `A misty mountain lake at dawn, layered purple and teal ridges, calm water reflection, minimal, cinematic, 3:2`

## Prompts: PDF pages

Image generators garble text, so either (a) generate with the prompt and then blur or cover the text, or (b) build the three pages in Figma or Canva as plain documents (title, a few paragraph blocks, a chart or table) and export 600 x 780 PNG. Pages must be **flat and front-on**: no perspective, no shadow, no desk, white or off-white paper.

1. **pdf-page-1.png**: `A flat front-on scan of a clean business report cover page, white paper, large bold title area in indigo, a simple bar chart below, lots of white space, no perspective, no shadow, no readable fine print, portrait 600x780`
2. **pdf-page-2.png**: `A flat front-on scan of a document page full of neat paragraph text blocks with one small table, white paper, grey text, one indigo heading, no perspective, no shadow, portrait 600x780`
3. **pdf-page-3.png**: `A flat front-on scan of a minimal invoice page, white paper, a logo block top left, a table of line items, a total at the bottom right in indigo, no perspective, no shadow, portrait 600x780`

## Prompts: logo

Brand: **OneStack**. Palette: indigo `#6366f1` to cyan `#22d3ee` on dark `#07070a`. Feel: precise, modern, calm.

1. **Logo mark** (`logo-mark.svg`):
   `Minimal geometric logomark for an app called OneStack: three rounded layers stacked like a deck of cards, the top layer tilted slightly, forming a clean abstract shape, flat vector, indigo to cyan gradient, no text, no outline, centered on a transparent background, scalable at 16px, app-icon style, SVG`
   If your generator only gives PNG: ask for `vector, flat, 4 colors max`, then run it through https://vectorizer.ai to get the SVG, and make sure the artboard is square.
2. **Wordmark lockup** (`logo.svg`, optional):
   `The word "OneStack" in a modern geometric sans-serif (like Geist or Inter, semi-bold, tight tracking), the logomark to the left, white text, transparent background, flat vector`
3. **Social card** (`og.png`, 1200 x 630):
   `Dark near-black background #07070a with a soft indigo glow top right, the OneStack logo mark large on the left, the headline "Every link, file and QR in one place." in white sans-serif, subtle grid lines, clean and minimal, 1200x630`
4. **Favicon only** (optional extra): the same mark on a rounded-square indigo background, 512 x 512 PNG. Save as `frontend/src/app/icon.png` and Next.js uses it automatically.

## Where the code reads them

- Bento tiles: `frontend/src/components/landing/Bento.tsx` (`IMG = "/img/bento"`).
- Logo: `frontend/src/components/Logo.tsx` (nav and footer).
- Metadata (favicon, social card): `frontend/src/app/layout.tsx`.
