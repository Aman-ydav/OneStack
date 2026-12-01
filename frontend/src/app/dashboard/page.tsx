"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Activity, FolderOpen, Link2, QrCode, TrendingDown } from "lucide-react";
import { ClicksChart } from "@/components/ClicksChart";
import { FileCard } from "@/components/ToolResult";
import { LinkButton, LoadError, Panel, Skeleton } from "@/components/ui";
import { getDashboard } from "@/lib/api";
import { notify } from "@/lib/notify";
import type { Dashboard } from "@/lib/types";
import { formatBytes } from "@/lib/utils";

function Stat({ icon, label, value, sub }: { icon: React.ReactNode; label: string; value: string | number; sub?: string }) {
  return (
    <div className="group rounded-2xl border border-fg/10 bg-bg p-5 transition-transform duration-300 hover:-translate-y-0.5">
      <div className="flex items-center gap-2 text-xs font-medium text-subtle">{icon}{label}</div>
      <p className="mt-3 text-3xl font-semibold tracking-tight text-fg tabular-nums">{value}</p>
      {sub && <p className="mt-0.5 text-xs text-subtle">{sub}</p>}
    </div>
  );
}

export default function DashboardHome() {
  const [d, setD] = useState<Dashboard | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(() => {
    setFailed(false);
    getDashboard().then(setD).catch((e) => { setFailed(true); notify.error(e, "Couldn't load your dashboard"); });
  }, []);
  useEffect(load, [load]);

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-fg sm:text-3xl">Dashboard</h1>
        <p className="mt-1 text-sm text-subtle">Everything you saved, in one place.</p>
      </div>
      {failed && <LoadError what="your dashboard" onRetry={load} />}
      {!d && !failed && <Skeleton className="h-64" />}
      {d && (
        <>
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            <Stat icon={<Link2 className="h-3.5 w-3.5" />} label="Links" value={d.links.total} sub={`${d.links.active} active`} />
            <Stat icon={<Activity className="h-3.5 w-3.5" />} label="Total clicks" value={d.links.clicks_total} />
            <Stat icon={<QrCode className="h-3.5 w-3.5" />} label="QR codes" value={d.qr.total} />
            <Stat icon={<FolderOpen className="h-3.5 w-3.5" />} label="Files" value={d.files.total} sub={formatBytes(d.files.storage_bytes)} />
          </div>

          <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
            <Panel>
              <p className="mb-3 text-sm font-medium text-fg">Clicks, last 30 days</p>
              <ClicksChart data={d.clicks_by_day} />
            </Panel>
            <Panel className="grid content-start gap-5">
              <p className="text-sm font-medium text-fg">This month</p>
              <div>
                <p className="text-xs text-subtle">Files processed</p>
                <p className="text-2xl font-semibold text-fg tabular-nums">{d.usage.files_this_month}</p>
              </div>
              <div>
                <p className="flex items-center gap-1.5 text-xs text-subtle"><TrendingDown className="h-3.5 w-3.5" /> Space saved</p>
                <p className="text-2xl font-semibold text-ok">{formatBytes(d.usage.bytes_saved)}</p>
              </div>
            </Panel>
          </div>

          <div className="grid gap-4 xl:grid-cols-2">
            <Panel>
              <div className="mb-3 flex items-center justify-between">
                <p className="text-sm font-medium text-fg">Top links</p>
                <Link href="/dashboard/links" className="text-xs font-medium text-accent hover:underline">All links</Link>
              </div>
              {d.top_links.length === 0 ? (
                <div className="grid justify-items-start gap-3 py-2">
                  <p className="text-sm text-subtle">No links yet. Short links you create while signed in show up here.</p>
                  <LinkButton href="/shorten" size="sm" variant="primary">Shorten a link</LinkButton>
                </div>
              ) : (
                <ul className="grid gap-1">
                  {d.top_links.map((l) => (
                    <li key={l.id}>
                      <Link href={`/dashboard/links/${l.id}`} className="flex items-center justify-between gap-3 rounded-lg px-2 py-2 transition hover:bg-fg/5">
                        <span className="min-w-0">
                          <span className="block truncate text-sm text-fg">{l.title || l.short_url.replace(/^https?:\/\//, "")}</span>
                          <span className="block truncate text-xs text-subtle">{l.target_url}</span>
                        </span>
                        <span className="text-sm tabular-nums text-fg2">{l.click_count}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
            <Panel>
              <div className="mb-3 flex items-center justify-between">
                <p className="text-sm font-medium text-fg">Recent files</p>
                <Link href="/dashboard/files" className="text-xs font-medium text-accent hover:underline">All files</Link>
              </div>
              {d.recent_files.length === 0 ? (
                <div className="grid justify-items-start gap-3 py-2">
                  <p className="text-sm text-subtle">Nothing processed yet.</p>
                  <LinkButton href="/tools" size="sm" variant="primary">Browse tools</LinkButton>
                </div>
              ) : (
                <div className="grid gap-2">{d.recent_files.slice(0, 4).map((f) => <FileCard key={f.id} file={f} />)}</div>
              )}
            </Panel>
          </div>

          {d.recent_qr.length > 0 && (
            <Panel>
              <div className="mb-3 flex items-center justify-between">
                <p className="text-sm font-medium text-fg">Recent QR codes</p>
                <Link href="/dashboard/qr" className="text-xs font-medium text-accent hover:underline">All QR codes</Link>
              </div>
              <div className="flex gap-3 overflow-x-auto">
                {d.recent_qr.map((q) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={q.id} src={q.png_url || q.image_data_url} alt={q.label || "QR code"} className="h-28 w-28 flex-none rounded-lg border border-fg/10 bg-white object-contain p-1.5" />
                ))}
              </div>
            </Panel>
          )}
        </>
      )}
    </div>
  );
}
