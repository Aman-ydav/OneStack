import Link from "next/link";
import {
  ArrowUpRight, FileDown, FileOutput, FileStack, Image as ImageIcon, Link2, Minimize2, QrCode, Scaling,
} from "lucide-react";
import { PageShell } from "@/components/PageShell";
import { CardSpotlight } from "@/components/aceternity/card-spotlight";
import { GuestFilesPanel } from "@/components/GuestFilesPanel";
import { GROUP_LABEL, pagesInGroup, type Group } from "@/lib/seo/pages";

export const metadata = {
  title: "All Free Online Tools: PDF, Image, Document, QR",
  description: "Every OneStack tool in one place: merge and compress PDF, convert Word and images, resize photos, make QR codes and short links. Free, no sign-up.",
  alternates: { canonical: "/tools" },
};

const TOOLS = [
  { href: "/shorten", title: "URL shortener", text: "Custom aliases, expiry and click analytics.", icon: Link2, tint: "text-cyan-300" },
  { href: "/qr", title: "QR studio", text: "URLs, Wi-Fi, contacts, files. Styled and downloadable.", icon: QrCode, tint: "text-accent" },
  { href: "/image/convert", title: "Image converter", text: "PNG, JPG, WEBP, BMP, TIFF and GIF.", icon: ImageIcon, tint: "text-pink-300" },
  { href: "/image/resize", title: "Image resizer", text: "Exact pixels, percentages, aspect ratio.", icon: Scaling, tint: "text-warn" },
  { href: "/image/compress", title: "Image compressor", text: "Quality slider or a target size in KB.", icon: Minimize2, tint: "text-ok" },
  { href: "/pdf", title: "PDF tools", text: "Merge, split, rotate, reorder, extract.", icon: FileStack, tint: "text-bad" },
  { href: "/pdf/compress", title: "PDF compressor", text: "Smaller files for uploads and email.", icon: FileDown, tint: "text-violet-300" },
  { href: "/convert", title: "Document converter", text: "DOCX, PPTX, XLSX, TXT and PDF.", icon: FileOutput, tint: "text-sky-300" },
];

export default function ToolsPage() {
  return (
    <PageShell
      eyebrow="Toolbox"
      title="Every tool, one place"
      lead="Open any tool and start. No account, no download limits. Sign in only when you want to keep things."
    >
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {TOOLS.map((t) => (
          <Link key={t.href} href={t.href} className="group block rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-accent/60">
            <CardSpotlight className="h-full p-6">
              <div className="flex items-start justify-between">
                <span className="grid h-11 w-11 place-items-center rounded-xl border border-fg/10 bg-bg transition-transform duration-500 group-hover:-rotate-6 group-hover:scale-110">
                  <t.icon className={`h-5 w-5 ${t.tint}`} />
                </span>
                <ArrowUpRight className="h-4 w-4 text-faint transition duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-fg" />
              </div>
              <h2 className="mt-10 text-lg font-semibold tracking-tight text-fg">{t.title}</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">{t.text}</p>
            </CardSpotlight>
          </Link>
        ))}
      </div>
      <GuestFilesPanel />
      <div className="mt-16 grid gap-10">
        <h2 className="text-2xl font-semibold tracking-tight text-fg sm:text-3xl">Every converter and quick tool</h2>
        <div className="grid gap-10 md:grid-cols-2 xl:grid-cols-4">
          {(["pdf", "document", "image", "link"] as Group[]).map((g) => (
            <section key={g} aria-labelledby={`g-${g}`}>
              <h3 id={`g-${g}`} className="text-xs font-semibold uppercase tracking-[0.14em] text-fg">{GROUP_LABEL[g]}</h3>
              <ul className="mt-4 grid gap-2.5">
                {pagesInGroup(g).map((p) => (
                  <li key={p.slug}>
                    <Link href={`/${p.slug}`} className="text-sm text-muted transition-colors hover:text-fg">{p.h1}</Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </PageShell>
  );
}
