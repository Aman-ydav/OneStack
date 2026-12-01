"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Download, FileUp, Loader2, QrCode, Save } from "lucide-react";
import { Tabs } from "@/components/aceternity/tabs";
import { FileUpload } from "@/components/aceternity/file-upload";
import { Button, Chips, Field, Input, Panel, Select, Textarea } from "@/components/ui";
import { SignInNudge } from "@/components/ToolResult";
import { createQr, qrFromFile } from "@/lib/api";
import { notify } from "@/lib/notify";
import type { Qr, QrKind, QrStyle } from "@/lib/types";
import { useAuth } from "@/components/AuthProvider";
import Link from "next/link";

type Kind = QrKind | "file";
const KINDS: { id: Kind; label: string }[] = [
  { id: "url", label: "URL" },
  { id: "text", label: "Text" },
  { id: "email", label: "Email" },
  { id: "phone", label: "Phone" },
  { id: "sms", label: "SMS" },
  { id: "wifi", label: "Wi-Fi" },
  { id: "vcard", label: "Contact" },
  { id: "file", label: "Image / PDF" },
];

const DEFAULT_DATA: Record<string, Record<string, any>> = {
  url: { url: "https://" },
  text: { text: "" },
  email: { to: "", subject: "", body: "" },
  phone: { number: "" },
  sms: { number: "", message: "" },
  wifi: { ssid: "", password: "", security: "WPA", hidden: false },
  vcard: { name: "", org: "", title: "", phone: "", email: "", url: "", address: "" },
};

function ready(kind: Kind, d: Record<string, any>): boolean {
  switch (kind) {
    case "url": return /^https?:\/\/.+\..+/i.test(d.url || "");
    case "text": return !!d.text?.trim();
    case "email": return !!d.to?.trim();
    case "phone": return !!d.number?.trim();
    case "sms": return !!d.number?.trim();
    case "wifi": return !!d.ssid?.trim();
    case "vcard": return !!d.name?.trim();
    default: return false;
  }
}

function download(href: string, name: string) {
  const a = document.createElement("a");
  a.href = href;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export function QrTool({ defaultKind = "url" }: { defaultKind?: QrKind | "file" } = {}) {
  const { user } = useAuth();
  const [kind, setKind] = useState<Kind>(defaultKind);
  const [data, setData] = useState<Record<string, Record<string, any>>>(DEFAULT_DATA);
  const [style, setStyle] = useState<QrStyle>({ fg: "#0a0a0a", bg: "#ffffff", shape: "square", error_correction: "M", size: 512, margin: 2 });
  const [label, setLabel] = useState("");
  const [qr, setQr] = useState<Qr | null>(null);
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [fileList, setFileList] = useState<File[]>([]);
  const seq = useRef(0);

  // Prefill from /qr?url=...
  useEffect(() => {
    const u = new URLSearchParams(window.location.search).get("url");
    if (u) setData((d) => ({ ...d, url: { url: u } }));
  }, []);

  const patch = (k: string, v: any) => setData((d) => ({ ...d, [kind]: { ...d[kind], [k]: v } }));
  const current = data[kind] ?? {};

  const generate = useCallback(async () => {
    if (kind === "file") return;
    if (!ready(kind, data[kind])) { setQr(null); return; }
    const n = ++seq.current;
    setBusy(true);
    try {
      const res = await createQr({ kind, data: data[kind], style, label: label || undefined });
      if (n === seq.current) { setQr(res); setSaved(false); }
    } catch (e) {
      if (n === seq.current) notify.error(e, "Couldn't generate the QR code");
    } finally {
      if (n === seq.current) setBusy(false);
    }
  }, [kind, data, style, label]);

  // Live preview, debounced
  useEffect(() => {
    const t = setTimeout(generate, 400);
    return () => clearTimeout(t);
  }, [generate]);

  const save = async () => {
    setSaving(true);
    try {
      if (kind === "file") {
        if (qr) setSaved(true);
      } else {
        const res = await createQr({ kind, data: data[kind], style, label: label || undefined, save: true });
        setQr(res);
        setSaved(true);
      }
      notify.success("Saved to your dashboard", "Find it under QR codes any time.");
    } catch (e) {
      notify.error(e, "Couldn't save the QR code");
    } finally {
      setSaving(false);
    }
  };

  const generateFromFile = async () => {
    if (!fileList[0]) { notify.warning("Choose an image or PDF first", "Drop a file into the box above."); return; }
    setBusy(true);
    try {
      const res = await qrFromFile(fileList[0], { style, label: label || undefined, save: !!user });
      setQr(res.qr);
      setSaved(!!user);
      notify.success("Share QR ready", "Anyone who scans it can open your file.");
    } catch (e) {
      notify.error(e, "Couldn't create the QR code");
    } finally {
      setBusy(false);
    }
  };

  const svgUrl = qr ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(qr.svg)}` : "";

  return (
    <>
      <Tabs className="mb-6" tabs={KINDS} value={kind} onChange={(k) => { setKind(k as Kind); setQr(null); setSaved(false); }} />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(340px,460px)]">
        <div className="grid gap-5">
          <Panel className="grid gap-4">
            {kind === "url" && (
              <Field label="Website or short link"><Input value={current.url} onChange={(e) => patch("url", e.target.value)} placeholder="https://example.com" /></Field>
            )}
            {kind === "text" && (
              <Field label="Text"><Textarea value={current.text} onChange={(e) => patch("text", e.target.value)} placeholder="Anything you want to share" /></Field>
            )}
            {kind === "email" && (
              <>
                <Field label="To"><Input type="email" value={current.to} onChange={(e) => patch("to", e.target.value)} placeholder="hello@example.com" /></Field>
                <Field label="Subject"><Input value={current.subject} onChange={(e) => patch("subject", e.target.value)} /></Field>
                <Field label="Message"><Textarea value={current.body} onChange={(e) => patch("body", e.target.value)} /></Field>
              </>
            )}
            {kind === "phone" && (
              <Field label="Phone number"><Input type="tel" value={current.number} onChange={(e) => patch("number", e.target.value)} placeholder="+1 555 123 4567" /></Field>
            )}
            {kind === "sms" && (
              <>
                <Field label="Phone number"><Input type="tel" value={current.number} onChange={(e) => patch("number", e.target.value)} placeholder="+1 555 123 4567" /></Field>
                <Field label="Message"><Textarea value={current.message} onChange={(e) => patch("message", e.target.value)} /></Field>
              </>
            )}
            {kind === "wifi" && (
              <>
                <Field label="Network name (SSID)"><Input value={current.ssid} onChange={(e) => patch("ssid", e.target.value)} /></Field>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Password"><Input value={current.password} onChange={(e) => patch("password", e.target.value)} disabled={current.security === "nopass"} /></Field>
                  <Field label="Security">
                    <Select value={current.security} onChange={(e) => patch("security", e.target.value)}>
                      <option value="WPA">WPA / WPA2</option>
                      <option value="WEP">WEP</option>
                      <option value="nopass">None</option>
                    </Select>
                  </Field>
                </div>
                <label className="flex items-center gap-2.5 text-sm text-fg2">
                  <input type="checkbox" checked={!!current.hidden} onChange={(e) => patch("hidden", e.target.checked)} className="h-4 w-4 accent-accent" />
                  Hidden network
                </label>
              </>
            )}
            {kind === "vcard" && (
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Full name"><Input value={current.name} onChange={(e) => patch("name", e.target.value)} /></Field>
                <Field label="Organization"><Input value={current.org} onChange={(e) => patch("org", e.target.value)} /></Field>
                <Field label="Job title"><Input value={current.title} onChange={(e) => patch("title", e.target.value)} /></Field>
                <Field label="Phone"><Input type="tel" value={current.phone} onChange={(e) => patch("phone", e.target.value)} /></Field>
                <Field label="Email"><Input type="email" value={current.email} onChange={(e) => patch("email", e.target.value)} /></Field>
                <Field label="Website"><Input value={current.url} onChange={(e) => patch("url", e.target.value)} /></Field>
                <Field label="Address" className="sm:col-span-2"><Input value={current.address} onChange={(e) => patch("address", e.target.value)} /></Field>
              </div>
            )}
            {kind === "file" && (
              <>
                <FileUpload files={fileList} onChange={setFileList} accept="image/*,application/pdf,.pdf" hint="We host it and encode the share link" />
                <div><Button onClick={generateFromFile} loading={busy}><FileUp className="h-4 w-4" /> Create share QR</Button></div>
              </>
            )}
            <Field label="Label" hint="Optional, shown in your saved codes">
              <Input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Front desk Wi-Fi" />
            </Field>
          </Panel>

          <Panel className="grid gap-5">
            <p className="text-sm font-medium text-fg">Style</p>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Foreground">
                <div className="flex items-center gap-2">
                  <input type="color" value={style.fg} onChange={(e) => setStyle({ ...style, fg: e.target.value })} className="h-10 w-12 cursor-pointer rounded-lg border border-fg/10 bg-transparent p-1" />
                  <Input value={style.fg} onChange={(e) => setStyle({ ...style, fg: e.target.value })} />
                </div>
              </Field>
              <Field label="Background">
                <div className="flex items-center gap-2">
                  <input type="color" value={style.bg === "transparent" ? "#ffffff" : style.bg} onChange={(e) => setStyle({ ...style, bg: e.target.value })} className="h-10 w-12 cursor-pointer rounded-lg border border-fg/10 bg-transparent p-1" />
                  <Input value={style.bg} onChange={(e) => setStyle({ ...style, bg: e.target.value })} />
                </div>
              </Field>
            </div>
            <Field label="Module shape">
              <Chips options={[{ id: "square", label: "Square" }, { id: "rounded", label: "Rounded" }, { id: "dots", label: "Dots" }]} value={style.shape ?? "square"} onChange={(shape) => setStyle({ ...style, shape })} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Error correction">
                <Select value={style.error_correction} onChange={(e) => setStyle({ ...style, error_correction: e.target.value as QrStyle["error_correction"] })}>
                  <option value="L">Low (7%)</option>
                  <option value="M">Medium (15%)</option>
                  <option value="Q">Quartile (25%)</option>
                  <option value="H">High (30%)</option>
                </Select>
              </Field>
              <Field label={`Size: ${style.size}px`}>
                <input type="range" min={128} max={2048} step={64} value={style.size} onChange={(e) => setStyle({ ...style, size: Number(e.target.value) })} className="mt-3 w-full accent-accent" />
              </Field>
              <Field label={`Margin: ${style.margin}`}>
                <input type="range" min={0} max={8} value={style.margin} onChange={(e) => setStyle({ ...style, margin: Number(e.target.value) })} className="mt-3 w-full accent-accent" />
              </Field>
            </div>
          </Panel>
        </div>

        <aside className="xl:sticky xl:top-24 xl:self-start">
          <Panel className="grid gap-4">
            <div
              className="relative grid aspect-square w-full place-items-center overflow-hidden rounded-xl border border-fg/10"
              style={{ background: style.bg === "transparent" ? "repeating-conic-gradient(var(--c-line) 0 25%, transparent 0 50%) 50% / 20px 20px" : style.bg }}
            >
              {qr ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={qr.image_data_url} alt="Generated QR code" className="h-full w-full object-contain" />
              ) : (
                <p className="px-6 text-center text-sm text-subtle">Fill in the details and your QR code appears here.</p>
              )}
              {busy && <Loader2 className="absolute right-3 top-3 h-4 w-4 animate-spin text-muted" />}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Button disabled={!qr} onClick={() => { if (!qr) return; download(qr.image_data_url, `qr-${kind}.png`); notify.success("PNG downloaded", `qr-${kind}.png`); }}><Download className="h-4 w-4" /> PNG</Button>
              <Button variant="secondary" disabled={!qr} onClick={() => { if (!qr) return; download(svgUrl, `qr-${kind}.svg`); notify.success("SVG downloaded", `qr-${kind}.svg`); }}><Download className="h-4 w-4" /> SVG</Button>
            </div>
            {user ? (
              <Button variant="secondary" disabled={!qr || saved} loading={saving} onClick={save}>
                <Save className="h-4 w-4" /> {saved ? "Saved to your dashboard" : "Save to dashboard"}
              </Button>
            ) : (
              qr && <SignInNudge what="and manage this QR code" note="Saved codes live in your dashboard." />
            )}
            {saved && <Link href="/dashboard/qr" className="text-center text-xs text-accent hover:underline">Open saved QR codes</Link>}
          </Panel>
        </aside>
      </div>
    </>
  );
}
