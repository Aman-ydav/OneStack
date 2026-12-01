export type FileKind = "image" | "pdf" | "doc" | "zip" | "text" | "other";

export type FileOut = {
  id: string;
  name: string;
  mime: string;
  kind: FileKind;
  size: number;
  url: string;
  download_url: string;
  tool: string;
  created_at: string;
  expires_at: string | null;
  original_name?: string;
  original_size?: number;
};

export type ToolResult = {
  files: FileOut[];
  archive: FileOut | null;
  original_size: number;
  output_size: number;
  savings_pct: number;
  meta: Record<string, any>;
  persisted: boolean;
};

export type Me = {
  authenticated: boolean;
  user: { id: string; email: string } | null;
  limits: {
    max_upload_mb: number;
    guest_file_retention_hours: number;
    user_file_retention_days: number;
    guest_link_days: number;
  };
  capabilities: { libreoffice: boolean; ghostscript: boolean; cloudinary: boolean; async_jobs?: boolean };
};

export type Link = {
  id: string;
  code: string;
  short_url: string;
  target_url: string;
  title: string;
  is_active: boolean;
  expires_at: string | null;
  click_count: number;
  created_at: string;
  is_custom_alias: boolean;
  owned: boolean;
};

export type Count = { name: string; clicks: number };

export type LinkAnalytics = {
  link: Link;
  total_clicks: number;
  unique_visitors: number;
  by_day: { date: string; clicks: number }[];
  referrers: Count[];
  devices: Count[];
  browsers: Count[];
  os: Count[];
  recent: { at: string; referrer: string; device: string; browser: string; os: string }[];
};

export type QrStyle = {
  fg?: string;
  bg?: string;
  size?: number;
  margin?: number;
  error_correction?: "L" | "M" | "Q" | "H";
  shape?: "square" | "rounded" | "dots";
};
export type QrKind = "url" | "text" | "email" | "phone" | "sms" | "wifi" | "vcard";
export type Qr = {
  id: string | null;
  kind: QrKind | "file" | "link";
  label: string;
  content: string;
  style: QrStyle;
  png_url: string | null;
  image_data_url: string;
  svg: string;
  created_at: string | null;
  persisted: boolean;
};

export type Page<T> = { count: number; results: T[] };

export type Dashboard = {
  links: { total: number; active: number; clicks_total: number };
  qr: { total: number };
  files: { total: number; storage_bytes: number };
  usage: { files_this_month: number; bytes_saved: number };
  clicks_by_day: { date: string; clicks: number }[];
  top_links: Link[];
  recent_files: FileOut[];
  recent_qr: Qr[];
};
