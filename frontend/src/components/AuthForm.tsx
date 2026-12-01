"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Info, MailCheck } from "lucide-react";
import { Button, Field, Input } from "@/components/ui";
import { useAuth } from "@/components/AuthProvider";
import { notify } from "@/lib/notify";

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const { user, authEnabled, signIn, signUp, signInWithGoogle } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const rawNext = params.get("next") || "/dashboard";
  const next = rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/dashboard";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [fieldError, setFieldError] = useState<{ email?: string; password?: string }>({});
  const [confirm, setConfirm] = useState(false);

  useEffect(() => {
    if (user) router.replace(next);
  }, [user, next, router]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: typeof fieldError = {};
    if (!/^\S+@\S+\.\S+$/.test(email)) errs.email = "Enter a valid email address.";
    if (mode === "signup" && password.length < 6) errs.password = "Use at least 6 characters.";
    if (mode === "login" && !password) errs.password = "Enter your password.";
    setFieldError(errs);
    if (Object.keys(errs).length) return;

    setBusy(true);
    if (mode === "login") {
      const err = await signIn(email, password);
      if (err) notify.error(new Error(err), "Couldn't sign you in");
      else notify.success("Welcome back", "You're signed in.");
    } else {
      const res = await signUp(email, password);
      if (res.error) notify.error(new Error(res.error), "Couldn't create your account");
      else if (res.needsConfirm) {
        setConfirm(true);
        notify.success("Check your inbox", `We sent a confirmation link to ${email}.`);
      } else notify.success("Account created", "Welcome to OneStack.");
    }
    setBusy(false);
  };

  return (
    <div className="grid min-h-[calc(100vh-4rem)] place-items-center px-4 py-16">
      <div className="w-full max-w-md rounded-3xl border border-fg/10 bg-bg p-7 sm:p-9">
        {confirm ? (
          <div className="grid justify-items-center gap-3 py-4 text-center">
            <MailCheck className="h-8 w-8 text-ok" />
            <h1 className="text-lg font-semibold text-fg">Check your inbox</h1>
            <p className="text-sm text-muted">We sent a confirmation link to {email}. Open it to finish creating your account.</p>
          </div>
        ) : (
          <>
            <h1 className="text-2xl font-semibold tracking-tight text-fg">{mode === "login" ? "Welcome back" : "Create your account"}</h1>
            <p className="mt-1.5 text-sm text-muted">
              {mode === "login" ? "Sign in to see your links, QR codes and files." : "Keep your links, QR codes and processed files in one dashboard."}
            </p>
            {!authEnabled && (
              <div className="mt-4 flex gap-2.5 rounded-xl border border-fg/10 bg-panel px-3.5 py-3 text-sm text-muted">
                <Info className="mt-0.5 h-4 w-4 flex-none text-subtle" />
                Accounts are not configured on this deployment. Every tool still works as a guest.
              </div>
            )}
            <form onSubmit={submit} noValidate className="mt-6 grid gap-4">
              <Field label="Email" error={fieldError.email}>
                <Input type="email" autoComplete="email" value={email} aria-invalid={!!fieldError.email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
              </Field>
              <Field label="Password" error={fieldError.password}>
                <Input type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} value={password} aria-invalid={!!fieldError.password} onChange={(e) => setPassword(e.target.value)} />
              </Field>
              <Button type="submit" loading={busy} disabled={!authEnabled} size="lg">{mode === "login" ? "Sign in" : "Create account"}</Button>
            </form>
            <div className="my-5 flex items-center gap-3 text-xs text-faint"><span className="h-px flex-1 bg-fg/10" />or<span className="h-px flex-1 bg-fg/10" /></div>
            <Button
              variant="secondary"
              className="w-full"
              disabled={!authEnabled}
              onClick={async () => {
                const e = await signInWithGoogle();
                if (e) notify.error(new Error(e), "Couldn't start Google sign-in");
              }}
            >
              Continue with Google
            </Button>
          </>
        )}
        <p className="mt-6 text-center text-sm text-subtle">
          {mode === "login" ? (
            <>New here? <Link href={`/signup?next=${encodeURIComponent(next)}`} className="font-medium text-fg underline underline-offset-4">Create an account</Link></>
          ) : (
            <>Already have one? <Link href={`/login?next=${encodeURIComponent(next)}`} className="font-medium text-fg underline underline-offset-4">Sign in</Link></>
          )}
        </p>
        <p className="mt-3 text-center text-xs text-faint">Or <Link href="/tools" className="hover:text-fg2">keep using OneStack as a guest</Link>.</p>
      </div>
    </div>
  );
}
