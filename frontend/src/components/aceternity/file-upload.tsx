"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowDown, ArrowUp, FileText, Plus, Trash2, UploadCloud, X } from "lucide-react";
import { cn, formatBytes } from "@/lib/utils";
import { notify } from "@/lib/notify";

const IMAGE_FORMATS = ["PNG", "JPG", "WEBP", "GIF", "BMP", "TIFF"];

/** Turn an `accept` string into readable format chips. */
function formatChips(accept?: string): string[] {
  if (!accept) return [];
  const out = new Set<string>();
  for (const raw of accept.split(",").map((s) => s.trim().toLowerCase())) {
    if (raw === "image/*") IMAGE_FORMATS.forEach((f) => out.add(f));
    else if (raw === "application/pdf") out.add("PDF");
    else if (raw.startsWith("image/")) out.add(raw.slice(6).replace("jpeg", "jpg").toUpperCase());
    else if (raw.startsWith(".")) out.add(raw.slice(1).toUpperCase());
  }
  return [...out];
}

function matches(file: File, accept?: string): boolean {
  if (!accept) return true;
  const name = file.name.toLowerCase();
  return accept.split(",").some((raw) => {
    const a = raw.trim().toLowerCase();
    if (!a) return false;
    if (a.endsWith("/*")) return file.type.startsWith(a.slice(0, -1));
    if (a.startsWith(".")) return name.endsWith(a);
    return file.type === a;
  });
}

/**
 * The hero upload zone. Big, centered, full width. Once files are chosen it collapses to a compact bar
 * with thumbnails and ordering controls. Supports drag and drop, click, keyboard and paste.
 * Controlled: pass `files` and `onChange`.
 */
export function FileUpload({
  files,
  onChange,
  accept,
  multiple = false,
  maxMb,
  hint,
  className,
}: {
  files: File[];
  onChange: (files: File[]) => void;
  accept?: string;
  multiple?: boolean;
  maxMb?: number;
  hint?: string;
  className?: string;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [drag, setDrag] = useState(false);
  const chips = useMemo(() => formatChips(accept), [accept]);

  const take = useCallback(
    (list: FileList | File[]) => {
      let incoming = Array.from(list);
      const wrongType = incoming.filter((f) => !matches(f, accept));
      if (wrongType.length) {
        notify.warning(
          "Unsupported file type",
          `${wrongType[0].name}${wrongType.length > 1 ? ` and ${wrongType.length - 1} more` : ""} can't be used here.${chips.length ? ` Accepted: ${chips.join(", ")}.` : ""}`,
        );
        incoming = incoming.filter((f) => matches(f, accept));
      }
      const tooBig = maxMb ? incoming.filter((f) => f.size > maxMb * 1024 * 1024) : [];
      if (tooBig.length) {
        notify.warning("File too large", `${tooBig[0].name} is larger than ${maxMb} MB.`);
        incoming = incoming.filter((f) => !tooBig.includes(f));
      }
      if (!incoming.length) return;
      if (!multiple && list.length > 1) notify.info("One file at a time", "This tool takes a single file, so we kept the first.");
      onChange(multiple ? [...files, ...incoming] : incoming.slice(0, 1));
    },
    [accept, chips, files, maxMb, multiple, onChange],
  );

  // Paste an image or file straight from the clipboard.
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      if (e.clipboardData?.files.length) {
        e.preventDefault();
        take(e.clipboardData.files);
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [take]);

  // Thumbnails for images
  const [thumbs, setThumbs] = useState<Map<File, string>>(new Map());
  useEffect(() => {
    const next = new Map<File, string>();
    for (const f of files) if (f.type.startsWith("image/")) next.set(f, URL.createObjectURL(f));
    setThumbs(next);
    return () => next.forEach((u) => URL.revokeObjectURL(u));
  }, [files]);

  const pick = () => input.current?.click();
  const dropProps = {
    onDragOver: (e: React.DragEvent) => { e.preventDefault(); setDrag(true); },
    onDragLeave: () => setDrag(false),
    onDrop: (e: React.DragEvent) => {
      e.preventDefault();
      setDrag(false);
      if (e.dataTransfer.files.length) take(e.dataTransfer.files);
    },
  };
  const move = (i: number, d: -1 | 1) => {
    const next = [...files];
    [next[i], next[i + d]] = [next[i + d], next[i]];
    onChange(next);
  };
  const total = files.reduce((s, f) => s + f.size, 0);

  return (
    <div className={cn("w-full", className)}>
      <input
        ref={input}
        type="file"
        hidden
        accept={accept}
        multiple={multiple}
        onChange={(e) => { if (e.target.files?.length) take(e.target.files); e.target.value = ""; }}
      />

      <AnimatePresence mode="wait" initial={false}>
        {files.length === 0 ? (
          <motion.div
            key="drop"
            initial={{ opacity: 0, scale: 0.99 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.99 }}
            transition={{ duration: 0.2 }}
            role="button"
            tabIndex={0}
            aria-label={multiple ? "Upload files: drop them here or press Enter to browse" : "Upload a file: drop it here or press Enter to browse"}
            data-drag={drag}
            onClick={pick}
            onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), pick())}
            {...dropProps}
            className="group relative flex min-h-[min(46vh,420px)] w-full cursor-pointer flex-col items-center justify-center gap-6 rounded-3xl border-2 border-dashed border-fg/15 bg-panel px-6 py-12 text-center outline-none transition-colors duration-300 hover:border-fg/35 focus-visible:border-accent data-[drag=true]:border-accent data-[drag=true]:bg-accent/5"
          >
            <motion.div
              animate={drag ? { y: [0, -12, 0] } : { y: 0 }}
              transition={drag ? { repeat: Infinity, duration: 0.8, ease: "easeInOut" } : { duration: 0.2 }}
            >
              <span className="grid h-20 w-20 place-items-center rounded-3xl border border-fg/10 bg-bg text-fg transition-transform duration-300 group-hover:-translate-y-1.5 group-hover:rotate-3 sm:h-24 sm:w-24">
                <UploadCloud className="h-9 w-9 sm:h-10 sm:w-10" />
              </span>
            </motion.div>
            <div>
              <p className="text-2xl font-semibold tracking-tight text-fg sm:text-4xl">
                {drag ? "Release to add" : multiple ? "Drop your files here" : "Drop your file here"}
              </p>
              <p className="mt-2 text-base text-muted sm:text-lg">
                or <span className="font-medium text-fg underline underline-offset-4">click to browse</span>
                <span className="hidden sm:inline">, or paste from your clipboard</span>
              </p>
            </div>
            {(chips.length > 0 || maxMb) && (
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                {chips.map((c) => (
                  <span key={c} className="rounded-md border border-fg/10 bg-bg px-2 py-1 text-[11px] font-medium tracking-wide text-muted">{c}</span>
                ))}
                {maxMb ? <span className="rounded-md border border-fg/10 bg-bg px-2 py-1 text-[11px] font-medium text-muted">Up to {maxMb} MB each</span> : null}
              </div>
            )}
            {hint && <p className="max-w-md text-sm text-subtle">{hint}</p>}
          </motion.div>
        ) : (
          <motion.div
            key="bar"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            data-drag={drag}
            {...dropProps}
            className="rounded-2xl border border-fg/10 bg-panel p-3 transition-colors data-[drag=true]:border-accent data-[drag=true]:bg-accent/5 sm:p-4"
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 px-1">
              <p className="text-sm font-medium text-fg">
                {files.length} {files.length === 1 ? "file" : "files"} <span className="font-normal text-subtle">· {formatBytes(total)}</span>
              </p>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={pick}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-fg/10 bg-bg px-3 text-xs font-medium text-fg transition hover:border-fg/25"
                >
                  <Plus className="h-3.5 w-3.5" /> {multiple ? "Add more" : "Replace"}
                </button>
                <button
                  type="button"
                  onClick={() => onChange([])}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg px-3 text-xs font-medium text-muted transition hover:bg-fg/5 hover:text-fg"
                >
                  <Trash2 className="h-3.5 w-3.5" /> Clear
                </button>
              </div>
            </div>
            <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
              <AnimatePresence initial={false}>
                {files.map((f, i) => (
                  <motion.li
                    key={`${f.name}-${f.size}-${f.lastModified}-${i}`}
                    layout
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    className="flex items-center gap-3 rounded-xl border border-fg/10 bg-bg p-2.5"
                  >
                    <span className="grid h-11 w-11 flex-none place-items-center overflow-hidden rounded-lg bg-fg/5 text-muted">
                      {thumbs.get(f) ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={thumbs.get(f)} alt="" className="h-full w-full object-cover" />
                      ) : (
                        <FileText className="h-5 w-5" />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-fg">{f.name}</p>
                      <p className="text-xs text-subtle">{formatBytes(f.size)}</p>
                    </div>
                    {multiple && files.length > 1 && (
                      <span className="flex flex-none flex-col">
                        <button aria-label={`Move ${f.name} up`} disabled={i === 0} onClick={() => move(i, -1)} className="grid h-5 w-6 place-items-center rounded text-subtle transition hover:text-fg disabled:opacity-25"><ArrowUp className="h-3.5 w-3.5" /></button>
                        <button aria-label={`Move ${f.name} down`} disabled={i === files.length - 1} onClick={() => move(i, 1)} className="grid h-5 w-6 place-items-center rounded text-subtle transition hover:text-fg disabled:opacity-25"><ArrowDown className="h-3.5 w-3.5" /></button>
                      </span>
                    )}
                    <button
                      type="button"
                      aria-label={`Remove ${f.name}`}
                      onClick={() => onChange(files.filter((_, j) => j !== i))}
                      className="grid h-8 w-8 flex-none place-items-center rounded-lg text-subtle transition hover:bg-fg/10 hover:text-fg"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
