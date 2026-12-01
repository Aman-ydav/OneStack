"use client";

import { useCallback, useEffect, useState } from "react";
import { Download, Plus, QrCode, Trash2 } from "lucide-react";
import { ConfirmButton, EmptyState, LinkButton, LoadError, Skeleton } from "@/components/ui";
import { deleteQr, listQr } from "@/lib/api";
import { notify } from "@/lib/notify";
import type { Qr } from "@/lib/types";
import { formatDate } from "@/lib/utils";

export default function QrListPage() {
  const [items, setItems] = useState<Qr[] | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(() => {
    setFailed(false);
    listQr().then((r) => setItems(r.results)).catch((e) => { setFailed(true); notify.error(e, "Couldn't load your QR codes"); });
  }, []);
  useEffect(load, [load]);

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-fg sm:text-3xl">QR codes</h1>
          <p className="mt-1 text-sm text-subtle">Saved codes you can download again any time.</p>
        </div>
        <LinkButton href="/qr" variant="primary"><Plus className="h-4 w-4" /> New QR code</LinkButton>
      </div>
      {failed && <LoadError what="your QR codes" onRetry={load} />}
      {!items && !failed && <Skeleton className="h-40" />}
      {items && items.length === 0 && (
        <EmptyState
          icon={<QrCode className="h-5 w-5" />}
          title="No saved QR codes yet"
          text="Design one in the studio and hit Save to keep it here."
          action={<LinkButton href="/qr" variant="primary">Open QR studio</LinkButton>}
        />
      )}
      {items && items.length > 0 && (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
          {items.map((q) => (
            <li key={q.id} className="grid gap-3 rounded-2xl border border-fg/10 bg-bg p-4 transition-transform duration-300 hover:-translate-y-0.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={q.png_url || q.image_data_url} alt={q.label || "QR code"} className="aspect-square w-full rounded-xl border border-fg/10 bg-white object-contain p-2" />
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-fg">{q.label || q.kind.toUpperCase()}</p>
                <p className="truncate text-xs text-subtle">{q.content}</p>
                <p className="mt-0.5 text-[11px] text-faint">{formatDate(q.created_at)}</p>
              </div>
              <div className="flex gap-2">
                <a
                  href={q.png_url || q.image_data_url}
                  download={`qr-${q.kind}.png`}
                  onClick={() => notify.success("PNG downloaded", `qr-${q.kind}.png`)}
                  className="inline-flex h-8 flex-1 items-center justify-center gap-1.5 rounded-xl bg-fg text-xs font-medium text-on-fg transition hover:bg-fg/85"
                >
                  <Download className="h-3.5 w-3.5" /> PNG
                </a>
                <ConfirmButton
                  aria-label="Delete QR code"
                  confirmLabel="Delete?"
                  onConfirm={async () => {
                    if (!q.id) return;
                    try {
                      await deleteQr(q.id);
                      setItems((arr) => arr!.filter((x) => x.id !== q.id));
                      notify.success("QR code deleted");
                    } catch (e) {
                      notify.error(e, "Couldn't delete the QR code");
                    }
                  }}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </ConfirmButton>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
