"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { Logo } from "@/components/Logo";
import { GUTTER } from "@/components/PageShell";
import { cn } from "@/lib/utils";

const COLS = [
  { title: "PDF", items: [["Merge PDF", "/merge-pdf"], ["Split PDF", "/split-pdf"], ["Compress PDF", "/compress-pdf"], ["PDF to JPG", "/pdf-to-jpg"], ["JPG to PDF", "/jpg-to-pdf"], ["Rotate PDF", "/rotate-pdf"]] },
  { title: "Documents", items: [["Word to PDF", "/word-to-pdf"], ["Excel to PDF", "/excel-to-pdf"], ["PowerPoint to PDF", "/powerpoint-to-pdf"], ["PDF to Word", "/pdf-to-word"], ["PDF to text", "/pdf-to-text"], ["CSV to Excel", "/csv-to-excel"]] },
  { title: "Images", items: [["PNG to JPG", "/png-to-jpg"], ["JPG to PNG", "/jpg-to-png"], ["WEBP to PNG", "/webp-to-png"], ["Compress image", "/compress-image"], ["Image to 100 KB", "/compress-image-to-100kb"], ["Resize image", "/resize-image"]] },
  { title: "Links & QR", items: [["URL shortener", "/url-shortener"], ["QR code generator", "/qr-code-generator"], ["Wi-Fi QR code", "/wifi-qr-code-generator"], ["Contact QR code", "/contact-qr-code-generator"], ["PDF to QR code", "/pdf-to-qr-code"]] },
  { title: "Account", items: [["All tools", "/tools"], ["Sign in", "/login"], ["Create account", "/signup"], ["Dashboard", "/dashboard"], ["File history", "/dashboard/files"]] },
] as const;

const Svg = ({ children }: { children: React.ReactNode }) => (
  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden>{children}</svg>
);
const SOCIALS = [
  {
    name: "GitHub", href: "https://github.com",
    icon: <Svg><path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.75 2.7 1.25 3.35.95.1-.74.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.28 1.18-3.09-.12-.29-.51-1.46.11-3.05 0 0 .97-.31 3.17 1.18a10.9 10.9 0 0 1 5.78 0c2.2-1.49 3.17-1.18 3.17-1.18.62 1.59.23 2.76.11 3.05.74.81 1.18 1.83 1.18 3.09 0 4.42-2.69 5.39-5.25 5.68.41.35.78 1.05.78 2.12v3.14c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z" /></Svg>,
  },
  {
    name: "X", href: "https://x.com",
    icon: <Svg><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231Zm-1.161 17.52h1.833L7.084 4.126H5.117Z" /></Svg>,
  },
  {
    name: "LinkedIn", href: "https://www.linkedin.com",
    icon: <Svg><path d="M20.45 20.45h-3.56v-5.57c0-1.33-.03-3.04-1.85-3.04-1.86 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28ZM5.34 7.43a2.07 2.07 0 1 1 0-4.14 2.07 2.07 0 0 1 0 4.14ZM7.12 20.45H3.56V9h3.56v11.45ZM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0Z" /></Svg>,
  },
];

/**
 * Brand word across the full page width in a hairline weight. Only the top part of the letters shows: the box is
 * cropped on purpose and the footer ends exactly at the crop, so there is no space below it.
 * It rises in on scroll, then a soft highlight sweeps across it on a loop.
 */
function Wordmark() {
  return (
    <div aria-hidden className="pointer-events-none h-[15.5vw] w-full select-none overflow-hidden text-center">
      <motion.span
        initial={{ y: 48, opacity: 0 }}
        whileInView={{ y: 0, opacity: 1 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 0.9, ease: [0.2, 0.8, 0.2, 1] }}
        className="wordmark-shimmer block whitespace-nowrap pt-[1.5vw] text-[25vw] font-extralight leading-[0.85] tracking-tighter"
      >
        OneStack
      </motion.span>
    </div>
  );
}

export function Footer({ className }: { className?: string }) {
  return (
    <footer className={cn("relative mt-24 overflow-hidden border-t border-fg/10 bg-panel", className)}>
      <div className={cn("grid gap-12 py-14 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,3fr)]", GUTTER)}>
        <div>
          <Link href="/" className="text-[15px] font-semibold text-fg"><Logo size={28} /></Link>
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted">
            Links, QR codes, images, PDFs and documents in one place. Every tool works without an account.
          </p>
          <div className="mt-6 flex items-center gap-2">
            {SOCIALS.map((s) => (
              <a
                key={s.name}
                href={s.href}
                target="_blank"
                rel="noreferrer"
                aria-label={s.name}
                className="grid h-9 w-9 place-items-center rounded-full border border-fg/10 bg-bg text-muted transition duration-200 hover:-translate-y-0.5 hover:border-fg/30 hover:text-fg"
              >
                {s.icon}
              </a>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3 xl:grid-cols-5">
          {COLS.map((c) => (
            <nav key={c.title} aria-label={c.title}>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-fg">{c.title}</p>
              <ul className="mt-4 grid gap-2.5">
                {c.items.map(([name, href]) => (
                  <li key={name}>
                    <Link href={href} className="group inline-flex items-center text-sm text-muted transition-colors hover:text-fg">
                      <span className="relative">
                        {name}
                        <span className="absolute -bottom-0.5 left-0 h-px w-full origin-left scale-x-0 bg-fg transition-transform duration-300 group-hover:scale-x-100" />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
      </div>

      <Wordmark />
    </footer>
  );
}
