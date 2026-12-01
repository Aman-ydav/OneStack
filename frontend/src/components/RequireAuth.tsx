"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { LinkButton } from "@/components/ui";

/** Gate for dashboard routes: redirects guests to /login?next=... */
export function RequireAuth({ children }: { children: React.ReactNode }) {
  const { user, loading, authEnabled } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (authEnabled && !loading && !user) router.replace(`/login?next=${encodeURIComponent(pathname)}`);
  }, [authEnabled, loading, user, router, pathname]);

  if (!authEnabled) {
    return (
      <div className="mx-auto max-w-md pt-32 text-center">
        <h1 className="text-xl font-semibold text-fg">Accounts are not configured</h1>
        <p className="mt-2 text-sm text-muted">
          Add your Supabase keys to <code className="text-accent">.env.local</code> to turn on sign-in and the dashboard.
          Every tool still works as a guest.
        </p>
        <LinkButton href="/tools" variant="primary" className="mt-6">Open tools</LinkButton>
      </div>
    );
  }
  if (loading || !user) {
    return (
      <div className="grid min-h-[60vh] place-items-center pt-32 text-subtle">
        <Loader2 className="h-5 w-5 animate-spin" />
      </div>
    );
  }
  return <>{children}</>;
}
