"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2, TriangleAlert } from "lucide-react";
import { getSupabase } from "@/lib/supabase";
import { friendlyAuthError } from "@/components/AuthProvider";
import { notify } from "@/lib/notify";

/** Where Google (via Supabase) sends the browser back to. It finishes the sign-in, then moves on to `next`. */
function Callback() {
  const router = useRouter();
  const params = useSearchParams();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const rawNext = params.get("next") || "/dashboard";
    const next = rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/dashboard";

    // Errors can come back in the query string or in the hash.
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const raw = params.get("error_description") || hash.get("error_description") || params.get("error") || hash.get("error");
    if (raw) {
      setError(friendlyAuthError(raw.replace(/\+/g, " ")));
      return;
    }

    const sb = getSupabase();
    if (!sb) {
      setError("Sign-in is not configured on this site yet.");
      return;
    }
    let cancelled = false;
    // getSession() waits for the client to swap the one-time code in the URL for a real session.
    sb.auth.getSession().then(({ data, error: e }) => {
      if (cancelled) return;
      if (e || !data.session) {
        setError(friendlyAuthError(e?.message) || "We couldn't finish signing you in. Please try again.");
        return;
      }
      notify.success("You're signed in", data.session.user.email ?? undefined);
      router.replace(next);
    });
    return () => { cancelled = true; };
  }, [params, router]);

  if (error) {
    return (
      <div className="grid min-h-[60vh] place-items-center px-4">
        <div className="max-w-sm text-center">
          <TriangleAlert className="mx-auto h-8 w-8 text-warn" />
          <h1 className="mt-4 text-lg font-semibold text-fg">Sign-in didn&apos;t finish</h1>
          <p className="mt-2 text-sm text-muted">{error}</p>
          <Link href="/login" className="mt-6 inline-flex h-10 items-center rounded-full bg-fg px-5 text-sm font-medium text-on-fg">Try again</Link>
        </div>
      </div>
    );
  }
  return (
    <div className="grid min-h-[60vh] place-items-center text-muted">
      <div className="flex items-center gap-2.5 text-sm"><Loader2 className="h-4 w-4 animate-spin" /> Signing you in...</div>
    </div>
  );
}

export default function AuthCallbackPage() {
  return (
    <Suspense>
      <Callback />
    </Suspense>
  );
}
