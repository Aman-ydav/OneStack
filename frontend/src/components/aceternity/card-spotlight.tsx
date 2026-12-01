"use client";

import { cn } from "@/lib/utils";

/**
 * Aceternity-style hover card, without the glow: on hover a line sweeps across
 * the top edge and the content lifts a few pixels. Name kept so existing
 * imports work. Use `group-hover/spotlight:` on children to animate them too.
 */
export const CardSpotlight = ({
  children,
  className,
  ...props
}: {
  radius?: number;
  color?: string;
  children: React.ReactNode;
} & React.HTMLAttributes<HTMLDivElement>) => {
  const { radius: _r, color: _c, ...rest } = props as typeof props & { radius?: number; color?: string };
  return (
    <div
      className={cn(
        "group/spotlight relative overflow-hidden rounded-2xl border border-fg/[0.08] bg-panel transition-colors duration-300 hover:border-fg/20",
        className,
      )}
      {...rest}
    >
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-px origin-left scale-x-0 bg-gradient-to-r from-transparent via-indigo-400 to-transparent transition-transform duration-700 ease-out group-hover/spotlight:scale-x-100"
      />
      <div className="relative z-10 transition-transform duration-300 ease-out group-hover/spotlight:-translate-y-0.5">{children}</div>
    </div>
  );
};
