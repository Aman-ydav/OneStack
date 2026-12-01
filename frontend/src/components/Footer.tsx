import Link from "next/link";
import { Logo } from "@/components/Logo";
import { FooterWordmark } from "@/components/FooterWordmark";
import { GUTTER } from "@/components/PageShell";
import { GROUP_LABEL, pagesInGroup, type Group } from "@/lib/seo/pages";
import { GITHUB_URL, LINKEDIN_URL } from "@/lib/seo/site";
import { cn } from "@/lib/utils";

// Server component: the full tool list is plain HTML links (good for crawlers) and adds nothing to the client bundle.
const GROUPS: Group[] = ["pdf", "document", "image", "link"];

const ACCOUNT = [
  ["All tools", "/tools"],
  ["Sign in", "/login"],
  ["Create account", "/signup"],
  ["Dashboard", "/dashboard"],
  ["File history", "/dashboard/files"],
] as const;

const Svg = ({ children }: { children: React.ReactNode }) => (
  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden>{children}</svg>
);

const GITHUB_ICON = (
  <Svg>
    <path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.75 2.7 1.25 3.35.95.1-.74.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.28 1.18-3.09-.12-.29-.51-1.46.11-3.05 0 0 .97-.31 3.17 1.18a10.9 10.9 0 0 1 5.78 0c2.2-1.49 3.17-1.18 3.17-1.18.62 1.59.23 2.76.11 3.05.74.81 1.18 1.83 1.18 3.09 0 4.42-2.69 5.39-5.25 5.68.41.35.78 1.05.78 2.12v3.14c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z" />
  </Svg>
);
const LINKEDIN_ICON = (
  <Svg>
    <path d="M20.45 20.45h-3.56v-5.57c0-1.33-.03-3.04-1.85-3.04-1.86 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28ZM5.34 7.43a2.07 2.07 0 1 1 0-4.14 2.07 2.07 0 0 1 0 4.14ZM7.12 20.45H3.56V9h3.56v11.45ZM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0Z" />
  </Svg>
);

const SOCIALS = [
  { name: "GitHub", href: GITHUB_URL, icon: GITHUB_ICON },
  { name: "LinkedIn", href: LINKEDIN_URL, icon: LINKEDIN_ICON },
];

const linkCls = "inline-block py-0.5 text-sm leading-snug text-muted transition-colors duration-200 hover:text-fg";

export function Footer({ className }: { className?: string }) {
  return (
    <footer className={cn("relative mt-24 overflow-hidden border-t border-fg/10 bg-panel", className)}>
      <div className={cn("grid gap-12 pb-14 pt-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,3.6fr)]", GUTTER)}>
        <div>
          <Link href="/" className="text-[15px] font-semibold text-fg"><Logo size={28} /></Link>
          <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted">
            Links, QR codes, images, PDFs and documents in one place. Every tool works without an account.
          </p>

          <p className="mt-7 text-xs font-semibold uppercase tracking-[0.14em] text-fg">Contact</p>
          <div className="mt-3 flex items-center gap-2">
            {SOCIALS.map((s) => (
              <a
                key={s.name}
                href={s.href}
                target="_blank"
                rel="noreferrer noopener me"
                aria-label={s.name}
                title={s.name}
                className="grid h-9 w-9 place-items-center rounded-full border border-fg/10 bg-bg text-muted transition duration-200 hover:-translate-y-0.5 hover:border-fg/30 hover:text-fg"
              >
                {s.icon}
              </a>
            ))}
          </div>

          <nav aria-label="Account" className="mt-7">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-fg">Account</p>
            <ul className="mt-3 grid gap-1">
              {ACCOUNT.map(([name, href]) => (
                <li key={name}><Link href={href} className={linkCls}>{name}</Link></li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="grid gap-x-8 gap-y-10 sm:grid-cols-2 xl:grid-cols-4">
          {GROUPS.map((g) => (
            <nav key={g} aria-labelledby={`footer-${g}`}>
              <p id={`footer-${g}`} className="text-xs font-semibold uppercase tracking-[0.14em] text-fg">{GROUP_LABEL[g]}</p>
              <ul className="mt-4 grid gap-1">
                {pagesInGroup(g).map((p) => (
                  <li key={p.slug}><Link href={`/${p.slug}`} className={linkCls}>{p.h1}</Link></li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
      </div>

      <FooterWordmark />
    </footer>
  );
}
