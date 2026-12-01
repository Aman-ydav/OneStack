"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { FileText, Link2, Scissors } from "lucide-react";
import {
  Badge, Bar, Button, Chart, Collapse, Count, Meter, Roll, Stage, Tabs, Text, Window, useReducedMotion,
} from "@/stageshow/kit";
import type { Act } from "@/stageshow/kit";
import { useTheme } from "@/components/ThemeProvider";
import "./bento.css";

// Tile plan (stageshow/references/bento.md), written before building:
//
//  Tile      Span  Kind        The one thing                              Loop (continuous)
//  Links     2x2   Hero UI     a new short link lands, clicks climb       link in, counts + chart climb, link out
//  Compress  1x1   Component   photos sliding through a compressor        4.2 MB to 380 KB, next photo, repeat
//  Stat      1x1   Stat        "0" accounts needed (inverted tile)        accounts leave one by one, then return
//  QR        1x1   Object      one QR code restyled                       square, rounded, dots + a scan line
//  Convert   1x1   Collection  format chips drifting against each other   marquee rows, one pair lit at a time
//  PDF       2x1   Diagram     pages merge, split and reorder             Merge > Split > Reorder, tabs follow
//  Dash      2x1   Component   files arriving, space saved rolling        file lands, total rolls, rows leave
//
// One window in the whole grid (the hero). Neighbors alternate kind across and
// down. Each picture is its own Stage at 1:1, pinned to the tile's bottom and
// cropped by the tile; copy is page text above it. Every loop starts after a
// small offset so no two tiles move on the same beat. Hover never adds a glow:
// the object in the tile moves (see bento.css).
//
// Images live in /public/img/bento (see docs/ASSETS.md). Each <Photo> falls
// back to a soft gradient until the file exists, so the grid is complete
// before any image is added.

// The look follows the site theme (light is the default).
function useStageLook() {
  const { theme } = useTheme();
  return { theme, palette: "accent" as const, accent: theme === "dark" ? "#818cf8" : "#4f46e5" };
}
const IMG = "/img/bento";

function Tile({
  area, title, text, children, light,
}: { area: string; title: ReactNode; text: ReactNode; children?: ReactNode; light?: boolean }) {
  return (
    <section className={`lb-tile lb-tile--${area}`} data-light={light || undefined}>
      <p className="lb-copy"><b>{title}</b> {text}</p>
      {children}
    </section>
  );
}

// The tile owns the crop: match its current width so a Stage never slices a
// picture before the tile edge.
function usePictureWidth() {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(340);
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return;
    const measure = () => setWidth(Math.max(1, Math.round(node.getBoundingClientRect().width)));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(node);
    return () => ro.disconnect();
  }, []);
  return [ref, width] as const;
}

/** A real photo from /public when present, a soft gradient until then. */
function Photo({ src, className, tone = 0 }: { src: string; className?: string; tone?: 0 | 1 | 2 }) {
  const ref = useRef<HTMLImageElement>(null);
  const [ok, setOk] = useState(true);
  useEffect(() => {
    const img = ref.current;
    if (img && img.complete && img.naturalWidth === 0) setOk(false);
  }, []);
  return (
    <span className={`lb-photo${className ? ` ${className}` : ""}`} data-tone={tone}>
      {ok && <img ref={ref} src={src} alt="" draggable={false} loading="lazy" onError={() => setOk(false)} />}
    </span>
  );
}

/* ---------------- Links (hero) ---------------- */

type HeroS = { p: 0 | 1 | 2 };
const HERO_BASE: HeroS = { p: 0 };
const HERO_END: HeroS = { p: 2 };
const OTHER_LINKS = [
  { name: 92, clicks: 24 },
  { name: 70, clicks: 28 },
  { name: 104, clicks: 22 },
  { name: 80, clicks: 26 },
];
const CH_A = [3, 5, 4, 9, 7, 12, 10, 16, 14, 22, 19, 28, 26, 36];
const CH_B = [3, 5, 4, 9, 7, 12, 10, 16, 14, 22, 24, 34, 40, 52];
const CH_C = [3, 5, 4, 9, 7, 12, 10, 16, 14, 22, 24, 34, 44, 64];
const CHARTS = [CH_A, CH_B, CH_C];
const HEAD = [312, 398, 421];
const NEW_CLICKS = [0, 86, 131];

// A new link arrives and clicks climb; the link then leaves and the numbers
// settle back with it (a seen cause, never a silent rewind).
const heroScript = async (a: Act<HeroS>) => {
  await a.wait(700);
  await a.set({ p: 1 });
  await a.wait(2500);
  await a.set({ p: 2 });
  await a.wait(2500);
  await a.set({ p: 0 });
  await a.wait(1100);
};

function LinksTile() {
  const [pic, width] = usePictureWidth();
  const showChart = width >= 430;
  const col = width < 560 ? 164 : 214; // chart column adapts so the hero still fits a narrower grid
  const win = Math.max(300, width - 28); // runs off the tile edge exactly, so the chart column stays whole
  return (
    <Tile area="hero" title="Short links with real analytics." text="Pick your own alias, set an expiry, and watch every click land.">
      <div ref={pic} className="lb-picture lb-picture--hero">
        <Stage<HeroS> width={width} height={480} initial={HERO_BASE} poster={HERO_END} play="loop" script={heroScript} className="lb-stage" {...useStageLook()}>
          {(s) => (
            <div className="lb-float">
              <Window url="onestack.app/dashboard/links" className="lb-window" style={{ width: win, height: 520 }} lights="grey" body={{ "data-crop": "" }}>
                <div className="lb-split">
                  <div className="lb-links">
                    <div className="lb-links-head">
                      <span className="lb-links-title">Links</span>
                      <Button size="small" variant="secondary">New link</Button>
                    </div>
                    <Collapse open={s.p >= 1} reveal="drop">
                      <div className="lb-link-row lb-link-row--new">
                        <span className="lb-link-ico"><Link2 size={14} /></span>
                        <span className="lb-link-body"><Text className="lb-link-name">onestack.app/spring</Text></span>
                        <span className="lb-link-meta"><Badge tone="accent">New</Badge></span>
                        <span className="lb-link-clicks"><Count value={NEW_CLICKS[s.p]} duration={1200} /></span>
                      </div>
                    </Collapse>
                    <div className="lb-link-row" data-real>
                      <span className="lb-link-ico"><Link2 size={14} /></span>
                      <span className="lb-link-body"><Text className="lb-link-name">onestack.app/launch</Text></span>
                      <span className="lb-link-meta"><Badge tone="success" dot>Live</Badge></span>
                      <span className="lb-link-clicks"><Count value={s.p >= 2 ? 1342 : 1284} duration={1200} /></span>
                    </div>
                    {OTHER_LINKS.map((l, i) => (
                      <div className="lb-link-row" key={i}>
                        <Bar w={26} h={26} r={8} tone={2} />
                        <Bar w={l.name} h={6} tone={3} />
                        <Bar w={l.clicks} h={6} tone={2} className="lb-link-meta" />
                      </div>
                    ))}
                    {[0, 1, 2].map((i) => (
                      <div className="lb-link-row" key={`f${i}`}>
                        <Bar w={26} h={26} r={8} tone={2} />
                        <Bar w={70 + i * 14} h={6} tone={3} />
                        <Bar w={22} h={6} tone={2} className="lb-link-meta" />
                      </div>
                    ))}
                  </div>
                  {showChart && (
                    <div className="lb-chart-col" style={{ width: col }}>
                      <span className="lb-chart-label">Clicks this week</span>
                      <span className="lb-chart-num"><Count value={HEAD[s.p]} duration={1200} /></span>
                      <Chart data={CHARTS[s.p]} width={col - 38} height={230} show area dot className="lb-chart" />
                    </div>
                  )}
                </div>
              </Window>
            </div>
          )}
        </Stage>
      </div>
    </Tile>
  );
}

/* ---------------- Compress (component) ---------------- */

type CompS = { pos: 0 | 1 | 2; a: boolean; b: boolean };
const COMP_BASE: CompS = { pos: 0, a: false, b: false };
const COMP_END: CompS = { pos: 0, a: true, b: false };
const FILES = [
  { name: "beach.jpg", from: 4200, to: 380, pct: "-91%", src: `${IMG}/photo-1.jpg`, tone: 0 as const },
  { name: "shot.png", from: 6800, to: 540, pct: "-92%", src: `${IMG}/photo-3.jpg`, tone: 1 as const },
];
const fmtSize = (kb: number) => (kb >= 1000 ? `${(kb / 1000).toFixed(1)} MB` : `${Math.round(kb)} KB`);

// A conveyor: photo one compresses, the belt moves, photo two compresses, the
// belt moves to a copy of photo one (identical to the start) and snaps home.
const compScript = async (a: Act<CompS>) => {
  await a.wait(400);
  await a.set({ a: true });
  await a.wait(2300);
  await a.set({ pos: 1 });
  await a.wait(900);
  await a.set({ b: true });
  await a.wait(2300);
  await a.set({ pos: 2 });
  await a.wait(1100);
  await a.snap({ pos: 0, a: false, b: false });
};

function FileCard({ f, done, slot }: { f: (typeof FILES)[number]; done: boolean; slot: number }) {
  return (
    <div className="lb-slot" style={{ left: `calc(${slot} * var(--w))` }}>
      <div className="lb-file">
        <div className="lb-file-top">
          <Photo src={f.src} tone={f.tone} className="lb-file-thumb" />
          <Text className="lb-file-name">{f.name}</Text>
          <span className="lb-file-size"><Count value={done ? f.to : f.from} format={fmtSize} duration={1200} /></span>
        </div>
        <div className="lb-file-row">
          <Meter value={done ? f.to / f.from : 1} className="lb-meter" />
          <Badge tone="success">{f.pct}</Badge>
        </div>
      </div>
    </div>
  );
}

function CompressTile() {
  const [pic, width] = usePictureWidth();
  return (
    <Tile area="compress" title="Hit any target size." text="Quality or kilobytes, you choose.">
      <div ref={pic} className="lb-picture lb-picture--small">
        <Stage<CompS> width={width} height={168} initial={COMP_BASE} poster={COMP_END} play="loop" script={compScript} className="lb-stage" {...useStageLook()}>
          {(s) => (
            <div className="lb-track" style={{ "--w": `${width}px`, "--pos": s.pos } as CSSProperties}>
              <FileCard f={FILES[0]} done={s.a} slot={0} />
              <FileCard f={FILES[1]} done={s.b} slot={1} />
              <FileCard f={FILES[0]} done={false} slot={2} />
            </div>
          )}
        </Stage>
      </div>
    </Tile>
  );
}

/* ---------------- Stat ---------------- */

const STAT_STEPS = [1100, 750, 750, 2600]; // 3, 2, 1, 0 accounts, then they come back
function StatTile() {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(3);
  useEffect(() => {
    const el = ref.current;
    if (!el || reduced) return;
    let t = 0;
    let visible = false;
    let i = 0;
    const tick = () => {
      setStep(i);
      t = window.setTimeout(() => { i = (i + 1) % STAT_STEPS.length; tick(); }, STAT_STEPS[i]);
    };
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !visible) { visible = true; i = 0; tick(); }
      if (!e.isIntersecting && visible) { visible = false; clearTimeout(t); }
    }, { threshold: 0.4 });
    io.observe(el);
    return () => { io.disconnect(); clearTimeout(t); };
  }, [reduced]);
  const left = 3 - step; // step 0 -> 3 accounts, 3 -> 0
  return (
    <section className="lb-tile lb-tile--stat" data-light>
      <div ref={ref} className="lb-stat">
        <span className="lb-ghosts" aria-hidden>
          {["A", "M", "J"].map((l, i) => (
            <span key={l} className="lb-ghost" data-gone={i >= left || undefined} style={{ transitionDelay: `${i * 70}ms` }}>{l}</span>
          ))}
        </span>
        <span className="lb-stat-lead">Accounts needed</span>
        <span className="lb-stat-number"><Count value={left} duration={700} /></span>
        <span className="lb-stat-label">Every tool works the moment you land. Sign in only to save.</span>
      </div>
    </section>
  );
}

/* ---------------- QR (object) ---------------- */

const N = 21;
function qrCells(): boolean[][] {
  let seed = 7;
  const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
  const grid = Array.from({ length: N }, () => Array.from({ length: N }, () => rnd() > 0.52));
  const finder = (r0: number, c0: number) => {
    for (let r = -1; r <= 7; r++) for (let c = -1; c <= 7; c++) {
      const rr = r0 + r, cc = c0 + c;
      if (rr < 0 || cc < 0 || rr >= N || cc >= N) continue;
      const edge = r === 0 || r === 6 || c === 0 || c === 6;
      const core = r >= 2 && r <= 4 && c >= 2 && c <= 4;
      grid[rr][cc] = r >= 0 && r <= 6 && c >= 0 && c <= 6 && (edge || core);
    }
  };
  finder(0, 0); finder(0, N - 7); finder(N - 7, 0);
  return grid;
}
const QR_CELLS = qrCells();

type QrS = { s: 0 | 1 | 2 };
const QR_KINDS = ["Link", "Wi-Fi", "Contact"];
const qrScript = async (a: Act<QrS>) => {
  await a.wait(900);
  await a.set({ s: 1 });
  await a.wait(1800);
  await a.set({ s: 2 });
  await a.wait(1800);
  await a.set({ s: 0 });
  await a.wait(1200);
};

function QrTile() {
  const [pic, width] = usePictureWidth();
  return (
    <Tile area="qr" title="QR for anything." text="Links, Wi-Fi, contacts.">
      <div ref={pic} className="lb-picture lb-picture--small">
        <Stage<QrS> width={width} height={168} initial={{ s: 0 }} poster={{ s: 1 }} play="loop" script={qrScript} className="lb-stage" {...useStageLook()}>
          {(s) => (
            <div className="lb-qr-wrap">
              <div className="lb-qr-hover">
                <div className="lb-qr" data-s={s.s}>
                  <svg viewBox={`0 0 ${N} ${N}`} aria-hidden>
                    <defs>
                      <linearGradient id="lb-qr-g1" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0" stopColor="#6366f1" />
                        <stop offset="1" stopColor="#06b6d4" />
                      </linearGradient>
                      <linearGradient id="lb-qr-g2" x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0" stopColor="#ec4899" />
                        <stop offset="1" stopColor="#8b5cf6" />
                      </linearGradient>
                    </defs>
                    {QR_CELLS.flatMap((row, r) =>
                      row.map((on, c) => (on ? <rect key={`${r}-${c}`} className="lb-qr-dot" x={c + 0.06} y={r + 0.06} width={0.88} height={0.88} /> : null)),
                    )}
                  </svg>
                  <span className="lb-scan" aria-hidden />
                </div>
              </div>
              <Badge tone="neutral" className="lb-qr-chip"><Roll>{QR_KINDS[s.s]}</Roll></Badge>
            </div>
          )}
        </Stage>
      </div>
    </Tile>
  );
}

/* ---------------- Convert (collection) ---------------- */

type Chipdef = { t: string; img?: string };
const CONVERT_ROWS: Chipdef[][] = [
  [{ t: "DOCX" }, { t: "PDF" }, { t: "TXT" }, { t: "RTF" }],
  [{ t: "PNG", img: `${IMG}/photo-2.jpg` }, { t: "WEBP", img: `${IMG}/photo-2.jpg` }, { t: "JPG" }, { t: "TIFF" }],
  [{ t: "PPTX" }, { t: "PDF" }, { t: "XLSX" }, { t: "CSV" }],
];
type ConvS = { hot: number };
const convScript = async (a: Act<ConvS>) => {
  for (let i = 1; i < 4; i++) {
    await a.wait(1000);
    await a.set({ hot: i });
  }
  await a.wait(1000);
  await a.set({ hot: 0 });
};

function MarqueeRow({ chips, hot, dir, speed }: { chips: Chipdef[]; hot: number; dir: "l" | "r"; speed: number }) {
  const copy = (key: string, hidden?: boolean) => (
    <div className="lb-marq-set" key={key} aria-hidden={hidden || undefined}>
      {chips.map((c, j) => (
        <span key={`${c.t}-${j}`} className="lb-marq-item">
          {j > 0 && <span className="lb-arrow" />}
          <span className="lb-fmt" data-hot={j === hot % chips.length || undefined}>
            {c.img && <Photo src={c.img} className="lb-fmt-img" tone={2} />}
            {c.t}
          </span>
        </span>
      ))}
    </div>
  );
  return (
    <div className="lb-marq" data-dir={dir} style={{ "--speed": `${speed}s` } as CSSProperties}>
      {copy("a")}
      {copy("b", true)}
    </div>
  );
}

function ConvertTile() {
  const [pic, width] = usePictureWidth();
  return (
    <Tile area="convert" title="Any format to any format." text="Documents and images.">
      <div ref={pic} className="lb-picture lb-picture--small">
        <Stage<ConvS> width={width} height={168} initial={{ hot: 0 }} poster={{ hot: 1 }} play="loop" script={convScript} className="lb-stage" {...useStageLook()}>
          {(s) => (
            <div className="lb-convert">
              <MarqueeRow chips={CONVERT_ROWS[0]} hot={s.hot} dir="l" speed={26} />
              <MarqueeRow chips={CONVERT_ROWS[1]} hot={s.hot + 1} dir="r" speed={32} />
              <MarqueeRow chips={CONVERT_ROWS[2]} hot={s.hot + 2} dir="l" speed={22} />
            </div>
          )}
        </Stage>
      </div>
    </Tile>
  );
}

/* ---------------- PDF (diagram) ---------------- */

type PdfS = { p: 0 | 1 | 2 | 3 };
const PDF_TAB = [0, 0, 1, 2];
const PDF_ORDER = [2, 0, 1]; // reorder: page 3 jumps to the front
// Merge, split and reorder, one after the other. The tabs name what the pages are doing.
const pdfScript = async (a: Act<PdfS>) => {
  await a.wait(1300);
  await a.set({ p: 1 });
  await a.wait(2300);
  await a.set({ p: 2 });
  await a.wait(2300);
  await a.set({ p: 3 });
  await a.wait(2600);
  await a.set({ p: 0 });
  await a.wait(500);
};

function PdfTile() {
  const [pic, width] = usePictureWidth();
  const PAD = 28;
  const compact = width < 480;
  const PW = Math.max(54, Math.min(84, Math.floor((width - PAD * 2 - 28) / 3)));
  const PH = Math.round(PW * 1.3);
  const TOP = 46;
  const gap = Math.max(10, Math.min(18, Math.round((width - PAD * 2 - PW * 3) / 2)));
  const apart = (i: number) => PAD + i * (PW + gap);
  const cx = apart(1);
  const span = width - PAD * 2 - PW;
  const spread = (slot: number) => PAD + (slot * span) / 2;

  const place = (i: number, p: number) => {
    if (p === 0) return { x: apart(i), y: 0, r: 0 };
    if (p === 1) return { x: cx + (i - 1) * 7, y: (1 - i) * 5, r: (i - 1) * 3 };
    if (p === 2) return { x: spread(i), y: 0, r: 0 };
    return { x: spread(PDF_ORDER.indexOf(i)), y: i === 2 ? -10 : 0, r: i === 2 ? -3 : 0 };
  };
  const cutX = (k: number) => spread(k) + PW + (span / 2 - PW) / 2;

  return (
    <Tile area="pdf" title="Merge, split and reorder." text="Page by page, in seconds.">
      <div ref={pic} className="lb-picture lb-picture--wide">
        <Stage<PdfS> width={width} height={176} initial={{ p: 0 }} poster={{ p: 3 }} play="loop" script={pdfScript} className="lb-stage" {...useStageLook()}>
          {(s) => (
            <>
              <div className="lb-pdf-tabs" style={{ left: PAD }}>
                <Tabs items={["Merge", "Split", "Reorder"]} value={PDF_TAB[s.p]} />
              </div>

              {[0, 1].map((k) => (
                <span key={`cut${k}`} className="lb-cut" data-on={s.p >= 2 || undefined} style={{ left: cutX(k), top: TOP - 8, height: PH + 16 }}>
                  {k === 0 && <span className="lb-cut-ico"><Scissors size={12} /></span>}
                </span>
              ))}

              {[0, 1, 2].map((i) => {
                const q = place(i, s.p);
                return (
                  <div
                    key={i}
                    className="lb-pg"
                    style={{
                      left: 0, top: TOP, width: PW, height: PH, zIndex: i === 2 && s.p === 3 ? 4 : i,
                      transform: `translate(${q.x}px, ${q.y}px) rotate(${q.r}deg)`,
                      transitionDelay: `${i * 70}ms`,
                    }}
                  >
                    <div className="lb-pg-in" style={{ "--i": i } as CSSProperties}>
                      <span className="lb-pg-lines"><Bar w={PW * 0.5} h={3} tone={4} /><Bar w={PW * 0.7} h={2} tone={2} /><Bar w={PW * 0.6} h={2} tone={2} /></span>
                      <Photo src={`${IMG}/pdf-page-${i + 1}.png`} className="lb-pg-img" tone={2} />
                      <span className="lb-pg-no">{i + 1}</span>
                    </div>
                  </div>
                );
              })}

              {!compact && (
                <div className="lb-merged" data-on={s.p === 1 || undefined} style={{ left: cx + PW + 46, top: TOP + 14 }}>
                  <span className="lb-merged-head">
                    <FileText size={15} color="#c7d2fe" />
                    <Text className="lb-merged-name">merged.pdf</Text>
                  </span>
                  <Bar w={110} h={4} tone={2} />
                  <Badge tone="accent">3 pages</Badge>
                </div>
              )}
            </>
          )}
        </Stage>
      </div>
    </Tile>
  );
}

/* ---------------- Dashboard (component) ---------------- */

type DashS = { n: 0 | 1 | 2 };
const GB = (n: number) => `${(n / 10).toFixed(1)} GB`;
const SAVED = [180, 186, 191];
const dashScript = async (a: Act<DashS>) => {
  await a.wait(900);
  await a.set({ n: 1 });
  await a.wait(1700);
  await a.set({ n: 2 });
  await a.wait(2400);
  await a.set({ n: 1 });
  await a.wait(110);
  await a.set({ n: 0 });
  await a.wait(1200);
};
const DASH_ROWS = [
  { src: `${IMG}/photo-1.jpg`, tone: 0 as const, w: 86, v: 0.92 },
  { src: `${IMG}/photo-2.jpg`, tone: 1 as const, w: 74, v: 0.64 },
  { src: `${IMG}/photo-3.jpg`, tone: 2 as const, w: 62, v: 0.38 },
];

function DashTile() {
  const [pic, width] = usePictureWidth();
  return (
    <Tile area="dash" title="Everything you save stays put." text="Links, codes and files, with a usage view.">
      <div ref={pic} className="lb-picture lb-picture--wide">
        <Stage<DashS> width={width} height={176} initial={{ n: 0 }} poster={{ n: 2 }} play="loop" script={dashScript} className="lb-stage" {...useStageLook()}>
          {(s) => (
            <div className="lb-dash">
              <div className="lb-dash-head">
                <span className="lb-dash-label">Space saved this month</span>
                <span className="lb-dash-num"><Count value={SAVED[s.n]} format={GB} duration={1100} /></span>
              </div>
              <Collapse open={s.n >= 2} reveal="drop">
                <div className="lb-dash-row">
                  <span className="lb-dash-doc"><FileText size={14} /></span>
                  <Text className="lb-dash-name">invoice.pdf</Text>
                  <Meter value={s.n >= 2 ? 0.8 : 0} className="lb-meter" tone="success" />
                </div>
              </Collapse>
              <Collapse open={s.n >= 1} reveal="drop">
                <div className="lb-dash-row">
                  <span className="lb-dash-doc"><Link2 size={14} /></span>
                  <Bar w={90} h={5} tone={3} />
                  <Meter value={s.n >= 1 ? 0.55 : 0} className="lb-meter" />
                </div>
              </Collapse>
              {DASH_ROWS.map((r, i) => (
                <div className="lb-dash-row" key={i}>
                  <Photo src={r.src} tone={r.tone} className="lb-dash-thumb" />
                  <Bar w={r.w} h={5} tone={3} />
                  <Meter value={r.v} className="lb-meter" tone={i === 0 ? "success" : undefined} />
                </div>
              ))}
            </div>
          )}
        </Stage>
      </div>
    </Tile>
  );
}

export function Bento() {
  return (
    <div className="lb-grid">
      <LinksTile />
      <CompressTile />
      <StatTile />
      <QrTile />
      <ConvertTile />
      <PdfTile />
      <DashTile />
    </div>
  );
}
