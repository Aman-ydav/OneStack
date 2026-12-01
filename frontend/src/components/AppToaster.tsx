"use client";

import { useEffect } from "react";
import { Toaster } from "sonner";
import { useTheme } from "@/components/ThemeProvider";
import { ApiError } from "@/lib/api";
import { notify } from "@/lib/notify";

/** Toasts for the whole app, themed with the site tokens, plus a net for errors nobody caught. */
export function AppToaster() {
  const { theme } = useTheme();

  useEffect(() => {
    const onRejection = (ev: PromiseRejectionEvent) => {
      if (ev.reason instanceof ApiError) {
        ev.preventDefault();
        notify.error(ev.reason);
      }
    };
    window.addEventListener("unhandledrejection", onRejection);
    return () => window.removeEventListener("unhandledrejection", onRejection);
  }, []);

  return (
    <Toaster
      theme={theme}
      position="bottom-right"
      closeButton
      richColors
      gap={10}
      toastOptions={{
        style: {
          background: "var(--c-panel)",
          color: "var(--c-fg)",
          border: "1px solid var(--c-line)",
          borderRadius: "14px",
          fontFamily: "var(--font-geist-sans), system-ui, sans-serif",
        },
      }}
    />
  );
}
