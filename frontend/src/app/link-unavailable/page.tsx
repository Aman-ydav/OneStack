import { Unlink } from "lucide-react";
import { LinkButton } from "@/components/ui";

export const metadata = { title: "Link unavailable" };

const COPY: Record<string, { title: string; text: string }> = {
  expired: { title: "This link has expired", text: "The owner set an expiry date and it has passed." },
  disabled: { title: "This link is paused", text: "The owner has switched this link off for now." },
  missing: { title: "We cannot find that link", text: "It may have been deleted, or the address has a typo." },
};

export default async function LinkUnavailable({ searchParams }: { searchParams: Promise<{ reason?: string }> }) {
  const { reason } = await searchParams;
  const c = COPY[reason ?? "missing"] ?? COPY.missing;
  return (
    <div className="grid min-h-[70vh] place-items-center px-6">
      <div className="max-w-md text-center">
        <div className="mx-auto mb-6 grid h-14 w-14 place-items-center rounded-2xl border border-fg/10 bg-panel">
          <Unlink className="h-6 w-6 text-muted" />
        </div>
        <h1 className="text-3xl font-semibold tracking-tight text-fg">{c.title}</h1>
        <p className="mt-3 text-muted">{c.text}</p>
        <div className="mt-8 flex justify-center gap-3">
          <LinkButton href="/" variant="secondary">Go home</LinkButton>
          <LinkButton href="/shorten" variant="primary">Shorten your own</LinkButton>
        </div>
      </div>
    </div>
  );
}
