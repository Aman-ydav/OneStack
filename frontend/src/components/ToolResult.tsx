"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { Archive, ArrowRight, Download, ExternalLink, FileText, KeyRound, TrendingDown } from "lucide-react";
import type { FileOut, ToolResult } from "@/lib/types";
import { cn, formatBytes } from "@/lib/utils";
import { useAuth } from "@/components/AuthProvider";
import { LinkButton } from "@/components/ui";
import { notify } from "@/lib/notify";

export function SignInNudge({ what = "these files", note }: { what?: string; note?: string }) {
  const { user, authEnabled, me } = useAuth();
  if (user || !authEnabled) return null;
  const hours = me?.limits.guest_file_retention_hours ?? 1;
  const tail = note ?? `Guest files are removed after ${hours === 1 ? "an hour" : `${hours} hours`}.`;
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl border border-accent/20 bg-accent/[0.07] px-4 py-3 text-sm">
      <KeyRound className="h-4 w-4 flex-none text-accent" />
      <p className="min-w-0 flex-1 text-fg2">
        Sign in to keep {what}. {tail}
      </p>
      <LinkButton href="/signup" size="sm" variant="primary">Create free account</LinkButton>
    </div>
  );
}

export function FileCard({ file }: { file: FileOut }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-fg/10 bg-bg p-2.5">
      <a
        href={file.url}
        target="_blank"
        rel="noreferrer"
        className="grid h-14 w-14 flex-none place-items-center overflow-hidden rounded-lg bg-fg/5"
        aria-label={`Preview ${file.name}`}
      >
        {file.kind === "image" ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={file.url} alt="" className="h-full w-full object-cover" />
        ) : (
          <FileText className="h-5 w-5 text-muted" />
        )}
      </a>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-fg">{file.name}</p>
        <p className="text-xs text-subtle">
          {formatBytes(file.size)}
          {file.original_size ? ` (was ${formatBytes(file.original_size)})` : ""}
        </p>
      </div>
      <a
        href={file.url}
        target="_blank"
        rel="noreferrer"
        aria-label="Open"
        className="hidden h-9 w-9 place-items-center rounded-lg text-subtle hover:bg-fg/10 hover:text-fg sm:grid"
      >
        <ExternalLink className="h-4 w-4" />
      </a>
      <a
        href={file.download_url}
        download={file.name}
        onClick={() => notify.success("Download started", file.name)}
        className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-fg px-3 text-xs font-medium text-on-fg transition hover:bg-fg/85"
      >
        <Download className="h-3.5 w-3.5" /> Download
      </a>
    </div>
  );
}

export function ToolResultView({ result }: { result: ToolResult }) {
  const saved = result.savings_pct;
  const showSavings = result.original_size > 0 && result.output_size > 0;
  const preview = result.meta?.text_preview as string | undefined;
  const pct = Math.max(0, Math.min(100, result.original_size ? (result.output_size / result.original_size) * 100 : 100));
  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="grid gap-4"
      aria-live="polite"
    >
      {showSavings && (
        <div className="rounded-2xl border border-fg/10 bg-panel p-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="flex items-center gap-4 text-sm">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-subtle">Before</p>
                <p className="text-lg font-semibold text-fg2">{formatBytes(result.original_size)}</p>
              </div>
              <ArrowRight className="h-4 w-4 text-faint" />
              <div>
                <p className="text-[11px] uppercase tracking-wider text-subtle">After</p>
                <p className="text-lg font-semibold text-fg">{formatBytes(result.output_size)}</p>
              </div>
            </div>
            <div
              className={cn(
                "flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-medium",
                saved >= 0 ? "bg-emerald-500/15 text-ok" : "bg-amber-500/15 text-warn",
              )}
            >
              <TrendingDown className={cn("h-4 w-4", saved < 0 && "rotate-180")} />
              {saved >= 0 ? `${saved.toFixed(0)}% smaller` : `${Math.abs(saved).toFixed(0)}% larger`}
            </div>
          </div>
          <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-fg/10">
            <motion.div
              initial={{ width: "100%" }}
              animate={{ width: `${Math.min(pct, 100)}%` }}
              transition={{ duration: 0.9, ease: "easeOut" }}
              className="h-full rounded-full bg-accent"
            />
          </div>
        </div>
      )}

      <div className="grid gap-2">
        {result.files.map((f) => <FileCard key={f.id} file={f} />)}
      </div>

      {result.archive && (
        <a
          href={result.archive.download_url}
          download={result.archive.name}
          onClick={() => notify.success("Download started", result.archive!.name)}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-fg/10 bg-bg text-sm font-medium text-fg transition hover:border-fg/25 hover:bg-fg/5"
        >
          <Archive className="h-4 w-4" /> Download all as ZIP ({formatBytes(result.archive.size)})
        </a>
      )}

      {preview && (
        <pre className="max-h-64 overflow-auto whitespace-pre-wrap rounded-xl border border-fg/10 bg-panel p-4 text-xs leading-relaxed text-fg2">
          {preview}
        </pre>
      )}

      {!result.persisted ? (
        <SignInNudge />
      ) : (
        <p className="text-xs text-subtle">
          Saved to your history. <Link href="/dashboard/files" className="text-accent hover:underline">View files</Link>
        </p>
      )}
    </motion.section>
  );
}
