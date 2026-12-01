/**
 * Search-intent landing pages. Each entry becomes its own URL (/word-to-pdf, /compress-image-to-20kb, ...)
 * with the working tool embedded above the fold, unique copy, FAQs and structured data.
 * Add a page by adding an entry (or a generator call) here. Everything else (routes, sitemap, footer links,
 * JSON-LD, social cards) follows from this file. See docs/SEO.md.
 */

export type Group = "pdf" | "image" | "document" | "link";

export type ToolSpec =
  | { kind: "image-convert"; to: string; from?: string }
  | { kind: "image-compress"; targetKb?: number; format?: string }
  | { kind: "image-resize" }
  | { kind: "pdf-merge" }
  | { kind: "pdf-split" }
  | { kind: "pdf-rotate" }
  | { kind: "pdf-organize" }
  | { kind: "pdf-compress"; level?: string; targetKb?: number }
  | { kind: "pdf-to-images"; format: string }
  | { kind: "pdf-extract-text" }
  | { kind: "images-to-pdf" }
  | { kind: "doc-convert"; source: string; target: string }
  | { kind: "shorten" }
  | { kind: "qr"; qrKind?: "url" | "text" | "email" | "phone" | "sms" | "wifi" | "vcard" | "file" };

export type SeoPage = {
  slug: string;
  group: Group;
  /** short anchor text for links and cards */
  name: string;
  tool: ToolSpec;
  /** <title> without the brand suffix, aim for 50-58 characters */
  title: string;
  h1: string;
  /** one sentence under the H1, also the base of the meta description */
  lead: string;
  description: string;
  /** 2 short paragraphs, unique per page */
  intro: string[];
  steps: { title: string; text: string }[];
  benefits: { title: string; text: string }[];
  tips: string[];
  faq: { q: string; a: string }[];
  related: string[];
  keywords: string[];
};

export const GROUP_LABEL: Record<Group, string> = {
  pdf: "PDF tools",
  image: "Image tools",
  document: "Document converters",
  link: "Links and QR codes",
};

// ---------------------------------------------------------------- shared copy
const FAQ_FREE = {
  q: "Is it really free, and do I need an account?",
  a: "Yes. Every tool on OneStack is free and works without an account. Sign in only if you want a dashboard, saved files and longer file history.",
};
const FAQ_SAFE = {
  q: "What happens to my files?",
  a: "Files are sent over an encrypted connection, processed, and deleted automatically. Guest files are removed after about an hour. If you are signed in you can delete a file at any time, and files expire after 30 days.",
};
const LIMITS = "Each file can be up to 25 MB.";

const STEPS3 = (add: string, set: string, get: string) => [
  { title: add.split("|")[0], text: add.split("|")[1] },
  { title: set.split("|")[0], text: set.split("|")[1] },
  { title: get.split("|")[0], text: get.split("|")[1] },
];

const BEN = {
  free: { title: "Free, no sign-up", text: "Open the page, add your file and go. No account, no watermark, no trial." },
  fast: { title: "Fast and in your browser", text: "Drop a file, press one button and download. Nothing to install." },
  clean: { title: "Files removed automatically", text: "Guest files are deleted after about an hour, signed-in files after 30 days or whenever you delete them." },
  batch: { title: "Batch friendly", text: "Add several files at once and get every result, with a ZIP when there is more than one." },
  history: { title: "Keep what you make", text: "Sign in to keep your files, saved links and QR codes in one dashboard." },
};

type Draft = Omit<SeoPage, "description" | "steps" | "benefits" | "faq" | "keywords"> & {
  steps?: SeoPage["steps"];
  benefits?: SeoPage["benefits"];
  faq: SeoPage["faq"];
  keywords?: string[];
  description?: string;
};

function make(d: Draft): SeoPage {
  const description = (d.description ?? `${d.lead} Free, no sign-up, instant download.`).slice(0, 158);
  return {
    ...d,
    description,
    steps:
      d.steps ??
      STEPS3(
        "Add your file|Drop it in the box above or click to browse. " + LIMITS,
        "Choose your options|Pick the settings you need, or keep the defaults.",
        "Download|Your result is ready in seconds. Download it straight away.",
      ),
    benefits: d.benefits ?? [BEN.free, BEN.fast, BEN.clean],
    faq: [...d.faq, FAQ_FREE, FAQ_SAFE],
    keywords: d.keywords ?? [d.h1.toLowerCase(), `${d.name.toLowerCase()} online`, `${d.name.toLowerCase()} free`],
  };
}

// ---------------------------------------------------------------- image format pairs
const FMT: Record<string, { label: string; pitch: string; alpha: boolean }> = {
  png: { label: "PNG", pitch: "lossless quality and transparency, ideal for logos, screenshots and graphics", alpha: true },
  jpg: { label: "JPG", pitch: "small files that work everywhere, ideal for photos and web uploads", alpha: false },
  webp: { label: "WEBP", pitch: "modern, compact files that load fast on websites", alpha: true },
  tiff: { label: "TIFF", pitch: "high quality scans and print work, but very large files", alpha: true },
};
const MIME: Record<string, string> = { png: "image/png", jpg: "image/jpeg,.jpg,.jpeg", webp: "image/webp", tiff: "image/tiff,.tif,.tiff" };

function imgPair(from: string, to: string, related: string[], extra: { faq: SeoPage["faq"]; tips: string[]; intro: string }): SeoPage {
  const F = FMT[from], T = FMT[to];
  const slug = `${from}-to-${to}`;
  const alphaNote = F.alpha && !T.alpha
    ? `${F.label} images can have transparent areas. ${T.label} cannot, so transparent pixels are filled with white.`
    : T.alpha
      ? `Transparency is kept when the ${F.label} has it.`
      : "";
  return make({
    slug, group: "image", name: `${F.label} to ${T.label}`,
    tool: { kind: "image-convert", to, from },
    title: `${F.label} to ${T.label} Converter: Free Online`,
    h1: `Convert ${F.label} to ${T.label}`,
    lead: `Turn ${F.label} images into ${T.label} online in a click.`,
    intro: [
      extra.intro,
      `${T.label} gives you ${T.pitch}. ${alphaNote} Add one image or a whole batch and download them all at once.`,
    ],
    steps: STEPS3(
      `Add your ${F.label} files|Drop them above. You can add many at once. ${LIMITS}`,
      `Pick ${T.label}|${T.label} is already selected. Change it if you need another format.`,
      `Download ${T.label}|Get each file, or everything in one ZIP.`,
    ),
    benefits: [BEN.free, BEN.batch, { title: "Quality you control", text: `Output is saved at high quality. ${alphaNote}`.trim() }],
    tips: extra.tips,
    faq: extra.faq,
    related,
    keywords: [`${from} to ${to}`, `convert ${from} to ${to}`, `${from} to ${to} converter`, `${from} to ${to} online`],
  });
}

// ---------------------------------------------------------------- target-size compression
function imgSize(kb: number, related: string[], who: string): SeoPage {
  return make({
    slug: `compress-image-to-${kb}kb`, group: "image", name: `Image to ${kb} KB`,
    tool: { kind: "image-compress", targetKb: kb },
    title: `Compress Image to ${kb} KB Online (JPG, PNG, WEBP)`,
    h1: `Compress an image to ${kb} KB`,
    lead: `Reduce a photo or scan to ${kb} KB or less in seconds.`,
    intro: [
      `Many forms and portals reject images above ${kb} KB. ${who} Set to ${kb} KB, this tool searches for the highest quality that still fits, and shrinks the dimensions only if it has to.`,
      "Upload a JPG, PNG or WEBP, check the size shown next to the result, and download it. If a form also asks for exact pixel dimensions, resize the image first with the image resizer.",
    ],
    steps: STEPS3(
      "Add your image|Drop a JPG, PNG or WEBP. " + LIMITS,
      `Target ${kb} KB|The target size is already set. You can change it to any value in KB or MB.`,
      "Check and download|The result shows the before and after size. Download it when you are happy.",
    ),
    benefits: [
      { title: "Hits your size", text: `We search quality levels and shrink dimensions only when needed to land under ${kb} KB.` },
      BEN.free, BEN.clean,
    ],
    tips: [
      "Crop away empty space before compressing. Smaller dimensions reach a small file size with less quality loss.",
      "Photos compress far better than screenshots or text-heavy images. For very small targets, JPG output is usually the best choice.",
    ],
    faq: [
      { q: `Will it always get under ${kb} KB?`, a: `Almost always. The tool lowers quality first and then reduces dimensions. A huge, very detailed image with a tiny target may end up noticeably softer, and the result page tells you whether the target was met.` },
      { q: "Does it also change the pixel dimensions?", a: "Only if quality reduction alone cannot reach the target. If the form needs a fixed width and height, use the image resizer afterwards." },
      { q: "Which formats can I upload?", a: "JPG, PNG, WEBP, BMP, TIFF and GIF. The output keeps the same format, or you can switch to JPG or WEBP in the options for a smaller file." },
    ],
    related,
    keywords: [`compress image to ${kb}kb`, `reduce image size to ${kb}kb`, `image to ${kb}kb`, `resize image to ${kb}kb`, `photo ${kb}kb`],
  });
}

function pdfSize(kb: number, label: string, related: string[], blurb: string): SeoPage {
  const slug = `compress-pdf-to-${label.toLowerCase().replace(" ", "")}`;
  return make({
    slug, group: "pdf", name: `PDF to ${label}`,
    tool: { kind: "pdf-compress", level: "high", targetKb: kb },
    title: `Compress PDF to ${label} Online Free`,
    h1: `Compress a PDF to ${label}`,
    lead: `Shrink a PDF to ${label} or less for email and upload forms.`,
    intro: [
      `${blurb} This tool compresses embedded images, rewrites the file for the smallest size and steps up the compression until it reaches ${label}.`,
      "PDFs made mostly of text are already small. The biggest savings come from scans and documents with large photos.",
    ],
    steps: STEPS3(
      "Add your PDF|Drop it above. " + LIMITS,
      `Target ${label}|The target is preset. Change it if your form needs another size.`,
      "Download the smaller PDF|Compare the before and after size, then download.",
    ),
    benefits: [{ title: `Aims for ${label}`, text: "Compression steps up from gentle to strong until the target is reached." }, BEN.free, BEN.clean],
    tips: [
      "If a scan is still too big, re-scan at 150 DPI in grayscale. It is usually enough for forms and far smaller.",
      "Remove pages you do not need first with the split or reorder tool, then compress.",
    ],
    faq: [
      { q: `Can every PDF be compressed to ${label}?`, a: `Not always. A 200-page scan cannot shrink as far as a 5-page document. We get as close as we can and show the final size, so you can decide whether to split the file or lower the quality further.` },
      { q: "Will the text stay sharp?", a: "Yes. Text and vector graphics are not blurred. Only embedded photos are downsampled." },
      { q: "Can I compress a password-protected PDF?", a: "Not yet. Remove the password in your PDF reader first, then upload the file." },
    ],
    related,
    keywords: [`compress pdf to ${label.toLowerCase()}`, `reduce pdf size to ${label.toLowerCase()}`, `pdf ${label.toLowerCase()} online`],
  });
}

// ---------------------------------------------------------------- the pages
const PAGES: SeoPage[] = [
  // ================= PDF
  make({
    slug: "merge-pdf", group: "pdf", name: "Merge PDF", tool: { kind: "pdf-merge" },
    title: "Merge PDF Files Online Free: Combine PDFs",
    h1: "Merge PDF files into one",
    lead: "Combine several PDFs into a single document, in the order you choose.",
    intro: [
      "Need one file instead of five? Add your PDFs, put them in the right order and merge them into a single document. It works for reports, scanned pages, invoices, application packs and anything else that belongs together.",
      "You can merge up to 30 PDFs at once. Reorder the list before you merge, and the pages follow that order exactly.",
    ],
    steps: STEPS3(
      "Add your PDFs|Drop two or more PDF files above. " + LIMITS,
      "Put them in order|Use the arrows next to each file to reorder the list.",
      "Merge and download|Press Merge PDFs and download your combined file.",
    ),
    tips: ["Name your files 01, 02, 03 before uploading and they will already be in order.", "Compress the merged file afterwards if it is too big to email."],
    faq: [
      { q: "How many PDFs can I merge at once?", a: "Up to 30 files in one go, each up to 25 MB." },
      { q: "Does merging reduce quality?", a: "No. Pages are copied into the new file as they are, so text, images and links stay intact." },
      { q: "Can I merge only some pages of a PDF?", a: "Yes. Split the PDF into the pages you want first, then merge the parts." },
    ],
    related: ["split-pdf", "compress-pdf", "reorder-pdf-pages", "jpg-to-pdf", "rotate-pdf"],
  }),
  make({
    slug: "split-pdf", group: "pdf", name: "Split PDF", tool: { kind: "pdf-split" },
    title: "Split PDF Online Free: Extract Pages and Ranges",
    h1: "Split a PDF into separate files",
    lead: "Pull out the pages you need, split by range, or save every page on its own.",
    intro: [
      "Split one big PDF into smaller files: by page ranges like 1-3,5, every N pages, or one file per page. It is the quickest way to send just the relevant pages or to break a long document into chapters.",
      "When the split makes more than one file, you can download them individually or all together as a ZIP.",
    ],
    steps: STEPS3(
      "Add your PDF|Drop a single PDF above. " + LIMITS,
      "Choose how to split|Ranges (1-3,5), every N pages, or each page separately.",
      "Download the parts|Grab single files or the full ZIP.",
    ),
    tips: ["Each range you type becomes its own file, so 1-3,4-6 makes two PDFs.", "To keep only some pages in one file, use the reorder tool and list just those pages."],
    faq: [
      { q: "How do I write page ranges?", a: "Use commas and dashes: 1-3,5,7-9 creates three files, one per range." },
      { q: "Can I extract a single page?", a: "Yes. Enter just that page number, for example 4, in ranges mode." },
      { q: "Is there a page limit?", a: "No page limit, but a split that would create more than 200 files is refused to keep things fast." },
    ],
    related: ["merge-pdf", "reorder-pdf-pages", "compress-pdf", "pdf-to-jpg", "rotate-pdf"],
  }),
  make({
    slug: "compress-pdf", group: "pdf", name: "Compress PDF", tool: { kind: "pdf-compress" },
    title: "Compress PDF Online Free: Reduce PDF File Size",
    h1: "Compress PDF files",
    lead: "Make a PDF smaller for email and uploads without wrecking how it looks.",
    intro: [
      "Large PDFs bounce back from email and fail on upload forms. This tool recompresses embedded images and rewrites the file structure to cut the size, usually by a lot for scans and photo-heavy documents.",
      "Pick a level (low keeps the most quality, high makes the smallest file) or set a target size in KB and let it step up the compression until it fits.",
    ],
    steps: STEPS3(
      "Add your PDF|Drop it above. " + LIMITS,
      "Pick a level or a size|Low, medium or high, or type a target in KB.",
      "Compare and download|See the before and after size, then download.",
    ),
    tips: ["Scanned documents shrink the most. Text-only PDFs are already small.", "Not small enough? Choose High, or set a target size."],
    faq: [
      { q: "How much smaller will my PDF get?", a: "It depends on the content. Scans and photo-heavy PDFs often shrink by more than half. Text-only files change little because they are already compact." },
      { q: "Will the text become blurry?", a: "No. Text and vector graphics are untouched. Only embedded photos are downsampled." },
      { q: "Can I choose an exact size?", a: "Yes. Enter a target in KB and compression steps up until it fits, or as close as it can get." },
    ],
    related: ["compress-pdf-to-100kb", "compress-pdf-to-1mb", "merge-pdf", "split-pdf", "compress-image"],
  }),
  make({
    slug: "rotate-pdf", group: "pdf", name: "Rotate PDF", tool: { kind: "pdf-rotate" },
    title: "Rotate PDF Pages Online Free",
    h1: "Rotate PDF pages",
    lead: "Fix sideways or upside-down pages and save the PDF.",
    intro: [
      "Scanned a stack of pages and a few came out sideways? Rotate all pages, or only the ones you pick, by 90, 180 or 270 degrees and download a corrected PDF.",
      "Leave the page box empty to rotate everything, or type pages like 1,3-4 to rotate only those.",
    ],
    tips: ["Rotating is permanent in the new file. Your original is never changed.", "After fixing orientation, merge or compress the file in one more step."],
    faq: [
      { q: "Can I rotate just one page?", a: "Yes. Type the page number in the Pages box, for example 2." },
      { q: "Which angles are supported?", a: "90 degrees right, 180 degrees and 90 degrees left." },
      { q: "Will it change the page content?", a: "No. Only the page orientation changes." },
    ],
    related: ["merge-pdf", "split-pdf", "reorder-pdf-pages", "compress-pdf", "pdf-to-jpg"],
  }),
  make({
    slug: "reorder-pdf-pages", group: "pdf", name: "Reorder PDF pages", tool: { kind: "pdf-organize" },
    title: "Reorder, Delete and Rearrange PDF Pages Online",
    h1: "Reorder and delete PDF pages",
    lead: "Rearrange pages into a new order, or drop the ones you do not need.",
    intro: [
      "Type the page numbers in the order you want them and the new PDF follows it. Pages you leave out are removed, so this one tool handles reordering and deleting at once.",
      "Use 3,1,2 to move the last page to the front, or 1,2,4-6 to delete page 3.",
    ],
    tips: ["You can repeat a page number to duplicate that page.", "Preview your PDF first so you know the page numbers."],
    faq: [
      { q: "How do I delete a page?", a: "Leave it out of the list. Entering 1,2,4 on a four page PDF removes page 3." },
      { q: "Can I move one page to the front?", a: "Yes. For a five page file, type 5,1,2,3,4." },
      { q: "Does it work on scanned PDFs?", a: "Yes. Pages are moved as they are, text or scan." },
    ],
    related: ["split-pdf", "merge-pdf", "rotate-pdf", "compress-pdf", "pdf-to-jpg"],
  }),
  make({
    slug: "pdf-to-jpg", group: "pdf", name: "PDF to JPG", tool: { kind: "pdf-to-images", format: "jpg" },
    title: "PDF to JPG Converter: Free Online, High Quality",
    h1: "Convert PDF to JPG",
    lead: "Turn every page of a PDF into a JPG image.",
    intro: [
      "Each page becomes its own JPG, rendered at the resolution you choose (72 to 300 DPI). Use 150 DPI for screen and sharing, 300 DPI for print.",
      "Convert the whole document or only certain pages, then download the images one by one or as a ZIP.",
    ],
    steps: STEPS3(
      "Add your PDF|Drop it above. " + LIMITS,
      "Choose resolution and pages|JPG is preselected. Set DPI and, if you like, a page range such as 1-3.",
      "Download your images|Each page is a separate JPG, plus a ZIP of all of them.",
    ),
    tips: ["Higher DPI means sharper images and bigger files. 150 is a good default.", "Need transparency or crisp text? Pick PNG instead."],
    faq: [
      { q: "How many pages can I convert?", a: "Up to 100 pages in one go. Use the page range to convert more in batches." },
      { q: "What resolution should I pick?", a: "150 DPI for screens and messaging, 300 DPI for printing." },
      { q: "Can I convert only one page?", a: "Yes. Enter the page number, for example 5, in the Pages box." },
    ],
    related: ["pdf-to-png", "jpg-to-pdf", "split-pdf", "compress-image", "pdf-to-text"],
  }),
  make({
    slug: "pdf-to-png", group: "pdf", name: "PDF to PNG", tool: { kind: "pdf-to-images", format: "png" },
    title: "PDF to PNG Converter: Free Online",
    h1: "Convert PDF to PNG",
    lead: "Render PDF pages as sharp, lossless PNG images.",
    intro: [
      "PNG keeps text and line art crisp, which makes it the best choice for slides, diagrams and screenshots taken from a PDF. Every page becomes a PNG at the DPI you choose.",
      "Pick a page range or convert the entire document and download a ZIP.",
    ],
    tips: ["PNGs are larger than JPGs. For photo-heavy pages choose JPG to save space.", "Use 300 DPI if you plan to print or crop the image."],
    faq: [
      { q: "Is PNG better than JPG for PDFs?", a: "For text, charts and diagrams, yes: PNG stays sharp. For photographs, JPG is smaller." },
      { q: "Can I get a higher resolution?", a: "Yes, up to 300 DPI." },
      { q: "Can I convert a single page?", a: "Yes, set the Pages option to the page you want." },
    ],
    related: ["pdf-to-jpg", "png-to-pdf", "split-pdf", "png-to-jpg", "compress-image"],
  }),
  make({
    slug: "jpg-to-pdf", group: "pdf", name: "JPG to PDF", tool: { kind: "images-to-pdf" },
    title: "JPG to PDF Converter: Combine Images into a PDF",
    h1: "Convert JPG to PDF",
    lead: "Turn one or many JPG images into a single PDF.",
    intro: [
      "Add your JPGs, put them in order and each image becomes a page. JPGs are embedded without recompression, so there is no quality loss and the file stays compact.",
      "Choose Fit to image, A4 or Letter for the page size.",
    ],
    steps: STEPS3(
      "Add your images|Drop one or more JPGs (PNG and WEBP work too). Up to 50 images.",
      "Order and page size|Reorder the list and pick Fit, A4 or Letter.",
      "Create the PDF|Press Create PDF and download.",
    ),
    tips: ["Photographed documents? Take the photos in good light and straight on for the cleanest pages.", "Too big to email? Run the PDF through the PDF compressor."],
    faq: [
      { q: "Is the quality reduced?", a: "No. JPG images are placed in the PDF as they are." },
      { q: "Can I add more than one image?", a: "Yes, up to 50, and each becomes a page in the order listed." },
      { q: "Which page sizes can I use?", a: "Fit to image (default), A4 or US Letter." },
    ],
    related: ["png-to-pdf", "image-to-pdf", "merge-pdf", "compress-pdf", "pdf-to-jpg"],
  }),
  make({
    slug: "png-to-pdf", group: "pdf", name: "PNG to PDF", tool: { kind: "images-to-pdf" },
    title: "PNG to PDF Converter: Free Online",
    h1: "Convert PNG to PDF",
    lead: "Put PNG screenshots and graphics into a PDF.",
    intro: [
      "Combine screenshots, scans and graphics saved as PNG into one tidy PDF. Each PNG becomes a page, in the order you set.",
      "Transparent areas are placed on a white page background, so the PDF prints cleanly.",
    ],
    tips: ["Fit to image keeps every page at the picture's own size. Choose A4 for printing.", "Hundreds of KB per screenshot? Compress the PDF afterwards."],
    faq: [
      { q: "What happens to transparent PNGs?", a: "Transparent areas become white in the PDF." },
      { q: "Can I mix PNG and JPG?", a: "Yes. Add any mix of images and they are combined in order." },
      { q: "Is there a limit on images?", a: "Up to 50 images per PDF." },
    ],
    related: ["jpg-to-pdf", "image-to-pdf", "pdf-to-png", "merge-pdf", "compress-pdf"],
  }),
  make({
    slug: "image-to-pdf", group: "pdf", name: "Image to PDF", tool: { kind: "images-to-pdf" },
    title: "Image to PDF: Convert Photos and Scans to PDF",
    h1: "Convert images to PDF",
    lead: "Combine photos, scans and screenshots into one PDF.",
    intro: [
      "Works with JPG, PNG, WEBP, BMP, TIFF and GIF. Add the images, set the order and get a single PDF with one image per page.",
      "Good for assignments, ID proofs, receipts and any pile of photos that need to go out as one document.",
    ],
    tips: ["Rotate sideways photos in an image editor first, or fix the finished PDF with the rotate tool.", "Use A4 when the PDF will be printed."],
    faq: [
      { q: "Which image types are supported?", a: "JPG, PNG, WEBP, BMP, TIFF and GIF." },
      { q: "Can I control the order?", a: "Yes. Reorder the file list before you create the PDF." },
      { q: "Will the PDF be large?", a: "It depends on your photos. Run the result through the PDF compressor to shrink it." },
    ],
    related: ["jpg-to-pdf", "png-to-pdf", "merge-pdf", "compress-pdf", "compress-image"],
  }),
  make({
    slug: "pdf-to-text", group: "pdf", name: "PDF to text", tool: { kind: "pdf-extract-text" },
    title: "PDF to Text: Extract Text from a PDF Free",
    h1: "Extract text from a PDF",
    lead: "Copy all the text out of a PDF into a plain .txt file.",
    intro: [
      "Get the text of a PDF as a plain file you can search, edit or paste anywhere. Pages are marked so you can tell where each one starts.",
      "This reads the text that is already in the PDF. Scanned pages that are only pictures have no text to extract, and there is no OCR yet.",
    ],
    tips: ["Not getting text? The PDF is probably a scan. Use an OCR tool first.", "Need an editable file with formatting? Try PDF to Word."],
    faq: [
      { q: "Why is my text file empty?", a: "The PDF is likely a scan, meaning each page is a picture. Text extraction needs a PDF with real text." },
      { q: "Is the layout kept?", a: "You get the reading text, page by page. Columns and tables are flattened to plain text." },
      { q: "Can I extract from certain pages only?", a: "The whole document is extracted. Split the PDF first if you only need some pages." },
    ],
    related: ["pdf-to-word", "pdf-to-jpg", "split-pdf", "word-to-pdf", "compress-pdf"],
  }),
  pdfSize(100, "100 KB", ["compress-pdf-to-200kb", "compress-pdf-to-500kb", "compress-pdf", "split-pdf", "compress-image-to-100kb"], "Application forms, exam portals and government sites often cap PDF uploads at 100 KB."),
  pdfSize(200, "200 KB", ["compress-pdf-to-100kb", "compress-pdf-to-500kb", "compress-pdf", "split-pdf", "compress-image-to-200kb"], "Many job portals and online forms accept PDFs only up to 200 KB."),
  pdfSize(500, "500 KB", ["compress-pdf-to-200kb", "compress-pdf-to-1mb", "compress-pdf", "merge-pdf", "split-pdf"], "Email attachments and upload forms commonly stop at 500 KB."),
  pdfSize(1024, "1 MB", ["compress-pdf-to-500kb", "compress-pdf", "merge-pdf", "split-pdf", "compress-image"], "A 1 MB limit is common for email systems, ticketing tools and application portals."),

  // ================= Documents
  make({
    slug: "word-to-pdf", group: "document", name: "Word to PDF", tool: { kind: "doc-convert", source: "docx", target: "pdf" },
    title: "Word to PDF Converter: DOCX to PDF Free Online",
    h1: "Convert Word to PDF",
    lead: "Turn a Word document (.docx) into a PDF in seconds.",
    intro: [
      "Upload a .docx file and get a PDF back that opens the same on any device. Headings, paragraphs, bold and italic text and tables are carried over.",
      "Very complex documents with floating shapes or unusual fonts can look slightly different, so check the PDF before you send it. Older .doc files should be saved as .docx first.",
    ],
    steps: STEPS3(
      "Add your .docx|Drop your Word document above. " + LIMITS,
      "Convert|PDF is preselected. Press Convert to PDF.",
      "Download the PDF|Your PDF is ready to share or print.",
    ),
    tips: ["Embed or avoid rare fonts so the PDF looks the same everywhere.", "Merge several converted documents with the merge tool."],
    faq: [
      { q: "Does it support .doc files?", a: "Only .docx (Word 2007 and newer). In Word choose Save As .docx and upload that." },
      { q: "Will my formatting stay the same?", a: "Text, headings, lists and tables are kept. Complex layouts with floating objects may shift, so review the result." },
      { q: "Is there a watermark?", a: "No. The PDF is clean and ready to use." },
    ],
    related: ["excel-to-pdf", "powerpoint-to-pdf", "pdf-to-word", "merge-pdf", "compress-pdf"],
  }),
  make({
    slug: "excel-to-pdf", group: "document", name: "Excel to PDF", tool: { kind: "doc-convert", source: "xlsx", target: "pdf" },
    title: "Excel to PDF Converter: XLSX to PDF Free Online",
    h1: "Convert Excel to PDF",
    lead: "Turn an Excel workbook (.xlsx) into a printable PDF.",
    intro: [
      "Every sheet in your workbook is laid out as a table in the PDF, with its name as a heading. Wide sheets switch to landscape so columns are not cut off.",
      "Values are shown as calculated. Charts and cell styling may not carry over exactly, so check the PDF for anything important.",
    ],
    tips: ["Hide sheets you do not want first, or delete them before uploading.", "Need data instead of a document? Convert Excel to CSV."],
    faq: [
      { q: "Are formulas shown?", a: "The PDF shows the calculated values, not the formulas." },
      { q: "Are all sheets included?", a: "Yes, one after the other." },
      { q: "Can I convert .xls files?", a: "Save older .xls files as .xlsx in Excel first." },
    ],
    related: ["excel-to-csv", "word-to-pdf", "powerpoint-to-pdf", "csv-to-excel", "compress-pdf"],
  }),
  make({
    slug: "powerpoint-to-pdf", group: "document", name: "PowerPoint to PDF", tool: { kind: "doc-convert", source: "pptx", target: "pdf" },
    title: "PowerPoint to PDF Converter: PPTX to PDF Free",
    h1: "Convert PowerPoint to PDF",
    lead: "Turn a presentation (.pptx) into a PDF, one slide per page.",
    intro: [
      "Each slide becomes a page in a widescreen PDF, with titles, text, tables and pictures. A PDF is the easiest way to share a deck that anyone can open without PowerPoint.",
      "Animations are not part of a PDF, and slide designs with heavy custom graphics can look simpler, so skim the result before sending.",
    ],
    tips: ["Export notes by converting to text, which includes speaker notes.", "Compress the PDF if images make it large."],
    faq: [
      { q: "Do animations carry over?", a: "No. A PDF is static, so each slide is shown as its final frame." },
      { q: "Are speaker notes included?", a: "Not in the PDF. Convert to TXT if you need the notes." },
      { q: "Can I convert .ppt files?", a: "Save old .ppt files as .pptx first." },
    ],
    related: ["word-to-pdf", "excel-to-pdf", "compress-pdf", "merge-pdf", "pdf-to-jpg"],
  }),
  make({
    slug: "text-to-pdf", group: "document", name: "Text to PDF", tool: { kind: "doc-convert", source: "txt", target: "pdf" },
    title: "Text to PDF: Convert TXT Files to PDF Online",
    h1: "Convert a text file to PDF",
    lead: "Turn a plain .txt file into a clean PDF.",
    intro: [
      "Great for logs, notes, code snippets and anything saved as plain text. Lines and blank lines are kept, and long text flows over as many pages as it needs.",
      "Set in a monospaced font so alignment is preserved.",
    ],
    tips: ["Save your file as UTF-8 for accents and symbols.", "For richer formatting, write in Word and use Word to PDF."],
    faq: [
      { q: "Which text encodings work?", a: "UTF-8 is best. Common Windows encodings are handled as well." },
      { q: "Is there a size limit?", a: "25 MB per file." },
      { q: "Can I convert a PDF back to text?", a: "Yes, use PDF to text." },
    ],
    related: ["word-to-pdf", "pdf-to-text", "csv-to-excel", "merge-pdf", "compress-pdf"],
  }),
  make({
    slug: "pdf-to-word", group: "document", name: "PDF to Word", tool: { kind: "doc-convert", source: "pdf", target: "docx" },
    title: "PDF to Word Converter: Free Online, Editable DOCX",
    h1: "Convert PDF to Word",
    lead: "Turn a PDF into an editable Word (.docx) document.",
    intro: [
      "Your text, headings and images are moved into a Word file you can edit. Headings are detected from font size, and bold and italic text is kept.",
      "This works on PDFs that contain real text. Scanned pages are pictures, so they come through as images rather than editable words, and complex layouts such as multiple columns are simplified.",
    ],
    tips: ["Check headings and spacing after converting. Layout is rebuilt, not copied.", "Scanned PDF? Run OCR first to get selectable text."],
    faq: [
      { q: "Will the layout match the PDF exactly?", a: "It will not. Text and images are rebuilt as a flowing Word document, so complex layouts and columns are simplified." },
      { q: "Does it work on scanned PDFs?", a: "Scans come through as pictures. There is no OCR yet, so the words are not editable." },
      { q: "Is the formatting kept?", a: "Headings, bold and italic text and images are kept where they can be detected." },
    ],
    related: ["pdf-to-text", "word-to-pdf", "pdf-to-jpg", "split-pdf", "compress-pdf"],
  }),
  make({
    slug: "word-to-text", group: "document", name: "Word to text", tool: { kind: "doc-convert", source: "docx", target: "txt" },
    title: "Word to Text: Convert DOCX to TXT Online Free",
    h1: "Convert Word to plain text",
    lead: "Pull the text out of a .docx into a simple .txt file.",
    intro: [
      "Strip a Word document down to its text. Paragraphs are kept in order and table rows are written as tab-separated lines.",
      "Handy for pasting into a CMS, editor or script without any hidden formatting.",
    ],
    tips: ["Images and styling are dropped by design.", "Want the file as a PDF instead? Use Word to PDF."],
    faq: [
      { q: "Are tables kept?", a: "Rows are written as lines with tabs between cells." },
      { q: "What happens to images?", a: "They are left out. Only text is exported." },
      { q: "Does it support .doc?", a: "Only .docx. Save older files as .docx first." },
    ],
    related: ["word-to-pdf", "pdf-to-text", "text-to-pdf", "pdf-to-word", "excel-to-csv"],
  }),
  make({
    slug: "csv-to-excel", group: "document", name: "CSV to Excel", tool: { kind: "doc-convert", source: "csv", target: "xlsx" },
    title: "CSV to Excel Converter: CSV to XLSX Online Free",
    h1: "Convert CSV to Excel",
    lead: "Turn a CSV file into a ready-to-open .xlsx workbook.",
    intro: [
      "Opening a CSV in Excel often mangles columns. Convert it to a proper .xlsx workbook with numbers stored as numbers and columns in the right place.",
      "Commas, semicolons, tabs and pipes are detected automatically.",
    ],
    tips: ["Save your CSV as UTF-8 so accents survive.", "Need a printable version? Convert the CSV to PDF."],
    faq: [
      { q: "Which delimiters are supported?", a: "Comma, semicolon, tab and pipe, detected automatically." },
      { q: "Are numbers converted?", a: "Yes. Whole numbers and decimals become real numeric cells." },
      { q: "How many rows can I convert?", a: "Up to 20,000 rows per file." },
    ],
    related: ["excel-to-csv", "excel-to-pdf", "text-to-pdf", "word-to-pdf", "merge-pdf"],
  }),
  make({
    slug: "excel-to-csv", group: "document", name: "Excel to CSV", tool: { kind: "doc-convert", source: "xlsx", target: "csv" },
    title: "Excel to CSV Converter: XLSX to CSV Online Free",
    h1: "Convert Excel to CSV",
    lead: "Export an Excel sheet as a CSV file.",
    intro: [
      "Get the first sheet of your workbook as a CSV that databases, scripts and import tools can read. Calculated values are exported, not formulas.",
      "The file is written in UTF-8 with a header-friendly byte order mark so Excel reopens it correctly.",
    ],
    tips: ["Only the first sheet is exported. Move the sheet you need to the front.", "Need a printable copy instead? Use Excel to PDF."],
    faq: [
      { q: "Does it export all sheets?", a: "The first sheet only." },
      { q: "Are formulas kept?", a: "No. The calculated values are exported." },
      { q: "Is the output UTF-8?", a: "Yes." },
    ],
    related: ["csv-to-excel", "excel-to-pdf", "word-to-pdf", "text-to-pdf", "pdf-to-text"],
  }),

  // ================= Images: conversion pairs
  imgPair("png", "jpg", ["jpg-to-png", "compress-image", "resize-image", "png-to-webp", "jpg-to-pdf"], {
    intro: "Need smaller files or a format every site accepts? Converting PNG to JPG typically cuts file size a lot, especially for photos and screenshots.",
    tips: ["Choose JPG for photos and PNG for graphics with text.", "Need an exact file size? Use the image compressor afterwards."],
    faq: [
      { q: "What happens to transparency?", a: "JPG has no transparency, so transparent areas become white." },
      { q: "Will the image get blurry?", a: "Output is saved at high JPG quality, so the difference is rarely visible for photos." },
      { q: "Can I convert many PNGs at once?", a: "Yes, up to 30 at a time, with a ZIP download." },
    ],
  }),
  imgPair("jpg", "png", ["png-to-jpg", "webp-to-png", "resize-image", "compress-image", "png-to-pdf"], {
    intro: "Convert JPG to PNG when you need a lossless copy to edit, or an image format that supports transparency in your design tool.",
    tips: ["Converting to PNG does not add detail that a JPG already lost.", "PNG files are larger. Compress them if size matters."],
    faq: [
      { q: "Does converting improve quality?", a: "No. It preserves what is in the JPG without further loss, but it cannot restore detail that is already gone." },
      { q: "Why is the PNG bigger?", a: "PNG stores pixels losslessly, which takes more space than JPG for photos." },
      { q: "Will it have a transparent background?", a: "No. JPGs have no transparency to keep." },
    ],
  }),
  imgPair("webp", "png", ["webp-to-jpg", "png-to-webp", "png-to-jpg", "compress-image", "resize-image"], {
    intro: "Saved a WEBP that your editor or a website will not accept? Convert it to PNG for broad compatibility, with transparency intact.",
    tips: ["Great for logos and graphics downloaded as WEBP.", "Photos are smaller as JPG. See WEBP to JPG."],
    faq: [
      { q: "Is transparency preserved?", a: "Yes, a transparent WEBP stays transparent as a PNG." },
      { q: "Why do websites use WEBP?", a: "WEBP files are smaller than JPG and PNG at similar quality, so pages load faster." },
      { q: "Can I convert animated WEBP?", a: "The first frame is converted." },
    ],
  }),
  imgPair("webp", "jpg", ["webp-to-png", "png-to-jpg", "compress-image", "resize-image", "jpg-to-webp"], {
    intro: "Convert WEBP to JPG for email, documents and older software that does not read WEBP.",
    tips: ["JPG is the safest format for sharing photos.", "Need a size cap for a form? Compress the JPG to a target size."],
    faq: [
      { q: "Will transparent areas stay transparent?", a: "No. JPG cannot be transparent, so they become white." },
      { q: "Is quality lost?", a: "Slightly, because JPG is lossy, but output uses high quality." },
      { q: "Can I convert in bulk?", a: "Yes, add up to 30 files at once." },
    ],
  }),
  imgPair("png", "webp", ["jpg-to-webp", "webp-to-png", "compress-image", "png-to-jpg", "resize-image"], {
    intro: "Convert PNG to WEBP to make images smaller and pages faster. WEBP typically beats PNG on size while keeping transparency.",
    tips: ["Check that your CMS or app supports WEBP before switching.", "Use it for website images to improve load time."],
    faq: [
      { q: "Is WEBP smaller than PNG?", a: "Usually, often by a large margin, with transparency kept." },
      { q: "Is WEBP supported everywhere?", a: "All modern browsers support it. Some older apps do not." },
      { q: "Is the conversion lossless?", a: "Output is high quality WEBP, which is very close but not bit-identical." },
    ],
  }),
  imgPair("jpg", "webp", ["png-to-webp", "webp-to-jpg", "compress-image", "jpg-to-png", "resize-image"], {
    intro: "Convert JPG to WEBP for noticeably smaller files at similar quality, which helps pages load faster.",
    tips: ["Keep your original JPGs as a backup.", "Compress to an exact size with the image compressor if needed."],
    faq: [
      { q: "How much smaller will it be?", a: "Often 20 to 35 percent smaller at similar quality, depending on the image." },
      { q: "Do all browsers show WEBP?", a: "Yes, all current browsers do." },
      { q: "Can I convert many at once?", a: "Yes, up to 30 per batch." },
    ],
  }),
  imgPair("tiff", "jpg", ["jpg-to-png", "png-to-jpg", "compress-image", "resize-image", "image-to-pdf"], {
    intro: "TIFF files from scanners and cameras are huge and many apps cannot open them. Convert to JPG to share and upload them easily.",
    tips: ["Scans often shrink 10x or more as JPG.", "For documents, convert to PDF with Image to PDF."],
    faq: [
      { q: "Will multi-page TIFFs convert?", a: "The first page is converted." },
      { q: "Is quality reduced?", a: "JPG is lossy, but output is high quality." },
      { q: "Why are TIFFs so big?", a: "They store images with little or no compression, which is great for print but heavy for sharing." },
    ],
  }),

  // ================= Images: tools
  make({
    slug: "resize-image", group: "image", name: "Resize image", tool: { kind: "image-resize" },
    title: "Resize Image Online Free: Pixels or Percent",
    h1: "Resize images to exact dimensions",
    lead: "Set a width and height in pixels or scale by percentage.",
    intro: [
      "Type a width, a height or both. Keep the aspect ratio to avoid stretching, or switch it off to force exact dimensions. You can also scale everything by a percentage.",
      "Add many images and resize them all with the same settings, then download a ZIP.",
    ],
    steps: STEPS3(
      "Add your images|Drop up to 30 images. " + LIMITS,
      "Set the size|Pixels or percent. Aspect ratio is kept by default.",
      "Download|Each file is named with its new size.",
    ),
    tips: ["Enter only the width and the height follows automatically.", "Resizing down loses nothing you need. Resizing up cannot add detail."],
    faq: [
      { q: "How do I keep the proportions?", a: "Leave Keep aspect ratio on and type just one side." },
      { q: "Can I resize to an exact size?", a: "Yes. Turn off Keep aspect ratio and enter both width and height." },
      { q: "Can I also limit the file size?", a: "Yes. After resizing use the image compressor with a target size in KB." },
    ],
    related: ["compress-image", "compress-image-to-100kb", "png-to-jpg", "jpg-to-png", "image-to-pdf"],
  }),
  make({
    slug: "compress-image", group: "image", name: "Compress image", tool: { kind: "image-compress" },
    title: "Compress Image Online Free: Reduce Image Size",
    h1: "Compress images online",
    lead: "Make JPG, PNG and WEBP files smaller without visible quality loss.",
    intro: [
      "Pick a quality, or give an exact target like 100 KB and the tool finds the best quality that fits. Compare the before and after size right on the result.",
      "It never returns a file bigger than the one you uploaded.",
    ],
    steps: STEPS3(
      "Add your images|Drop up to 30 images. " + LIMITS,
      "Pick quality or size|Slide the quality, or enter a target size in KB or MB.",
      "Compare and download|See the savings, then download.",
    ),
    tips: ["For websites, WEBP output is usually the smallest.", "Resize very large photos first, since dimensions drive file size."],
    faq: [
      { q: "How much will my images shrink?", a: "Photos commonly shrink 50 to 90 percent with little visible change. Already-optimized images change less." },
      { q: "Can I set an exact file size?", a: "Yes. Choose Target size and enter KB or MB." },
      { q: "Do you support PNG?", a: "Yes. PNG is reduced with smart palette optimization, or switch the output to JPG or WEBP for bigger savings." },
    ],
    related: ["compress-image-to-100kb", "compress-image-to-50kb", "resize-image", "png-to-webp", "compress-pdf"],
  }),
  imgSize(20, ["compress-image-to-50kb", "compress-image-to-100kb", "resize-image", "compress-image", "compress-pdf-to-100kb"], "Passport photos and signature scans are often limited to 20 KB."),
  imgSize(50, ["compress-image-to-20kb", "compress-image-to-100kb", "resize-image", "compress-image", "compress-pdf-to-100kb"], "Photo and signature fields on application forms often cap at 50 KB."),
  imgSize(100, ["compress-image-to-50kb", "compress-image-to-200kb", "resize-image", "compress-image", "compress-pdf-to-200kb"], "A 100 KB limit is common for ID photos, profile pictures and document uploads."),
  imgSize(200, ["compress-image-to-100kb", "compress-image", "resize-image", "compress-pdf-to-500kb", "png-to-jpg"], "A 200 KB cap is common for web forms, CMS uploads and email signatures."),

  // ================= Links and QR
  make({
    slug: "url-shortener", group: "link", name: "URL shortener", tool: { kind: "shorten" },
    title: "Free URL Shortener: Custom Short Links with Analytics",
    h1: "Shorten a URL",
    lead: "Paste a long link, pick your own alias and share a clean short URL.",
    intro: [
      "Shorten any link in seconds with no sign-up. Choose a custom alias so the link says what it is, and set an expiry date if the link should stop working.",
      "Sign in to edit destinations later, pause links and see clicks by day, referrer, device and browser.",
    ],
    steps: STEPS3(
      "Paste your link|Enter the long URL you want to shorten.",
      "Customize|Add a custom alias and an optional expiry date.",
      "Share|Copy your short link or turn it into a QR code in one click.",
    ),
    benefits: [BEN.free, { title: "Analytics when you want them", text: "Sign in to see clicks, referrers, devices and browsers." }, { title: "QR code included", text: "Turn any short link into a QR code with one click." }],
    tips: ["Short, readable aliases are easier to remember and share.", "Links made without an account expire after 30 days. Sign in for links that last."],
    faq: [
      { q: "Do short links expire?", a: "Links created as a guest expire after 30 days. Links on an account last until you delete them or the expiry you set." },
      { q: "Can I choose my own alias?", a: "Yes. Use 3 to 32 letters, numbers, dashes or underscores." },
      { q: "Can I see how many people clicked?", a: "Yes, after signing in. You get clicks per day, plus referrers, devices and browsers." },
    ],
    related: ["qr-code-generator", "link-to-qr-code", "wifi-qr-code-generator", "pdf-to-qr-code", "contact-qr-code-generator"],
    keywords: ["url shortener", "link shortener", "shorten url", "custom short link", "short link generator"],
  }),
  make({
    slug: "qr-code-generator", group: "link", name: "QR code generator", tool: { kind: "qr" },
    title: "Free QR Code Generator: Custom, PNG and SVG",
    h1: "Create a QR code",
    lead: "Make a styled QR code for a link, text, contact, Wi-Fi network or file.",
    intro: [
      "Choose what the code should do, fill in the details and watch the QR code update live. Change the colors, the shape and the error correction, then download it as a PNG or an SVG for print.",
      "Codes never expire and need no sign-up. Sign in if you want to save and manage your codes.",
    ],
    steps: STEPS3(
      "Pick a type|URL, text, email, phone, SMS, Wi-Fi, contact or a file.",
      "Style it|Foreground and background colors, shape and size.",
      "Download|PNG for screens, SVG for print. Always test the scan.",
    ),
    tips: ["Keep strong contrast between code and background, dark on light scans best.", "Use SVG for print and signage so it stays sharp at any size."],
    faq: [
      { q: "Do the QR codes expire?", a: "No. The code holds your data directly, so it works forever. Links to files expire according to how long files are stored." },
      { q: "Can I use it commercially?", a: "Yes. The codes are yours to use anywhere." },
      { q: "What should I use for printing?", a: "Download the SVG, and test the code with a phone before you print." },
    ],
    related: ["wifi-qr-code-generator", "contact-qr-code-generator", "link-to-qr-code", "pdf-to-qr-code", "url-shortener"],
    keywords: ["qr code generator", "free qr code generator", "create qr code", "qr code maker", "custom qr code"],
  }),
  make({
    slug: "wifi-qr-code-generator", group: "link", name: "Wi-Fi QR code", tool: { kind: "qr", qrKind: "wifi" },
    title: "Wi-Fi QR Code Generator: Share Your Password",
    h1: "Create a Wi-Fi QR code",
    lead: "Let guests join your network by scanning, with no typing.",
    intro: [
      "Enter your network name, password and security type, and get a QR code that phones use to join your Wi-Fi in one tap. Print it for your office, cafe or guest room.",
      "The details are encoded in the code itself, so nothing is stored on our servers unless you choose to save it.",
    ],
    tips: ["Use WPA for modern routers and No password for open networks.", "Make a separate guest network so your main one stays private."],
    faq: [
      { q: "Is my Wi-Fi password stored?", a: "No, unless you save the code to your account. The password is just encoded into the image." },
      { q: "Which phones can scan it?", a: "Modern iPhone and Android cameras join the network directly." },
      { q: "What if I change the password?", a: "Create a new code. The old one still holds the old password." },
    ],
    related: ["qr-code-generator", "contact-qr-code-generator", "link-to-qr-code", "url-shortener", "pdf-to-qr-code"],
  }),
  make({
    slug: "contact-qr-code-generator", group: "link", name: "Contact QR code", tool: { kind: "qr", qrKind: "vcard" },
    title: "vCard QR Code Generator: Contact QR Code Free",
    h1: "Create a contact (vCard) QR code",
    lead: "Share your name, phone, email and website with one scan.",
    intro: [
      "Fill in your details and get a QR code that adds you to a phone's contacts when scanned. Perfect for business cards, event badges and email signatures.",
      "It works offline and never expires, because the details live inside the code.",
    ],
    tips: ["Keep it short. Fewer fields make a cleaner, easier-to-scan code.", "Add your website to send people to a page with more details."],
    faq: [
      { q: "What is a vCard?", a: "A standard format for contact details that phones understand." },
      { q: "Can I update the contact later?", a: "The code holds fixed details, so create a new one if something changes." },
      { q: "Which fields can I include?", a: "Name, organization, job title, phone, email, website and address." },
    ],
    related: ["qr-code-generator", "wifi-qr-code-generator", "link-to-qr-code", "url-shortener", "pdf-to-qr-code"],
  }),
  make({
    slug: "link-to-qr-code", group: "link", name: "Link to QR code", tool: { kind: "qr", qrKind: "url" },
    title: "URL to QR Code: Turn Any Link into a QR Code",
    h1: "Turn a link into a QR code",
    lead: "Paste a URL and get a QR code you can download or print.",
    intro: [
      "Paste any web address and the QR code appears instantly. Style it to match your brand and download it as a PNG or an SVG.",
      "Want to change the destination later or count scans? Shorten the link first and make the QR from the short link.",
    ],
    tips: ["A shorter URL makes a simpler, easier-to-scan code.", "Make the QR from a short link when you may want to change the target later."],
    faq: [
      { q: "Does the QR code work forever?", a: "The code holds the URL itself, so it works as long as the page does." },
      { q: "Can I track scans?", a: "Use a short link. Its click analytics count every visit, including QR scans." },
      { q: "What size should I print?", a: "At least 2 cm wide, and test it with a phone first." },
    ],
    related: ["url-shortener", "qr-code-generator", "wifi-qr-code-generator", "contact-qr-code-generator", "pdf-to-qr-code"],
  }),
  make({
    slug: "pdf-to-qr-code", group: "link", name: "PDF to QR code", tool: { kind: "qr", qrKind: "file" },
    title: "PDF to QR Code: Share a PDF or Image by QR",
    h1: "Turn a PDF or image into a QR code",
    lead: "Upload a PDF or image and share it with a scannable code.",
    intro: [
      "We host your file and put its link into a QR code. Scanning opens the PDF or image straight away, ideal for menus, flyers, brochures and posters.",
      "Files are kept for a limited time (about an hour as a guest, 30 days when signed in), so sign in for codes that must keep working.",
    ],
    tips: ["Compress large PDFs first so they open fast on mobile.", "For a permanent link, host the file on your own site and use the link-to-QR tool."],
    faq: [
      { q: "How long does the file stay online?", a: "About an hour for guests and 30 days when signed in. After that the link stops working." },
      { q: "Which files can I use?", a: "PDFs and images (JPG, PNG, WEBP, GIF, BMP, TIFF) up to 25 MB." },
      { q: "Is the file public?", a: "Anyone with the link or the QR code can open it, so do not upload anything private." },
    ],
    related: ["compress-pdf", "qr-code-generator", "link-to-qr-code", "url-shortener", "wifi-qr-code-generator"],
  }),
];

// ---------------------------------------------------------------- lookups
const BY_SLUG = new Map(PAGES.map((p) => [p.slug, p]));
export const ALL_PAGES = PAGES;
export const getPage = (slug: string) => BY_SLUG.get(slug);
export const pagesInGroup = (g: Group) => PAGES.filter((p) => p.group === g);
export const relatedPages = (p: SeoPage) => p.related.map((s) => BY_SLUG.get(s)).filter(Boolean) as SeoPage[];
export const acceptFor = (from?: string) => (from && MIME[from]) || "image/*";
export const hintFor = (from?: string) => (from ? `${FMT[from]?.label ?? from.toUpperCase()} images` : "PNG, JPG, WEBP, BMP, TIFF, GIF");
