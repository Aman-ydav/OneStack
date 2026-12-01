"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { authEnabled, getSupabase } from "@/lib/supabase";
import { claimGuest, getMe } from "@/lib/api";
import type { Me } from "@/lib/types";
import { notify } from "@/lib/notify";

/** Map raw Supabase / Google sign-in errors to calm, actionable text. */
export function friendlyAuthError(raw: string | undefined | null): string {
  const m = (raw ?? "").toLowerCase();
  if (!m) return "Something went wrong. Please try again.";
  if (m.includes("provider is not enabled") || m.includes("unsupported provider")) return "Google sign-in isn't switched on for this site yet.";
  if (m.includes("access_denied") || m.includes("access denied")) return "You cancelled the Google sign-in. Try again whenever you're ready.";
  if (m.includes("redirect_uri_mismatch") || m.includes("redirect uri")) return "Google sign-in is set up with the wrong redirect address. The site owner needs to fix it.";
  if (m.includes("rate limit") || m.includes("for security purposes") || m.includes("too many")) return "Too many attempts. Wait a minute and try again.";
  if (m.includes("failed to fetch") || m.includes("network")) return "Can't reach the sign-in service. Check your connection and try again.";
  if (m.includes("code verifier") || m.includes("pkce") || m.includes("flow state")) return "The sign-in took too long or was opened in a different browser. Please start again.";
  return raw as string;
}

type AuthCtx = {
  user: User | null;
  session: Session | null;
  loading: boolean;
  authEnabled: boolean;
  me: Me | null;
  /** Starts Google sign-in. `next` is the page to open afterwards. Resolves with an error message, or null (the browser is leaving). */
  signInWithGoogle: (next?: string) => Promise<string | null>;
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
      signInWithGoogle: async (next = "/dashboard") => {
        const sb = getSupabase();
        if (!sb) return "Sign-in is not configured yet.";
        try {
          const { error } = await sb.auth.signInWithOAuth({
            provider: "google",
            options: { redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}` },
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
