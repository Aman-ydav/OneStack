"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { Check, Copy, Link2, QrCode, Zap } from "lucide-react";
import { SignInNudge } from "@/components/ToolResult";
import { Button, Field, Input, Panel } from "@/components/ui";
import { aliasAvailable, createLink } from "@/lib/api";
import { copyText, notify } from "@/lib/notify";
import type { Link as LinkT } from "@/lib/types";
import { useAuth } from "@/components/AuthProvider";
import { formatDate } from "@/lib/utils";

export function ShortenTool() {
  const { user } = useAuth();
  const [url, setUrl] = useState("");
  const [alias, setAlias] = useState("");
  const [title, setTitle] = useState("");
  const [expires, setExpires] = useState("");
  const [aliasState, setAliasState] = useState<{ ok: boolean; msg?: string } | null>(null);
  const [urlError, setUrlError] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);
  const [link, setLink] = useState<LinkT | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (alias.length < 3) { setAliasState(null); return; }
    const t = setTimeout(() => {
      aliasAvailable(alias).then((r) => setAliasState({ ok: r.available, msg: r.reason })).catch(() => setAliasState(null));
    }, 350);
    return () => clearTimeout(t);
  }, [alias]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setUrlError(undefined);
    let target = url.trim();
    if (!target) { setUrlError("Paste a link to shorten."); return; }
    if (!/^https?:\/\//i.test(target)) target = `https://${target}`;
    if (aliasState && !aliasState.ok) { notify.warning("Pick another alias", aliasState.msg || "That alias is already taken."); return; }
    if (expires && new Date(expires).getTime() <= Date.now()) { notify.warning("Check the expiry", "The expiry date has to be in the future."); return; }
    setBusy(true);
    try {
      const res = await createLink({
        target_url: target,
        alias: alias || undefined,
        title: title || undefined,
        expires_at: expires ? new Date(expires).toISOString() : undefined,
      });
      setLink(res);
      setCopied(false);
      notify.success("Short link created", res.short_url.replace(/^https?:\/\//, ""));
    } catch (err) {
      notify.error(err, "Couldn't create the link");
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    if (!link) return;
    if (await copyText(link.short_url, "Short link copied")) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  return (
    <>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Panel className="p-6 sm:p-8">
          <form onSubmit={submit} noValidate className="grid gap-5">
            <Field label="Long URL" error={urlError}>
              <Input type="text" inputMode="url" placeholder="https://example.com/a/very/long/link" value={url} onChange={(e) => setUrl(e.target.value)} autoFocus aria-invalid={!!urlError} className="h-14 text-base" />
            </Field>
            <div className="grid gap-5 md:grid-cols-3">
              <Field label="Custom alias" error={aliasState && !aliasState.ok ? aliasState.msg || "Already taken" : undefined} hint={aliasState?.ok ? "Available" : "Optional. 3-32 letters, numbers, - or _"}>
                <Input placeholder="my-launch" value={alias} maxLength={32} onChange={(e) => setAlias(e.target.value.replace(/[^A-Za-z0-9_-]/g, ""))} aria-invalid={aliasState ? !aliasState.ok : undefined} />
              </Field>
              <Field label="Expires on" hint="Optional">
                <Input type="datetime-local" value={expires} onChange={(e) => setExpires(e.target.value)} />
              </Field>
              <Field label="Title" hint="Optional label for your dashboard">
                <Input placeholder="Spring campaign" value={title} onChange={(e) => setTitle(e.target.value)} />
              </Field>
            </div>
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs text-subtle">No account needed.</p>
              <Button type="submit" size="lg" loading={busy} className="rounded-full px-8"><Zap className="h-4 w-4" /> Shorten link</Button>
            </div>
          </form>
        </Panel>

        <div className="grid content-start gap-4">
          {link ? (
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="grid gap-4">
              <Panel className="grid gap-4 p-6 sm:p-8">
                <p className="text-xs font-medium uppercase tracking-[0.14em] text-subtle">Your short link</p>
                <a href={link.short_url} target="_blank" rel="noreferrer" className="text-gradient-brand break-all text-2xl font-semibold sm:text-3xl">
                  {link.short_url}
                </a>
                <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-subtle">
                  <span className="min-w-0 max-w-full truncate">to {link.target_url}</span>
                  <span>Expires {formatDate(link.expires_at)}</span>
                </div>
                <div className="flex flex-wrap gap-2 border-t border-fg/10 pt-4">
                  <Button variant="primary" onClick={copy}>
                    {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                    {copied ? "Copied" : "Copy link"}
                  </Button>
                  <Link
                    href={`/qr?url=${encodeURIComponent(link.short_url)}`}
                    className="inline-flex h-10 items-center gap-2 rounded-xl border border-fg/10 bg-bg px-4 text-sm font-medium text-fg transition hover:border-fg/25 hover:bg-fg/5"
                  >
                    <QrCode className="h-4 w-4" /> Make a QR code
                  </Link>
                  {user && (
                    <Link href={`/dashboard/links/${link.id}`} className="inline-flex h-10 items-center rounded-xl px-3 text-sm font-medium text-accent hover:underline">
                      View analytics
                    </Link>
                  )}
                </div>
              </Panel>
              {!user && <SignInNudge what="this link" note="Edit it later and see who clicks." />}
            </motion.div>
          ) : (
            <div className="rounded-2xl border border-dashed border-fg/15 bg-panel p-8 text-center">
              <span className="mx-auto grid h-12 w-12 place-items-center rounded-2xl border border-fg/10 bg-bg text-muted"><Link2 className="h-5 w-5" /></span>
              <p className="mt-4 font-medium text-fg">Your short link appears here</p>
              <p className="mx-auto mt-1 max-w-xs text-sm text-subtle">Paste a long URL on the left, add an alias if you like, and hit shorten.</p>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
