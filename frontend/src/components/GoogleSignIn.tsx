"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Info, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui";
import { useAuth } from "@/components/AuthProvider";
import { notify } from "@/lib/notify";

/** The standard multi-colour Google "G" mark. */
function GoogleG() {
  return (
    <svg viewBox="0 0 48 48" className="h-5 w-5" aria-hidden>
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

/** Google is the only way to sign in. There is no email or password anywhere. */
export function GoogleSignIn() {
  const { user, authEnabled, signInWithGoogle } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const rawNext = params.get("next") || "/dashboard";
  const next = rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/dashboard";
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (user) router.replace(next);
  }, [user, next, router]);

  const go = async () => {
    setBusy(true);
    const err = await signInWithGoogle(next);
    // On success the browser leaves for Google, so we only get here when something failed.
    if (err) {
      notify.error(new Error(err), "Couldn't start Google sign-in");
      setBusy(false);
    }
  };

  return (
    <div className="grid min-h-[calc(100vh-4rem)] place-items-center px-4 py-16">
      <div className="w-full max-w-md rounded-3xl border border-fg/10 bg-bg p-7 sm:p-9">
        <h1 className="text-2xl font-semibold tracking-tight text-fg">Sign in to OneStack</h1>
        <p className="mt-1.5 text-sm text-muted">
          Keep your links, QR codes and processed files in one dashboard. New here? The same button creates your account.
        </p>

        {!authEnabled && (
          <div className="mt-4 flex gap-2.5 rounded-xl border border-fg/10 bg-panel px-3.5 py-3 text-sm text-muted">
            <Info className="mt-0.5 h-4 w-4 flex-none text-subtle" />
            Accounts are not configured on this deployment. Every tool still works as a guest.
          </div>
        )}

        <Button variant="secondary" size="lg" className="mt-6 w-full gap-3" loading={busy} disabled={!authEnabled} onClick={go}>
          <GoogleG /> Continue with Google
        </Button>

        <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-subtle">
          <ShieldCheck className="mt-0.5 h-3.5 w-3.5 flex-none text-accent" />
          There is no password to remember. We only receive your name, email address and profile picture from Google.
        </p>

        <p className="mt-6 text-center text-xs text-faint">
          Or <Link href="/tools" className="hover:text-fg2">keep using OneStack as a guest</Link>. Every tool works without an account.
        </p>
      </div>
    </div>
  );
}
