"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { authEnabled, getSupabase } from "@/lib/supabase";
import { claimGuest, getMe } from "@/lib/api";
import type { Me } from "@/lib/types";
import { notify } from "@/lib/notify";

/** Map raw Supabase auth errors to calm, actionable text. */
export function friendlyAuthError(raw: string | undefined | null): string {
  const m = (raw ?? "").toLowerCase();
  if (!m) return "Something went wrong. Please try again.";
  if (m.includes("invalid login credentials")) return "That email and password don't match. Check them and try again.";
  if (m.includes("email not confirmed")) return "Confirm your email first. We sent you a link when you signed up.";
  if (m.includes("already registered") || m.includes("already been registered")) return "An account with that email already exists. Try signing in instead.";
  if (m.includes("password should be") || m.includes("weak password")) return "Choose a stronger password (at least 6 characters).";
  if (m.includes("rate limit") || m.includes("for security purposes") || m.includes("too many")) return "Too many attempts. Wait a minute and try again.";
  if (m.includes("failed to fetch") || m.includes("network")) return "Can't reach the sign-in service. Check your connection and try again.";
  if (m.includes("invalid email") || m.includes("unable to validate email")) return "That email address doesn't look right.";
  if (m.includes("provider is not enabled") || m.includes("unsupported provider")) return "Google sign-in isn't switched on for this site yet.";
  return raw as string;
}

type AuthCtx = {
  user: User | null;
  session: Session | null;
  loading: boolean;
  authEnabled: boolean;
  me: Me | null;
  signIn: (email: string, password: string) => Promise<string | null>;
  signUp: (email: string, password: string) => Promise<{ error: string | null; needsConfirm: boolean }>;
  signInWithGoogle: () => Promise<string | null>;
  signOut: () => Promise<void>;
};

const Ctx = createContext<AuthCtx | null>(null);

export function useAuth() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAuth must be used inside AuthProvider");
  return v;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(authEnabled);
  const [me, setMe] = useState<Me | null>(null);
  const claimed = useRef<string | null>(null);

  const refreshMe = useCallback(() => {
    getMe().then(setMe).catch(() => setMe(null));
  }, []);

  useEffect(() => {
    const sb = getSupabase();
    if (!sb) {
      refreshMe();
      return;
    }
    sb.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    const { data: sub } = sb.auth.onAuthStateChange((_evt, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, [refreshMe]);

  // After login: refresh /me and claim guest data once per user.
  useEffect(() => {
    if (loading) return;
    refreshMe();
    const uid = session?.user.id;
    if (uid && claimed.current !== uid) {
      claimed.current = uid;
      const key = `onestack_claimed_${uid}`;
      let done = false;
      try { done = window.localStorage.getItem(key) === "1"; } catch { /* ignore */ }
      if (!done) {
        claimGuest()
          .then((r) => {
            try { window.localStorage.setItem(key, "1"); } catch { /* ignore */ }
            const moved = (r?.links ?? 0) + (r?.qr ?? 0) + (r?.files ?? 0);
            if (moved > 0) notify.success(`Moved ${moved} ${moved === 1 ? "item" : "items"} to your account`, "Your guest links, QR codes and files are now saved.");
          })
          .catch(() => { /* non-fatal: it retries next visit */ });
      }
    }
  }, [session?.user.id, loading, refreshMe]);

  const value = useMemo<AuthCtx>(
    () => ({
      user: session?.user ?? null,
      session,
      loading,
      authEnabled,
      me,
      signIn: async (email, password) => {
        const sb = getSupabase();
        if (!sb) return "Sign-in is not configured yet.";
        try {
          const { error } = await sb.auth.signInWithPassword({ email, password });
          return error ? friendlyAuthError(error.message) : null;
        } catch (e) {
          return friendlyAuthError((e as Error).message);
        }
      },
      signUp: async (email, password) => {
        const sb = getSupabase();
        if (!sb) return { error: "Sign-up is not configured yet.", needsConfirm: false };
        try {
          const { data, error } = await sb.auth.signUp({
            email,
            password,
            options: { emailRedirectTo: typeof window !== "undefined" ? `${window.location.origin}/dashboard` : undefined },
          });
          return { error: error ? friendlyAuthError(error.message) : null, needsConfirm: !error && !data.session };
        } catch (e) {
          return { error: friendlyAuthError((e as Error).message), needsConfirm: false };
        }
      },
      signInWithGoogle: async () => {
        const sb = getSupabase();
        if (!sb) return "Sign-in is not configured yet.";
        try {
          const { error } = await sb.auth.signInWithOAuth({
            provider: "google",
            options: { redirectTo: `${window.location.origin}/dashboard` },
          });
          return error ? friendlyAuthError(error.message) : null;
        } catch (e) {
          return friendlyAuthError((e as Error).message);
        }
      },
      signOut: async () => {
        try {
          await getSupabase()?.auth.signOut();
          setSession(null);
          notify.success("Signed out", "See you soon. Your guest tools still work.");
        } catch (e) {
          notify.error(e, "Couldn't sign out");
        }
      },
    }),
    [session, loading, me],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
