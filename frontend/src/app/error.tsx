"use client";

import { useEffect } from "react";
import { RotateCw } from "lucide-react";
import { Button, LinkButton } from "@/components/ui";
import { notify } from "@/lib/notify";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
    notify.error(new Error("We hit a snag loading this page."), "Something went wrong");
  }, [error]);
  return (
    <div className="grid min-h-[70vh] place-items-center px-6 text-center">
      <div>
        <p className="text-sm font-medium text-subtle">Error</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-fg">Something went wrong</h1>
        <p className="mx-auto mt-2 max-w-sm text-muted">An unexpected error happened. Your files are safe.{error.digest ? ` Reference: ${error.digest}.` : ""}</p>
        <div className="mt-8 flex justify-center gap-3">
          <Button onClick={reset}><RotateCw className="h-4 w-4" /> Try again</Button>
          <LinkButton href="/" variant="secondary">Go home</LinkButton>
        </div>
      </div>
    </div>
  );
}
