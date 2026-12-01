import Link from "next/link";
import {
  ArrowRight, Check, FileDown, FileOutput, FileStack, FolderOpen, Image as ImageIcon, LayoutDashboard,
  Link2, Minimize2, QrCode, Scaling, Upload, Wand2, Download,
} from "lucide-react";
import { CardSpotlight } from "@/components/aceternity/card-spotlight";
import { Bento } from "@/components/landing/Bento";
import { GUTTER } from "@/components/PageShell";
import { LinkButton } from "@/components/ui";
import { cn } from "@/lib/utils";

const MODULES = [
  { name: "URL shortener", href: "/url-shortener", icon: Link2 },
  { name: "QR code generator", href: "/qr-code-generator", icon: QrCode },
  { name: "Image converter", href: "/image/convert", icon: ImageIcon },
  { name: "Image resizer", href: "/resize-image", icon: Scaling },
  { name: "Image compressor", href: "/compress-image", icon: Minimize2 },
  { name: "Merge and split PDF", href: "/merge-pdf", icon: FileStack },
  { name: "PDF compressor", href: "/compress-pdf", icon: FileDown },
  { name: "Word to PDF", href: "/word-to-pdf", icon: FileOutput },
  { name: "File management", href: "/tools", icon: FolderOpen },
  { name: "User dashboard", href: "/dashboard", icon: LayoutDashboard },
];

const STEPS = [
  { icon: Upload, title: "Drop it in", text: "A file, a link or some text. Nothing to install." },
  { icon: Wand2, title: "Pick what you need", text: "Convert, resize, compress, merge, shorten, or style a QR." },
  { icon: Download, title: "Download instantly", text: "Grab the result right away. It is yours." },
];

const GUEST = ["Use every tool", "Shorten links and make QR codes", "Download results immediately", "Temporary file session"];
const MEMBER = ["Personal dashboard", "Edit links and see analytics", "Saved QR codes", "File history for 30 days", "Usage and space saved"];

export default function Home() {
  return (
    <>
      <section className={cn("flex flex-col items-center pb-16 pt-16 text-center sm:pb-24 sm:pt-24", GUTTER)}>
        <Link
          href="/tools"
          className="group mb-8 inline-flex items-center gap-2 rounded-full border border-fg/10 bg-panel px-4 py-1.5 text-xs font-medium text-fg2 transition hover:border-fg/25"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> No sign-up needed
          <ArrowRight className="h-3 w-3 text-subtle transition-transform duration-200 group-hover:translate-x-0.5" />
        </Link>
        <h1 className="text-[clamp(2.5rem,5.6vw,6rem)] font-semibold leading-[1.02] tracking-tight text-fg">
          Every link, file and QR code.
          <br />
          <span className="text-gradient-brand">One stack.</span>
        </h1>
        <p className="mx-auto mt-7 max-w-2xl text-base leading-relaxed text-muted sm:text-lg">
          Shorten links with analytics, design QR codes, convert and compress images, and handle PDFs and documents without juggling ten different websites.
        </p>
        <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
          <LinkButton href="/tools" variant="primary" size="lg" className="rounded-full px-8">
            Open the toolbox <ArrowRight className="h-4 w-4" />
          </LinkButton>
          <LinkButton href="/shorten" variant="secondary" size="lg" className="rounded-full px-8">Shorten a link</LinkButton>
        </div>
        <ul className="mt-10 flex flex-wrap items-center justify-center gap-x-8 gap-y-2 text-sm text-subtle">
          {["No account to start", "Instant downloads", "Works on any device"].map((t) => (
            <li key={t} className="flex items-center gap-2"><Check className="h-4 w-4 text-ok" /> {t}</li>
          ))}
        </ul>
      </section>

      <section className={cn("pb-8", GUTTER, "max-w-[1040px]")} aria-labelledby="features">
        <div className="mb-10 max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">Ten modules</p>
          <h2 id="features" className="mt-3 text-3xl font-semibold tracking-tight text-fg sm:text-5xl">
            The small jobs that eat your day, done.
          </h2>
        </div>
        <Bento />
        <div className="mt-8 flex flex-wrap gap-2">
          {MODULES.map((m) => (
            <Link
              key={m.href + m.name}
              href={m.href}
              className="group inline-flex items-center gap-2 rounded-full border border-fg/10 bg-bg px-4 py-2 text-[13px] text-fg2 transition duration-200 hover:-translate-y-0.5 hover:border-fg/30 hover:text-fg"
            >
              <m.icon className="h-3.5 w-3.5 text-accent transition-transform duration-300 group-hover:rotate-12" /> {m.name}
            </Link>
          ))}
        </div>
      </section>

      <section id="how" className={cn("mt-28 scroll-mt-24", GUTTER)}>
        <div className="mb-10 max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">How it works</p>
          <h2 className="mt-3 text-3xl font-semibold tracking-tight text-fg sm:text-5xl">Three steps. No account.</h2>
        </div>
        <ol className="grid gap-4 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.title}>
              <CardSpotlight className="h-full p-7">
                <div className="flex items-center justify-between">
                  <span className="grid h-11 w-11 place-items-center rounded-xl border border-fg/10 bg-bg transition-transform duration-500 group-hover/spotlight:rotate-6 group-hover/spotlight:scale-110">
                    <s.icon className="h-5 w-5 text-accent" />
                  </span>
                  <span className="text-sm font-medium text-faint">0{i + 1}</span>
                </div>
                <h3 className="mt-8 text-lg font-semibold tracking-tight text-fg">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{s.text}</p>
              </CardSpotlight>
            </li>
          ))}
        </ol>
      </section>

      <section className={cn("mt-28", GUTTER)}>
        <div className="mb-10 max-w-3xl">
          <h2 className="text-3xl font-semibold tracking-tight text-fg sm:text-5xl">Start as a guest. Stay if you like it.</h2>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-fg/10 bg-bg p-7">
            <p className="text-sm font-semibold text-fg">Guest</p>
            <p className="mt-1 text-xs text-subtle">No sign-up, ever</p>
            <ul className="mt-6 grid gap-3">
              {GUEST.map((g) => (
                <li key={g} className="flex items-center gap-2.5 text-sm text-fg2"><Check className="h-4 w-4 text-subtle" /> {g}</li>
              ))}
            </ul>
          </div>
          <div className="rounded-2xl border border-fg bg-panel p-7">
            <p className="text-sm font-semibold text-fg">Free account</p>
            <p className="mt-1 text-xs text-accent">Everything above, plus</p>
            <ul className="mt-6 grid gap-3">
              {MEMBER.map((g) => (
                <li key={g} className="flex items-center gap-2.5 text-sm text-fg2"><Check className="h-4 w-4 text-accent" /> {g}</li>
              ))}
            </ul>
            <LinkButton href="/signup" variant="primary" size="lg" className="mt-8 w-full rounded-full">Create free account</LinkButton>
          </div>
        </div>
      </section>
    </>
  );
}
