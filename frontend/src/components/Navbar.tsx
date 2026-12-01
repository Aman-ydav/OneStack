"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowRight, BarChart3, ChevronDown, FileDown, FileOutput, FileStack, FolderOpen, History, Image as ImageIcon,
  Link2, LogOut, Menu, Minimize2, QrCode, Scaling, X, type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/components/AuthProvider";
import { Logo } from "@/components/Logo";
import { ThemeToggle } from "@/components/ThemeToggle";

type Kind = "convert" | "resize" | "compress" | "pdf" | "docs" | "link" | "qr" | "history" | "analytics";
type Item = { href: string; title: string; desc: string; icon: LucideIcon; kind: Kind };
type MenuDef = { id: string; label: string; blurb: string; kind: Kind; cta: { href: string; label: string }; items: Item[] };

const MENUS: MenuDef[] = [
  {
    id: "tools",
    label: "Tools",
    blurb: "Convert, resize and compress images, handle PDFs and documents. Everything works without an account.",
    kind: "convert",
    cta: { href: "/tools", label: "Browse all tools" },
    items: [
      { href: "/image/convert", title: "Image converter", desc: "PNG, JPG, WEBP, BMP, TIFF and GIF.", icon: ImageIcon, kind: "convert" },
      { href: "/image/resize", title: "Image resizer", desc: "Exact pixels, percentages, aspect ratio.", icon: Scaling, kind: "resize" },
      { href: "/image/compress", title: "Image compressor", desc: "A quality slider or a target size in KB.", icon: Minimize2, kind: "compress" },
      { href: "/pdf", title: "PDF tools", desc: "Merge, split, rotate, reorder, extract.", icon: FileStack, kind: "pdf" },
      { href: "/pdf/compress", title: "PDF compressor", desc: "Smaller files for email and uploads.", icon: FileDown, kind: "compress" },
      { href: "/convert", title: "Document converter", desc: "DOCX, PPTX, XLSX, TXT and PDF.", icon: FileOutput, kind: "docs" },
    ],
  },
  {
    id: "links",
    label: "Links & QR",
    blurb: "Short links with analytics, and QR codes for URLs, Wi-Fi, contacts and files.",
    kind: "link",
    cta: { href: "/shorten", label: "Shorten a link" },
    items: [
      { href: "/shorten", title: "URL shortener", desc: "Custom aliases, expiry and click tracking.", icon: Link2, kind: "link" },
      { href: "/qr", title: "QR studio", desc: "Styled codes, PNG and SVG downloads.", icon: QrCode, kind: "qr" },
      { href: "/dashboard/links", title: "Link analytics", desc: "Clicks, referrers and devices over time.", icon: BarChart3, kind: "analytics" },
      { href: "/dashboard/qr", title: "Saved QR codes", desc: "Download your codes again any time.", icon: FolderOpen, kind: "qr" },
    ],
  },
  {
    id: "files",
    label: "Files",
    blurb: "Merge, shrink and convert documents, and find everything you processed.",
    kind: "pdf",
    cta: { href: "/dashboard/files", label: "Open file history" },
    items: [
      { href: "/pdf", title: "Merge and split PDFs", desc: "Page by page, in seconds.", icon: FileStack, kind: "pdf" },
      { href: "/pdf/compress", title: "Compress a PDF", desc: "Optimize embedded images and structure.", icon: FileDown, kind: "compress" },
      { href: "/convert", title: "Convert documents", desc: "Word, Excel, PowerPoint, text and PDF.", icon: FileOutput, kind: "docs" },
      { href: "/dashboard/files", title: "File history", desc: "Everything you processed, kept for 30 days.", icon: History, kind: "history" },
    ],
  },
];

/* ---------- small illustrations for the preview card (no dots grid, no shadows) ---------- */

function Chip({ children, solid }: { children: React.ReactNode; solid?: boolean }) {
  return (
    <span className={cn("rounded-lg border px-3 py-1.5 text-xs font-semibold tracking-wide", solid ? "border-fg bg-fg text-on-fg" : "border-fg/15 bg-bg text-fg2")}>
      {children}
    </span>
  );
}

const QR = (() => {
  let seed = 11;
  const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
  const n = 9;
  const g = Array.from({ length: n }, () => Array.from({ length: n }, () => rnd() > 0.5));
  const finder = (r0: number, c0: number) => {
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) g[r0 + r][c0 + c] = !(r === 1 && c === 1) || false;
    g[r0 + 1][c0 + 1] = true;
  };
  finder(0, 0); finder(0, n - 3); finder(n - 3, 0);
  return g;
})();

function Visual({ kind }: { kind: Kind }) {
  switch (kind) {
    case "convert":
    case "docs":
      return (
        <div className="flex items-center gap-3">
          <Chip>{kind === "docs" ? "DOCX" : "PNG"}</Chip>
          <motion.span animate={{ x: [0, 5, 0] }} transition={{ repeat: Infinity, duration: 1.6, ease: "easeInOut" }}><ArrowRight className="h-4 w-4 text-muted" /></motion.span>
          <Chip solid>{kind === "docs" ? "PDF" : "WEBP"}</Chip>
        </div>
      );
    case "resize":
      return (
        <div className="relative grid h-20 w-36 place-items-center">
          <div className="absolute inset-0 rounded-lg border border-dashed border-fg/25" />
          <motion.div animate={{ scale: [1, 0.55, 1] }} transition={{ repeat: Infinity, duration: 2.8, ease: "easeInOut" }} className="h-14 w-24 rounded-md bg-fg" />
        </div>
      );
    case "compress":
      return (
        <div className="grid w-52 gap-2.5">
          <div className="flex items-center gap-2"><div className="h-2.5 w-full rounded-full bg-fg/20" /><span className="w-14 flex-none text-[10px] text-muted">4.2 MB</span></div>
          <div className="flex items-center gap-2">
            <motion.div initial={{ width: "100%" }} animate={{ width: ["100%", "12%", "12%", "100%"] }} transition={{ repeat: Infinity, duration: 3.6, times: [0, 0.35, 0.8, 1], ease: "easeInOut" }} className="h-2.5 rounded-full bg-accent" />
            <span className="ml-auto w-14 flex-none text-[10px] font-semibold text-fg">380 KB</span>
          </div>
        </div>
      );
    case "pdf":
      return (
        <div className="relative h-20 w-28">
          {[-8, 0, 8].map((r, i) => (
            <motion.div key={r} animate={{ rotate: [r, r * 0.3, r] }} transition={{ repeat: Infinity, duration: 3, delay: i * 0.15, ease: "easeInOut" }}
              className="absolute inset-x-3 inset-y-0 grid content-start gap-1.5 rounded-md border border-fg/15 bg-bg p-2">
              <span className="h-1 w-3/5 rounded bg-fg/40" /><span className="h-1 w-4/5 rounded bg-fg/15" /><span className="h-1 w-2/3 rounded bg-fg/15" />
            </motion.div>
          ))}
        </div>
      );
    case "link":
      return (
        <div className="grid w-56 gap-2">
          <div className="truncate rounded-md border border-fg/15 bg-bg px-2.5 py-1.5 text-[10px] text-subtle">https://example.com/campaign/spring/very/long/path?utm=…</div>
          <motion.div animate={{ y: [0, 3, 0] }} transition={{ repeat: Infinity, duration: 1.8 }} className="mx-auto"><ArrowRight className="h-4 w-4 rotate-90 text-muted" /></motion.div>
          <div className="mx-auto rounded-full bg-fg px-3 py-1.5 text-xs font-semibold text-on-fg">onestack.app/launch</div>
        </div>
      );
    case "qr":
      return (
        <motion.div animate={{ rotate: [-2, 2, -2] }} transition={{ repeat: Infinity, duration: 4, ease: "easeInOut" }} className="grid grid-cols-9 gap-[2px] rounded-lg border border-fg/15 bg-bg p-2">
          {QR.flatMap((row, r) => row.map((on, c) => <span key={`${r}${c}`} className={cn("h-2 w-2 rounded-[2px]", on ? "bg-fg" : "bg-transparent")} />))}
        </motion.div>
      );
    case "analytics":
      return (
        <div className="flex h-20 items-end gap-1.5">
          {[30, 48, 36, 62, 54, 80, 70, 96].map((h, i) => (
            <motion.span key={i} initial={{ height: 4 }} animate={{ height: `${h}%` }} transition={{ duration: 0.6, delay: i * 0.05 }} className={cn("w-3 rounded-t", i === 7 ? "bg-accent" : "bg-fg/25")} />
          ))}
        </div>
      );
    case "history":
    default:
      return (
        <div className="grid w-52 gap-2">
          {[0, 1, 2].map((i) => (
            <motion.div key={i} initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.08 }} className="flex items-center gap-2 rounded-md border border-fg/10 bg-bg px-2 py-1.5">
              <span className="h-4 w-4 rounded bg-fg/20" /><span className="h-1.5 flex-1 rounded bg-fg/15" /><span className="h-1.5 w-6 rounded bg-fg/30" />
            </motion.div>
          ))}
        </div>
      );
  }
}

function Preview({ menu, item }: { menu: MenuDef; item: Item | null }) {
  const title = item ? item.title : menu.label;
  const text = item ? item.desc : menu.blurb;
  const href = item ? item.href : menu.cta.href;
  const kind = item ? item.kind : menu.kind;
  return (
    <div className="flex h-full min-h-[280px] flex-col rounded-2xl border border-fg/10 bg-panel p-5">
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={item ? item.href + item.title : menu.id}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.16 }}
          className="flex h-full flex-col"
        >
          <div className="grid h-36 flex-none place-items-center overflow-hidden rounded-xl border border-fg/10 bg-bg">
            <Visual kind={kind} />
          </div>
          <h3 className="mt-5 text-lg font-semibold tracking-tight text-fg">{title}</h3>
          <p className="mt-1 text-sm leading-relaxed text-muted">{text}</p>
          <Link href={href} className="group mt-auto inline-flex w-fit items-center gap-1.5 pt-4 text-sm font-medium text-fg">
            {item ? "Try it" : menu.cta.label}
            <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
          </Link>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

/** Sticky top navbar with an Aceternity-style expanding mega menu (items on the left, a live preview on the right). */
export function Navbar() {
  const pathname = usePathname();
  const { user, authEnabled, signOut } = useAuth();
  const [open, setOpen] = useState<string | null>(null);
  const [hover, setHover] = useState<Item | null>(null);
  const [mobile, setMobile] = useState(false);
  const [mOpen, setMOpen] = useState<string | null>("tools");
  const header = useRef<HTMLElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const show = useCallback((id: string) => {
    clearTimeout(closeTimer.current);
    setOpen((cur) => {
      if (cur !== id) setHover(null);
      return id;
    });
  }, []);
  const close = useCallback(() => {
    clearTimeout(closeTimer.current);
    setOpen(null);
    setHover(null);
  }, []);
  const closeSoon = useCallback(() => {
    clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(close, 140);
  }, [close]);

  useEffect(() => { close(); setMobile(false); }, [pathname, close]);
  useEffect(() => () => clearTimeout(closeTimer.current), []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (open) {
        const id = open;
        close();
        document.getElementById(`nav-tab-${id}`)?.focus();
      }
      setMobile(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, close]);
  useEffect(() => {
    document.body.style.overflow = mobile ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [mobile]);

  const current = MENUS.find((m) => m.id === open) ?? null;
  const routeActive = (m: MenuDef) => m.items.some((i) => pathname === i.href);

  return (
    <header
      ref={header}
      onMouseLeave={closeSoon}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) close(); }}
      className="sticky top-0 z-50 border-b border-fg/10 bg-bg/80 backdrop-blur-xl"
    >
      <div className="mx-auto flex h-16 w-full max-w-[1200px] items-center gap-4 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex-none text-[15px] font-semibold text-fg" onMouseEnter={close}>
          <Logo size={26} />
        </Link>

        <nav aria-label="Main" className="ml-6 hidden items-center gap-1 lg:flex">
          {MENUS.map((m) => {
            const isOpen = open === m.id;
            const active = routeActive(m);
            return (
              <button
                key={m.id}
                id={`nav-tab-${m.id}`}
                type="button"
                aria-expanded={isOpen}
                aria-haspopup="true"
                aria-controls="nav-panel"
                onMouseEnter={() => show(m.id)}
                onFocus={() => show(m.id)}
                onClick={() => show(m.id)}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    show(m.id);
                    requestAnimationFrame(() => document.querySelector<HTMLElement>("#nav-panel a")?.focus());
                  }
                }}
                className={cn("relative flex items-center gap-1 rounded-full px-3.5 py-2 text-sm font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-accent/60", isOpen || active ? "text-fg" : "text-muted hover:text-fg")}
              >
                {isOpen && <motion.span layoutId="nav-pill" transition={{ type: "spring", bounce: 0.15, duration: 0.4 }} className="absolute inset-0 rounded-full bg-fg/[0.06]" />}
                <span className="relative">{m.label}</span>
                <ChevronDown className={cn("relative h-3.5 w-3.5 transition-transform duration-200", isOpen && "rotate-180")} />
                {active && <span className="absolute -bottom-[13px] left-1/2 h-px w-5 -translate-x-1/2 bg-fg" />}
              </button>
            );
          })}
          <Link href="/dashboard" onMouseEnter={close} className={cn("relative rounded-full px-3.5 py-2 text-sm font-medium transition-colors hover:text-fg", pathname.startsWith("/dashboard") ? "text-fg" : "text-muted")}>
            Dashboard
            {pathname.startsWith("/dashboard") && <span className="absolute -bottom-[13px] left-1/2 h-px w-5 -translate-x-1/2 bg-fg" />}
          </Link>
          <Link href="/#how" onMouseEnter={close} className="rounded-full px-3.5 py-2 text-sm font-medium text-muted transition-colors hover:text-fg">
            How it works
          </Link>
        </nav>

        <div className="ml-auto flex items-center gap-1.5" onMouseEnter={close}>
          <ThemeToggle />
          {user ? (
            <button
              type="button"
              onClick={() => signOut()}
              className="hidden items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-medium text-muted transition hover:bg-fg/5 hover:text-fg sm:flex"
            >
              <LogOut className="h-3.5 w-3.5" /> Sign out
            </button>
          ) : authEnabled ? (
            <Link href="/login" className="hidden rounded-full px-3.5 py-2 text-sm font-medium text-muted transition hover:bg-fg/5 hover:text-fg sm:block">
              Sign in
            </Link>
          ) : null}
          <Link href="/tools" className="hidden rounded-full bg-fg px-4 py-2 text-sm font-medium text-on-fg transition hover:bg-fg/85 sm:block">
            {user ? "Open tools" : "Get started"}
          </Link>
          <button
            type="button"
            aria-label={mobile ? "Close menu" : "Open menu"}
            aria-expanded={mobile}
            onClick={() => setMobile((v) => !v)}
            className="grid h-9 w-9 place-items-center rounded-full text-fg2 transition hover:bg-fg/5 lg:hidden"
          >
            {mobile ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* desktop mega panel */}
      <AnimatePresence>
        {current && (
          <>
            <motion.div
              key="scrim"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onMouseEnter={close}
              onClick={close}
              className="fixed inset-x-0 bottom-0 top-16 -z-10 hidden bg-bg/60 backdrop-blur-[2px] lg:block"
            />
            <motion.div
              key="panel"
              id="nav-panel"
              role="region"
              aria-label={`${current.label} menu`}
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.24, ease: [0.2, 0.8, 0.2, 1] }}
              onMouseEnter={() => clearTimeout(closeTimer.current)}
              className="absolute inset-x-0 top-full hidden overflow-hidden border-b border-fg/10 bg-bg lg:block"
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={current.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.14 }}
                  className="mx-auto grid w-full max-w-[1200px] grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] gap-8 px-4 py-8 sm:px-6 lg:px-8"
                >
                  <div>
                    <p className="mb-4 text-xs font-medium uppercase tracking-[0.16em] text-subtle">{current.label}</p>
                    <ul className="grid grid-cols-2 gap-2">
                      {current.items.map((it) => (
                        <li key={it.title}>
                          <Link
                            href={it.href}
                            onMouseEnter={() => setHover(it)}
                            onFocus={() => setHover(it)}
                            className={cn("group flex items-start gap-3 rounded-xl border border-transparent p-3 outline-none transition-colors hover:border-fg/10 hover:bg-fg/[0.04] focus-visible:border-accent/50 focus-visible:bg-fg/[0.04]", pathname === it.href && "border-fg/10 bg-fg/[0.04]")}
                          >
                            <span className="grid h-10 w-10 flex-none place-items-center rounded-lg border border-fg/10 bg-bg text-fg transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-105">
                              <it.icon className="h-[18px] w-[18px]" />
                            </span>
                            <span className="min-w-0">
                              <span className="flex items-center gap-1 text-sm font-medium text-fg">
                                {it.title}
                                <ArrowRight className="h-3.5 w-3.5 -translate-x-1 opacity-0 transition duration-200 group-hover:translate-x-0 group-hover:opacity-100" />
                              </span>
                              <span className="mt-0.5 block text-[13px] leading-snug text-muted">{it.desc}</span>
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <Preview menu={current} item={hover} />
                </motion.div>
              </AnimatePresence>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* mobile sheet */}
      <AnimatePresence>
        {mobile && (
          <motion.div
            key="sheet"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-x-0 bottom-0 top-16 overflow-y-auto border-t border-fg/10 bg-bg px-4 pb-10 pt-4 lg:hidden"
          >
            <div className="grid gap-1">
              {MENUS.map((m) => (
                <div key={m.id} className="rounded-2xl border border-fg/10">
                  <button
                    type="button"
                    aria-expanded={mOpen === m.id}
                    onClick={() => setMOpen(mOpen === m.id ? null : m.id)}
                    className="flex w-full items-center justify-between px-4 py-3.5 text-left text-[15px] font-medium text-fg"
                  >
                    {m.label}
                    <ChevronDown className={cn("h-4 w-4 text-muted transition-transform duration-200", mOpen === m.id && "rotate-180")} />
                  </button>
                  <AnimatePresence initial={false}>
                    {mOpen === m.id && (
                      <motion.ul initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.22 }} className="overflow-hidden">
                        {m.items.map((it) => (
                          <li key={it.title}>
                            <Link href={it.href} className={cn("flex items-center gap-3 px-4 py-3 text-sm text-fg2 transition hover:bg-fg/5", pathname === it.href && "text-fg")}>
                              <it.icon className="h-4 w-4 text-muted" />
                              <span>
                                <span className="block font-medium text-fg">{it.title}</span>
                                <span className="block text-xs text-subtle">{it.desc}</span>
                              </span>
                            </Link>
                          </li>
                        ))}
                      </motion.ul>
                    )}
                  </AnimatePresence>
                </div>
              ))}
              <Link href="/dashboard" className="rounded-2xl border border-fg/10 px-4 py-3.5 text-[15px] font-medium text-fg">Dashboard</Link>
              <Link href="/#how" className="rounded-2xl border border-fg/10 px-4 py-3.5 text-[15px] font-medium text-fg">How it works</Link>
            </div>
            <div className="mt-6 grid gap-2">
              <Link href="/tools" className="grid h-12 place-items-center rounded-full bg-fg text-sm font-medium text-on-fg">{user ? "Open tools" : "Get started"}</Link>
              {user ? (
                <button type="button" onClick={() => signOut()} className="grid h-12 place-items-center rounded-full border border-fg/10 text-sm font-medium text-fg">Sign out</button>
              ) : authEnabled ? (
                <Link href="/login" className="grid h-12 place-items-center rounded-full border border-fg/10 text-sm font-medium text-fg">Sign in</Link>
              ) : null}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
