"use client";

import { useState } from "react";
import { motion } from "motion/react";

/** Small SVG bar/area chart for clicks per day. No chart library. */
export function ClicksChart({ data, height = 160 }: { data: { date: string; clicks: number }[]; height?: number }) {
  const [hover, setHover] = useState<number | null>(null);
  const w = 640;
  const pad = { t: 12, b: 22, l: 6, r: 6 };
  const max = Math.max(1, ...data.map((d) => d.clicks));
  const bw = (w - pad.l - pad.r) / Math.max(1, data.length);
  const h = height - pad.t - pad.b;
  const active = hover !== null ? data[hover] : null;

  if (!data.length) return <p className="py-10 text-center text-sm text-subtle">No clicks yet.</p>;

  return (
    <div>
      <div className="mb-2 flex h-5 items-center justify-between text-xs text-subtle">
        <span>{active ? new Date(active.date).toLocaleDateString(undefined, { month: "short", day: "numeric" }) : "Clicks per day"}</span>
        {active && <span className="font-medium text-fg">{active.clicks} clicks</span>}
      </div>
      <svg viewBox={`0 0 ${w} ${height}`} className="w-full" role="img" aria-label="Clicks per day" onMouseLeave={() => setHover(null)}>
        {[0.25, 0.5, 0.75, 1].map((f) => (
          <line key={f} x1={pad.l} x2={w - pad.r} y1={pad.t + h * (1 - f)} y2={pad.t + h * (1 - f)} stroke="var(--c-line)" />
        ))}
        {data.map((d, i) => {
          const bh = (d.clicks / max) * h;
          return (
            <g key={d.date} onMouseEnter={() => setHover(i)}>
              <rect x={pad.l + i * bw} y={pad.t} width={bw} height={h} fill="transparent" />
              <motion.rect
                x={pad.l + i * bw + bw * 0.15}
                width={bw * 0.7}
                rx={Math.min(3, bw * 0.3)}
                fill="var(--c-accent)"
                opacity={hover === null || hover === i ? 1 : 0.4}
                initial={{ y: pad.t + h, height: 0 }}
                animate={{ y: pad.t + h - Math.max(bh, d.clicks ? 2 : 0), height: Math.max(bh, d.clicks ? 2 : 0) }}
                transition={{ duration: 0.6, delay: Math.min(i * 0.012, 0.5) }}
              />
            </g>
          );
        })}
        <text x={pad.l} y={height - 6} fontSize="10" fill="var(--c-subtle)">{data[0].date.slice(5)}</text>
        <text x={w - pad.r} y={height - 6} fontSize="10" fill="var(--c-subtle)" textAnchor="end">{data[data.length - 1].date.slice(5)}</text>
      </svg>
    </div>
  );
}

/** Horizontal breakdown list (referrers, devices...). */
export function Breakdown({ title, rows }: { title: string; rows: { name: string; clicks: number }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.clicks));
  return (
    <div>
      <p className="mb-3 text-sm font-medium text-fg">{title}</p>
      {rows.length === 0 ? (
        <p className="text-sm text-faint">No data yet.</p>
      ) : (
        <ul className="grid gap-2.5">
          {rows.slice(0, 6).map((r) => (
            <li key={r.name} className="text-xs">
              <div className="mb-1 flex justify-between text-fg2">
                <span className="truncate">{r.name || "Direct"}</span>
                <span className="text-subtle">{r.clicks}</span>
              </div>
              <div className="h-1 overflow-hidden rounded-full bg-fg/10">
                <div className="h-full rounded-full bg-accent" style={{ width: `${(r.clicks / max) * 100}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
