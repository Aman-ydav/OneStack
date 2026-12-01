"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { BarChart3, Check, Copy, Link2, Pencil, Plus, Power, QrCode, Trash2, X } from "lucide-react";
import { Button, ConfirmButton, EmptyState, Input, LinkButton, LoadError, Select, Skeleton } from "@/components/ui";
import { deleteLink, listLinks, updateLink } from "@/lib/api";
import { copyText, notify } from "@/lib/notify";
import type { Link as LinkT } from "@/lib/types";
import { cn, formatDate } from "@/lib/utils";

function Row({ link, onChange, onDelete }: { link: LinkT; onChange: (l: LinkT) => void; onDelete: (id: string) => void }) {
  const [editing, setEditing] = useState(false);
  const [target, setTarget] = useState(link.target_url);
  const [title, setTitle] = useState(link.title);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  const act = async (fn: () => Promise<void>, failTitle: string) => {
    setBusy(true);
    try { await fn(); } catch (e) { notify.error(e, failTitle); } finally { setBusy(false); }
  };

  const expired = link.expires_at && new Date(link.expires_at) < new Date();

  return (
    <li className="rounded-2xl border border-fg/10 bg-bg p-5 transition-colors hover:border-fg/20">
      <div className="flex flex-wrap items-start gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="truncate font-medium text-fg">{link.title || link.short_url.replace(/^https?:\/\//, "")}</p>
            <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-medium", expired ? "bg-amber-500/15 text-warn" : link.is_active ? "bg-emerald-500/15 text-ok" : "bg-fg/10 text-muted")}>
              {expired ? "Expired" : link.is_active ? "Active" : "Paused"}
            </span>
          </div>
          <a href={link.short_url} target="_blank" rel="noreferrer" className="text-gradient-brand mt-0.5 block truncate text-sm">{link.short_url}</a>
          <p className="mt-0.5 truncate text-xs text-subtle">{link.target_url}</p>
        </div>
        <div className="text-right">
          <p className="text-2xl font-semibold tabular-nums text-fg">{link.click_count}</p>
          <p className="text-[11px] text-subtle">clicks</p>
        </div>
      </div>

      {editing && (
        <div className="mt-4 grid gap-3 border-t border-fg/10 pt-4 md:grid-cols-2">
          <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title" />
          <Input value={target} onChange={(e) => setTarget(e.target.value)} placeholder="Destination URL" />
          <div className="flex gap-2 md:col-span-2">
            <Button
              size="sm"
              loading={busy}
              onClick={() => act(async () => {
                if (!target.trim()) { notify.warning("Add a destination", "The link needs somewhere to go."); return; }
                onChange(await updateLink(link.id, { title, target_url: target }));
                setEditing(false);
                notify.success("Link updated");
              }, "Couldn't update the link")}
            >
              <Check className="h-3.5 w-3.5" /> Save
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setEditing(false)}><X className="h-3.5 w-3.5" /> Cancel</Button>
          </div>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-1.5 text-xs text-subtle">
        <span className="mr-auto">Created {formatDate(link.created_at)} - Expires {formatDate(link.expires_at)}</span>
        <Button
          size="sm"
          variant="ghost"
          aria-label="Copy short link"
          onClick={async () => { if (await copyText(link.short_url, "Short link copied")) { setCopied(true); setTimeout(() => setCopied(false), 1500); } }}
        >
          {copied ? <Check className="h-3.5 w-3.5 text-ok" /> : <Copy className="h-3.5 w-3.5" />}
        </Button>
        <LinkButton href={`/qr?url=${encodeURIComponent(link.short_url)}`} size="sm" variant="ghost" aria-label="Make QR code"><QrCode className="h-3.5 w-3.5" /></LinkButton>
        <LinkButton href={`/dashboard/links/${link.id}`} size="sm" variant="ghost"><BarChart3 className="h-3.5 w-3.5" /> Analytics</LinkButton>
        <Button size="sm" variant="ghost" aria-label="Edit link" onClick={() => setEditing((e) => !e)}><Pencil className="h-3.5 w-3.5" /></Button>
        <Button
          size="sm"
          variant="ghost"
          aria-label={link.is_active ? "Pause link" : "Resume link"}
          loading={busy}
          onClick={() => act(async () => {
            const next = await updateLink(link.id, { is_active: !link.is_active });
            onChange(next);
            notify.success(next.is_active ? "Link resumed" : "Link paused", next.is_active ? "It redirects again." : "Visitors will see a paused page.");
          }, "Couldn't change the link")}
        >
          <Power className="h-3.5 w-3.5" />
        </Button>
        <ConfirmButton
          aria-label="Delete link"
          confirmLabel="Delete?"
          onConfirm={() => act(async () => { await deleteLink(link.id); onDelete(link.id); notify.success("Link deleted", "Its short URL no longer works."); }, "Couldn't delete the link")}
        >
          <Trash2 className="h-3.5 w-3.5" />
        </ConfirmButton>
      </div>
    </li>
  );
}

export default function LinksPage() {
  const [links, setLinks] = useState<LinkT[] | null>(null);
  const [q, setQ] = useState("");
  const [ordering, setOrdering] = useState("-created_at");
  const [failed, setFailed] = useState(false);

  const load = useCallback(() => {
    setFailed(false);
    listLinks({ q, ordering }).then((r) => setLinks(r.results)).catch((e) => { setFailed(true); notify.error(e, "Couldn't load your links"); });
  }, [q, ordering]);

  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-fg sm:text-3xl">Links</h1>
          <p className="mt-1 text-sm text-subtle">Edit destinations, pause links and watch the clicks.</p>
        </div>
        <LinkButton href="/shorten" variant="primary"><Plus className="h-4 w-4" /> New link</LinkButton>
      </div>
      <div className="grid gap-3 sm:grid-cols-[1fr_220px]">
        <Input placeholder="Search links" aria-label="Search links" value={q} onChange={(e) => setQ(e.target.value)} />
        <Select value={ordering} aria-label="Sort links" onChange={(e) => setOrdering(e.target.value)}>
          <option value="-created_at">Newest first</option>
          <option value="-click_count">Most clicks</option>
        </Select>
      </div>
      {failed && <LoadError what="your links" onRetry={load} />}
      {!links && !failed && <Skeleton className="h-40" />}
      {links && links.length === 0 && (
        <EmptyState
          icon={<Link2 className="h-5 w-5" />}
          title={q ? "No links match that search" : "No saved links yet"}
          text={q ? "Try a different word, or clear the search." : "Links you create while signed in are saved here, with analytics."}
          action={!q ? <LinkButton href="/shorten" variant="primary">Shorten your first link</LinkButton> : undefined}
        />
      )}
      {links && links.length > 0 && (
        <ul className="grid gap-3 2xl:grid-cols-2">
          {links.map((l) => (
            <Row key={l.id} link={l} onChange={(n) => setLinks((arr) => arr!.map((x) => (x.id === n.id ? n : x)))} onDelete={(id) => setLinks((arr) => arr!.filter((x) => x.id !== id))} />
          ))}
        </ul>
      )}
      <p className="text-xs text-faint">Need to share a link as a code? <Link href="/qr" className="text-accent hover:underline">Open QR studio</Link></p>
    </div>
  );
}
