import { getGuestId } from "./guest";
import { getSupabase } from "./supabase";
import type {
  Dashboard, FileOut, Link, LinkAnalytics, Me, Page, Qr, QrKind, QrStyle, ToolResult,
} from "./types";

export const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000").replace(/\/$/, "");

export class ApiError extends Error {
  status: number;
  code?: string;
  fields?: Record<string, string[]>;
  constructor(message: string, status: number, code?: string, fields?: Record<string, string[]>) {
    super(message);
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

async function authHeaders(): Promise<Record<string, string>> {
  const h: Record<string, string> = {};
  const guest = getGuestId();
  if (guest) h["X-Guest-Id"] = guest;
  const sb = getSupabase();
  if (sb) {
    const { data } = await sb.auth.getSession();
    if (data.session?.access_token) h["Authorization"] = `Bearer ${data.session.access_token}`;
  }
  return h;
}

type Opts = {
  method?: string;
  json?: unknown;
  form?: FormData;
  query?: Record<string, string | number | undefined | null>;
};

async function request<T>(path: string, opts: Opts = {}): Promise<T> {
  const headers = await authHeaders();
  let body: BodyInit | undefined;
  if (opts.form) body = opts.form;
  else if (opts.json !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(opts.json);
  }
  let url = `${API_URL}${path}`;
  if (opts.query) {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(opts.query)) {
      if (v !== undefined && v !== null && v !== "") qs.set(k, String(v));
    }
    const s = qs.toString();
    if (s) url += `?${s}`;
  }
  let res: Response;
  try {
    res = await fetch(url, { method: opts.method || (body ? "POST" : "GET"), headers, body });
  } catch {
    throw new ApiError("Cannot reach the server. Is the backend running?", 0, "network");
  }
  if (res.status === 204) return undefined as T;
  const text = await res.text();
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    /* not json */
  }
  if (!res.ok) {
    throw new ApiError(
      data?.error || data?.detail || `Request failed (${res.status})`,
      res.status,
      data?.code,
      data?.fields,
    );
  }
  return data as T;
}

// ---- session
export const getMe = () => request<Me>("/api/me/");
export const claimGuest = () =>
  request<{ links: number; qr: number; files: number }>("/api/claim/", { method: "POST", json: {} });

// ---- links
export type LinkInput = { target_url: string; alias?: string; title?: string; expires_at?: string | null };
export const createLink = (body: LinkInput) => request<Link>("/api/links/", { json: body });
export const listLinks = (q?: { q?: string; ordering?: string; page?: number }) =>
  request<Page<Link>>("/api/links/", { query: q });
export const updateLink = (id: string, body: Partial<LinkInput> & { is_active?: boolean }) =>
  request<Link>(`/api/links/${id}/`, { method: "PATCH", json: body });
export const deleteLink = (id: string) => request<void>(`/api/links/${id}/`, { method: "DELETE" });
export const linkAnalytics = (id: string, days = 30) =>
  request<LinkAnalytics>(`/api/links/${id}/analytics/`, { query: { days } });
export const aliasAvailable = (alias: string) =>
  request<{ available: boolean; reason?: string }>("/api/links/alias-available/", { query: { alias } });

// ---- qr
export type QrInput = {
  kind: QrKind;
  data: Record<string, unknown>;
  style?: QrStyle;
  label?: string;
  save?: boolean;
  link_id?: string;
};
export const createQr = (body: QrInput) => request<Qr>("/api/qr/", { json: body });
export const qrFromFile = (file: File, opts: { style?: QrStyle; label?: string; save?: boolean } = {}) => {
  const f = new FormData();
  f.append("file", file);
  if (opts.style) f.append("style", JSON.stringify(opts.style));
  if (opts.label) f.append("label", opts.label);
  if (opts.save) f.append("save", "true");
  return request<{ qr: Qr; file: FileOut }>("/api/qr/from-file/", { form: f });
};
export const listQr = () => request<Page<Qr>>("/api/qr/");
export const deleteQr = (id: string) => request<void>(`/api/qr/${id}/`, { method: "DELETE" });

// ---- files / dashboard
export const listFiles = (q?: { tool?: string; page?: number }) =>
  request<Page<FileOut>>("/api/files/", { query: q });
export const deleteFile = (id: string) => request<void>(`/api/files/${id}/`, { method: "DELETE" });
export const getDashboard = () => request<Dashboard>("/api/dashboard/");

// ---- tools
export type ToolPath =
  | "image/convert" | "image/resize" | "image/compress"
  | "pdf/merge" | "pdf/split" | "pdf/rotate" | "pdf/organize" | "pdf/compress"
  | "pdf/to-images" | "pdf/extract-text" | "pdf/from-images" | "docs/convert";

export type ToolFields = Record<string, string | number | boolean | undefined | null>;

/** Files are appended under `fileField` ("files" for multi, "file" for single). */
export function runTool(
  path: ToolPath,
  files: File[],
  fields: ToolFields,
  fileField: "file" | "files" = "files",
) {
  const f = new FormData();
  for (const file of files) f.append(fileField, file);
  for (const [k, v] of Object.entries(fields)) {
    if (v !== undefined && v !== null && v !== "") f.append(k, String(v));
  }
  return request<ToolResult>(`/api/tools/${path}/`, { form: f });
}
export const docFormats = () => request<Record<string, string[]>>("/api/tools/docs/formats/");

// ---- background jobs
export type Job = {
  id: string;
  tool: string;
  status: "pending" | "running" | "done" | "failed";
  progress: number;
  result: ToolResult | null;
  error: string | null;
  created_at: string;
};
export const jobs = {
  get: (id: string) => request<Job>(`/api/jobs/${id}/`),
};
export const api = { jobs };

/** Tools that are slow enough to always run as a background job. */
const ASYNC_TOOLS: ToolPath[] = ["pdf/compress", "docs/convert", "pdf/to-images"];
export const shouldRunAsync = (path: ToolPath, fileCount: number) =>
  ASYNC_TOOLS.includes(path) || fileCount >= 5;

/**
 * Runs a tool. When `async` is chosen, submits with async=true, then polls
 * GET /api/jobs/<id>/ every second and reports progress.
 */
export async function runToolSmart(
  path: ToolPath,
  files: File[],
  fields: ToolFields,
  fileField: "file" | "files" = "files",
  onProgress?: (pct: number, status: Job["status"] | "uploading") => void,
): Promise<ToolResult> {
  if (!shouldRunAsync(path, files.length)) return runTool(path, files, fields, fileField);
  onProgress?.(0, "uploading");
  const started = await runTool(path, files, { ...fields, async: true }, fileField);
  // The server may still answer synchronously with a ToolResult.
  if ((started as any).files) return started;
  const { job_id } = started as unknown as { job_id: string };
  for (;;) {
    const job = await jobs.get(job_id);
    onProgress?.(job.progress ?? 0, job.status);
    if (job.status === "done" && job.result) return job.result;
    if (job.status === "failed") throw new ApiError(job.error || "Processing failed", 500, "job_failed");
    await new Promise((r) => setTimeout(r, 1000));
  }
}
