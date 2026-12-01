"use client";

import { toast } from "sonner";
import { ApiError } from "./api";

/** Turn any thrown value into a calm, human message. Never shows stack traces or raw status text. */
export function describeError(e: unknown): { title: string; description?: string; code?: string } {
  if (e instanceof ApiError) {
    const server = e.message && !/^Request failed \(\d+\)$/.test(e.message) ? e.message : undefined;
    switch (true) {
      case e.status === 0:
        return { title: "Can't reach OneStack", description: "Check your connection and make sure the server is running, then try again.", code: "network" };
      case e.status === 401:
        return { title: "Sign in required", description: server && e.code === "invalid_token" ? server : "Create a free account to use this. Your guest work is kept when you sign in.", code: "auth" };
      case e.status === 403:
        return { title: "Not allowed", description: server ?? "You don't have access to that." };
      case e.status === 404:
        return { title: "Not found", description: server ?? "That item doesn't exist any more." };
      case e.status === 409:
        return { title: server ?? "That's already taken", description: undefined };
      case e.status === 413:
        return { title: "File too large", description: server ?? "Try a smaller file." };
      case e.status === 415:
        return { title: "Unsupported file type", description: server ?? "Check the accepted formats for this tool." };
      case e.status === 422:
        return { title: "We couldn't process that file", description: server ?? "It may be corrupt, encrypted or in an unsupported variant." };
      case e.status === 429:
        return { title: "Slow down a little", description: "Too many requests in a short time. Try again in a minute." };
      case e.status >= 500:
        return { title: "Something went wrong on our side", description: "It's not you. Please try again in a moment.", code: "server" };
      default:
        return { title: server ?? "Something went wrong", description: undefined };
    }
  }
  if (e instanceof Error && e.message) return { title: "Something went wrong", description: e.message };
  return { title: "Something went wrong", description: "Please try again." };
}

const goLogin = () => {
  if (typeof window !== "undefined") window.location.href = `/login?next=${encodeURIComponent(window.location.pathname)}`;
};

export const notify = {
  success: (title: string, description?: string) => toast.success(title, { description }),
  info: (title: string, description?: string) => toast(title, { description }),
  warning: (title: string, description?: string) => toast.warning(title, { description }),
  /** Show a failure. Dedupes identical errors and offers Sign in on 401. */
  error(e: unknown, fallbackTitle?: string) {
    const d = describeError(e);
    const title = fallbackTitle && d.code !== "network" && d.code !== "server" && d.code !== "auth" ? fallbackTitle : d.title;
    const description = fallbackTitle && title === fallbackTitle ? (d.description ?? d.title) : d.description;
    return toast.error(title, {
      id: `err:${title}:${description ?? ""}`,
      description,
      action: d.code === "auth" ? { label: "Sign in", onClick: goLogin } : undefined,
      duration: 6000,
    });
  },
  /** Track a promise: loading, then success or a mapped error. Returns the promise result. */
  async promise<T>(p: Promise<T>, msgs: { loading: string; success: string | ((v: T) => string) }): Promise<T> {
    const id = toast.loading(msgs.loading);
    try {
      const v = await p;
      toast.success(typeof msgs.success === "function" ? msgs.success(v) : msgs.success, { id });
      return v;
    } catch (e) {
      toast.dismiss(id);
      notify.error(e);
      throw e;
    }
  },
  copied: (what = "Copied to clipboard") => toast.success(what, { duration: 1800 }),
  dismiss: (id?: string | number) => toast.dismiss(id),
};

/** Copy text and toast the outcome (clipboard can be blocked on http or in iframes). */
export async function copyText(text: string, what = "Copied to clipboard") {
  try {
    await navigator.clipboard.writeText(text);
    notify.copied(what);
    return true;
  } catch {
    notify.error(new Error("Your browser blocked copying. Select the text and copy it manually."));
    return false;
  }
}
