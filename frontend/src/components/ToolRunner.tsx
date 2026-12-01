"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { RotateCw, Sparkles } from "lucide-react";
import { FileUpload } from "@/components/aceternity/file-upload";
import { ToolResultView } from "@/components/ToolResult";
import { Button } from "@/components/ui";
import { runToolSmart, shouldRunAsync, type ToolFields, type ToolPath } from "@/lib/api";
import { notify } from "@/lib/notify";
import type { ToolResult } from "@/lib/types";
import { formatBytes } from "@/lib/utils";
import { useAuth } from "@/components/AuthProvider";

function successMessage(r: ToolResult): { title: string; text?: string } {
  const n = r.files.length;
  if (r.original_size > 0 && r.output_size > 0 && r.savings_pct >= 1) {
    return { title: `Saved ${r.savings_pct.toFixed(0)}%`, text: `${formatBytes(r.original_size)} to ${formatBytes(r.output_size)}` };
  }
  return { title: n === 1 ? "Your file is ready" : `${n} files are ready`, text: r.archive ? "Download them one by one or as a ZIP." : undefined };
}

/**
 * One reusable tool form: a big upload zone, tool-specific options (children) in a full-width grid,
 * a prominent run bar (sync or background job with progress), then the result.
 */
export function ToolRunner({
  path,
  fileField = "files",
  multiple = true,
  minFiles = 1,
  accept,
  hint,
  submitLabel = "Run",
  buildFields,
  validate,
  onFilesChange,
  children,
}: {
  path: ToolPath;
  fileField?: "file" | "files";
  multiple?: boolean;
  minFiles?: number;
  accept?: string;
  hint?: string;
  submitLabel?: string;
  buildFields: () => ToolFields;
  validate?: (files: File[]) => string | null;
  onFilesChange?: (files: File[]) => void;
  children?: React.ReactNode;
}) {
  const { me } = useAuth();
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<{ pct: number; label: string } | null>(null);
  const [failed, setFailed] = useState(false);
  const [result, setResult] = useState<ToolResult | null>(null);

  const run = async () => {
    setFailed(false);
    if (files.length < minFiles) {
      notify.warning(minFiles > 1 ? `Add at least ${minFiles} files` : "Add a file first", "Drop it in the box above to get started.");
      return;
    }
    const v = validate?.(files);
    if (v) {
      notify.warning("Check your settings", v);
      return;
    }
    setBusy(true);
    setResult(null);
    const background = shouldRunAsync(path, files.length);
    setProgress(background ? { pct: 0, label: "Uploading" } : null);
    try {
      const res = await runToolSmart(path, files, buildFields(), fileField, (pct, status) =>
        setProgress({
          pct: status === "uploading" ? 3 : Math.max(5, pct),
          label: status === "uploading" ? "Uploading" : status === "pending" ? "Queued" : "Processing",
        }),
      );
      setResult(res);
      const m = successMessage(res);
      notify.success(m.title, m.text);
    } catch (e) {
      setFailed(true);
      notify.error(e);
    } finally {
      setBusy(false);
      setProgress(null);
    }
  };

  const has = files.length > 0;
  const total = files.reduce((s, f) => s + f.size, 0);

  return (
    <div className="grid gap-6">
      <FileUpload
        files={files}
        onChange={(f) => { setFiles(f); setResult(null); setFailed(false); onFilesChange?.(f); }}
        accept={accept}
        multiple={multiple}
        maxMb={me?.limits.max_upload_mb}
        hint={hint}
      />

      <AnimatePresence initial={false}>
        {has && (
          <motion.div
            key="controls"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3, ease: [0.2, 0.8, 0.2, 1] }}
            className="overflow-hidden"
          >
            <div className="grid gap-6">
              {children && (
                <section aria-label="Options" className="rounded-2xl border border-fg/10 bg-bg p-5 sm:p-6">
                  <p className="mb-4 text-sm font-medium text-fg">Options</p>
                  <div className="grid items-start gap-x-8 gap-y-5 md:grid-cols-2 xl:grid-cols-3 [&>*:only-child]:md:col-span-2 [&>*:only-child]:xl:col-span-3">
                    {children}
                  </div>
                </section>
              )}

              {progress && (
                <div role="progressbar" aria-valuenow={Math.round(progress.pct)} aria-valuemin={0} aria-valuemax={100} className="grid gap-1.5">
                  <div className="flex justify-between text-xs text-muted">
                    <span>{progress.label}...</span>
                    <span>{Math.round(progress.pct)}%</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-fg/10">
                    <div className="h-full rounded-full bg-accent transition-[width] duration-700" style={{ width: `${progress.pct}%` }} />
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-fg/10 bg-panel px-5 py-4">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-fg">
                    {files.length} {files.length === 1 ? "file" : "files"} ready <span className="font-normal text-subtle">· {formatBytes(total)}</span>
                  </p>
                  {failed ? (
                    <p className="mt-0.5 flex items-center gap-2 text-xs text-bad">
                      That didn&apos;t work.
                      <button onClick={run} disabled={busy} className="inline-flex items-center gap-1 font-medium underline underline-offset-2 disabled:opacity-50">
                        <RotateCw className="h-3 w-3" /> Retry
                      </button>
                    </p>
                  ) : (
                    <p className="mt-0.5 text-xs text-subtle">No account needed.</p>
                  )}
                </div>
                <Button size="lg" onClick={run} loading={busy} className="min-w-44 rounded-full px-8">
                  {!busy && <Sparkles className="h-4 w-4" />}
                  {busy ? "Working..." : submitLabel}
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {result && <ToolResultView result={result} />}
    </div>
  );
}
