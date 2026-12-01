"use client";

import { useCallback, useEffect, useState } from "react";
import { FolderOpen, Trash2 } from "lucide-react";
import { FileCard } from "@/components/ToolResult";
import { ConfirmButton, EmptyState, LinkButton, LoadError, Select, Skeleton } from "@/components/ui";
import { deleteFile, listFiles } from "@/lib/api";
import { notify } from "@/lib/notify";
import type { FileOut } from "@/lib/types";
import { formatDate } from "@/lib/utils";

const TOOLS = ["", "image.convert", "image.resize", "image.compress", "pdf.merge", "pdf.split", "pdf.rotate", "pdf.organize", "pdf.compress", "pdf.to-images", "pdf.extract-text", "pdf.from-images", "docs.convert"];

export default function FilesPage() {
  const [tool, setTool] = useState("");
  const [files, setFiles] = useState<FileOut[] | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(() => {
    setFiles(null);
    setFailed(false);
    listFiles({ tool: tool || undefined }).then((r) => setFiles(r.results)).catch((e) => { setFailed(true); notify.error(e, "Couldn't load your files"); });
  }, [tool]);
  useEffect(load, [load]);

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-fg sm:text-3xl">File history</h1>
          <p className="mt-1 text-sm text-subtle">Your processed files, kept until their retention date.</p>
        </div>
        <div className="w-52">
          <Select value={tool} onChange={(e) => setTool(e.target.value)} aria-label="Filter by tool">
            {TOOLS.map((t) => <option key={t} value={t}>{t ? t.replace(".", " / ") : "All tools"}</option>)}
          </Select>
        </div>
      </div>
      {failed && <LoadError what="your files" onRetry={load} />}
      {!files && !failed && <Skeleton className="h-40" />}
      {files && files.length === 0 && (
        <EmptyState
          icon={<FolderOpen className="h-5 w-5" />}
          title={tool ? "No files for that tool" : "No files here yet"}
          text="Anything you convert, compress or merge while signed in is kept here."
          action={<LinkButton href="/tools" variant="primary">Browse tools</LinkButton>}
        />
      )}
      {files && files.length > 0 && (
        <ul className="grid gap-4 2xl:grid-cols-2">
          {files.map((f) => (
            <li key={f.id} className="grid gap-1.5">
              <FileCard file={f} />
              <div className="flex items-center justify-between px-1 text-[11px] text-faint">
                <span>{f.tool} - {formatDate(f.created_at)} - expires {formatDate(f.expires_at)}</span>
                <ConfirmButton
                  aria-label="Delete file"
                  confirmLabel="Delete?"
                  onConfirm={async () => {
                    try {
                      await deleteFile(f.id);
                      setFiles((a) => a!.filter((x) => x.id !== f.id));
                      notify.success("File deleted", f.name);
                    } catch (e) {
                      notify.error(e, "Couldn't delete the file");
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
