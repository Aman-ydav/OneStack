"use client";

import { useEffect, useState } from "react";
import { Clock } from "lucide-react";
import { FileCard, SignInNudge } from "@/components/ToolResult";
import { useAuth } from "@/components/AuthProvider";
import { listFiles } from "@/lib/api";
import type { FileOut } from "@/lib/types";
import { LinkButton } from "@/components/ui";

/** Temporary files for this browser session; signed-in users see their full history instead. */
export function GuestFilesPanel() {
  const { user, loading } = useAuth();
  const [files, setFiles] = useState<FileOut[]>([]);

  useEffect(() => {
    if (loading) return;
    listFiles().then((r) => setFiles(r.results.slice(0, 5))).catch(() => setFiles([]));
  }, [loading, user?.id]);

  if (files.length === 0) return null;
  return (
    <section className="mt-10 grid gap-4 rounded-2xl border border-fg/10 bg-bg p-5 sm:p-6">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-sm font-medium text-fg">
          <Clock className="h-4 w-4 text-subtle" />
          {user ? "Recent files" : "Your temporary files"}
        </h2>
        {user && <LinkButton href="/dashboard/files" size="sm" variant="ghost">View all</LinkButton>}
      </div>
      <div className="grid gap-2">{files.map((f) => <FileCard key={f.id} file={f} />)}</div>
      {!user && <SignInNudge />}
    </section>
  );
}
