import { cn } from "@/lib/utils";

/** One content width for every page: centered, with gutters. Change it here and the whole site follows. */
export const CONTENT_MAX = "max-w-[1200px]";
export const GUTTER = `mx-auto w-full ${CONTENT_MAX} px-4 sm:px-6 lg:px-8`;

/** Shared header + full-width container for every tool page. */
export function PageShell({
  eyebrow,
  title,
  lead,
  icon,
  children,
}: {
  eyebrow?: string;
  title: string;
  lead?: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
  /** kept for older call sites; every page shares one content width */
  wide?: boolean;
}) {
  return (
    <div className={cn("min-h-[calc(100vh-4rem)] pb-16 pt-10 sm:pt-14", GUTTER)}>
      <header className="mb-8 sm:mb-10">
        {eyebrow && (
          <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-fg/10 bg-panel px-3 py-1 text-xs font-medium text-muted">
            <span className="text-accent">{icon}</span>
            {eyebrow}
          </p>
        )}
        <h1 className="text-3xl font-semibold tracking-tight text-fg sm:text-4xl lg:text-5xl">{title}</h1>
        {lead && <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-muted sm:text-base">{lead}</p>}
      </header>
      {children}
    </div>
  );
}
