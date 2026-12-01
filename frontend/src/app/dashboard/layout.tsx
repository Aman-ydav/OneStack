"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FolderOpen, LayoutDashboard, Link2, LogOut, QrCode } from "lucide-react";
import { RequireAuth } from "@/components/RequireAuth";
import { useAuth } from "@/components/AuthProvider";
import { GUTTER } from "@/components/PageShell";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/links", label: "Links", icon: Link2 },
  { href: "/dashboard/qr", label: "QR codes", icon: QrCode },
  { href: "/dashboard/files", label: "Files", icon: FolderOpen },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, signOut } = useAuth();
  return (
    <RequireAuth>
      <div className={cn("grid min-h-[calc(100vh-4rem)] gap-8 pb-16 pt-8 md:grid-cols-[220px_minmax(0,1fr)] md:pt-10", GUTTER)}>
        <aside className="md:sticky md:top-24 md:self-start">
          <nav aria-label="Dashboard" className="no-scrollbar flex gap-1 overflow-x-auto md:grid">
            {NAV.map((n) => {
              const active = n.href === "/dashboard" ? pathname === n.href : pathname.startsWith(n.href);
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "group flex flex-none items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium transition",
                    active ? "bg-fg text-on-fg" : "text-muted hover:bg-fg/5 hover:text-fg",
                  )}
                >
                  <n.icon className="h-4 w-4 transition-transform duration-300 group-hover:scale-110" /> {n.label}
                </Link>
              );
            })}
          </nav>
          <div className="mt-6 hidden border-t border-fg/10 pt-4 md:block">
            <p className="truncate text-xs text-subtle">{user?.email}</p>
            <button onClick={() => signOut()} className="mt-2 flex items-center gap-2 text-xs font-medium text-muted transition hover:text-fg">
              <LogOut className="h-3.5 w-3.5" /> Sign out
            </button>
          </div>
        </aside>
        <div className="min-w-0">{children}</div>
      </div>
    </RequireAuth>
  );
}
