"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

/** Pill links between sibling tool pages (e.g. image convert / resize / compress). */
export function ToolSwitcher({ items }: { items: { href: string; label: string }[] }) {
  const pathname = usePathname();
  return (
    <nav className="no-scrollbar mb-6 inline-flex max-w-full gap-1 overflow-x-auto rounded-full border border-fg/10 bg-panel p-1">
      {items.map((i) => (
        <Link
          key={i.href}
          href={i.href}
          className={cn(
            "flex-none rounded-full px-4 py-2 text-[13px] font-medium transition",
            pathname === i.href ? "bg-fg text-on-fg" : "text-muted hover:text-fg",
          )}
        >
          {i.label}
        </Link>
      ))}
    </nav>
  );
}

export const IMAGE_NAV = [
  { href: "/image/convert", label: "Convert" },
  { href: "/image/resize", label: "Resize" },
  { href: "/image/compress", label: "Compress" },
];
