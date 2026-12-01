"use client";

import { use, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Breakdown, ClicksChart } from "@/components/ClicksChart";
import { LoadError, Panel, Select, Skeleton } from "@/components/ui";
import { notify } from "@/lib/notify";
import { linkAnalytics } from "@/lib/api";
import type { LinkAnalytics } from "@/lib/types";
import { timeAgo } from "@/lib/utils";

export default function LinkAnalyticsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [days, setDays] = useState(30);
  const [a, setA] = useState<LinkAnalytics | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(() => {
    setA(null);
    setFailed(false);
    linkAnalytics(id, days).then(setA).catch((e) => { setFailed(true); notify.error(e, "Couldn't load analytics"); });
  }, [id, days]);
  useEffect(load, [load]);

  return (
    <div className="grid gap-5">
      <Link href="/dashboard/links" className="flex w-fit items-center gap-1.5 text-sm text-muted hover:text-fg">
        <ArrowLeft className="h-4 w-4" /> All links
      </Link>
      {failed && <LoadError what="this link's analytics" onRetry={load} />}
      {!a && !failed && <Skeleton className="h-72" />}
      {a && (
        <>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="min-w-0">
              <h1 className="truncate text-2xl font-semibold tracking-tight text-fg sm:text-3xl">{a.link.title || a.link.short_url}</h1>
              <a href={a.link.short_url} target="_blank" rel="noreferrer" className="text-gradient-brand text-sm">{a.link.short_url}</a>
              <p className="mt-0.5 truncate text-xs text-subtle">{a.link.target_url}</p>
            </div>
            <div className="w-36">
              <Select value={days} onChange={(e) => setDays(Number(e.target.value))}>
                <option value={7}>Last 7 days</option>
                <option value={30}>Last 30 days</option>
                <option value={90}>Last 90 days</option>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 xl:max-w-none">
            <div className="rounded-2xl border border-fg/10 bg-bg p-5"><p className="text-xs text-subtle">Total clicks</p><p className="mt-1 text-3xl font-semibold tabular-nums text-fg">{a.total_clicks}</p></div>
            <div className="rounded-2xl border border-fg/10 bg-bg p-5"><p className="text-xs text-subtle">Unique visitors</p><p className="mt-1 text-3xl font-semibold tabular-nums text-fg">{a.unique_visitors}</p></div>
          </div>
          <Panel><ClicksChart data={a.by_day} height={200} /></Panel>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Panel><Breakdown title="Referrers" rows={a.referrers} /></Panel>
            <Panel><Breakdown title="Devices" rows={a.devices} /></Panel>
            <Panel><Breakdown title="Browsers" rows={a.browsers} /></Panel>
            <Panel><Breakdown title="Systems" rows={a.os} /></Panel>
          </div>
          <Panel>
            <p className="mb-3 text-sm font-medium text-fg">Recent clicks</p>
            {a.recent.length === 0 ? (
              <p className="text-sm text-faint">Nobody has clicked yet. Share the link to see activity here.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="text-subtle"><tr><th className="pb-2 font-medium">When</th><th className="pb-2 font-medium">From</th><th className="pb-2 font-medium">Device</th><th className="pb-2 font-medium">Browser</th><th className="pb-2 font-medium">System</th></tr></thead>
                  <tbody className="text-fg2">
                    {a.recent.slice(0, 15).map((r, i) => (
                      <tr key={i} className="border-t border-fg/10"><td className="py-2">{timeAgo(r.at)}</td><td>{r.referrer || "Direct"}</td><td>{r.device}</td><td>{r.browser}</td><td>{r.os}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>
        </>
      )}
    </div>
  );
}
