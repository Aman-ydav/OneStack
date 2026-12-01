"use client";

import { useState } from "react";
import { FileStack, FileText, Image as ImageIcon, Merge, RotateCw, Scissors, ListOrdered } from "lucide-react";
import { ToolRunner } from "@/components/ToolRunner";
import { Tabs } from "@/components/aceternity/tabs";
import { Chips, Field, Input } from "@/components/ui";

export const PDF = "application/pdf,.pdf";
export const IMG = "image/png,image/jpeg,image/webp,image/bmp,image/tiff,image/gif";

export function MergeTool() {
  return (
    <ToolRunner
      key="merge" path="pdf/merge" accept={PDF} minFiles={2} submitLabel="Merge PDFs"
      hint="Add 2 or more PDFs. They merge in the order listed."
      buildFields={() => ({})}
    />
  );
}

export function SplitTool() {
  const [mode, setMode] = useState("ranges");
  const [ranges, setRanges] = useState("1-3,5");
  const [every, setEvery] = useState("2");
  return (
    <ToolRunner
      key="split" path="pdf/split" fileField="file" multiple={false} accept={PDF} submitLabel="Split PDF"
      validate={() => (mode === "ranges" && !ranges.trim() ? "Enter page ranges like 1-3,5." : null)}
      buildFields={() => ({ mode, ranges: mode === "ranges" ? ranges : undefined, every: mode === "every" ? every : undefined })}
    >
      <Field label="Split mode">
        <Chips
          options={[{ id: "ranges", label: "By ranges" }, { id: "every", label: "Every N pages" }, { id: "each", label: "Each page" }]}
          value={mode} onChange={setMode}
        />
      </Field>
      {mode === "ranges" && (
        <Field label="Page ranges" hint="One output file per range, e.g. 1-3,5,7-9">
          <Input value={ranges} onChange={(e) => setRanges(e.target.value)} />
        </Field>
      )}
      {mode === "every" && (
        <Field label="Pages per file"><Input inputMode="numeric" value={every} onChange={(e) => setEvery(e.target.value.replace(/\D/g, ""))} /></Field>
      )}
    </ToolRunner>
  );
}

export function RotateTool() {
  const [angle, setAngle] = useState("90");
  const [pages, setPages] = useState("");
  return (
    <ToolRunner
      key="rotate" path="pdf/rotate" fileField="file" multiple={false} accept={PDF} submitLabel="Rotate"
      buildFields={() => ({ angle, pages: pages || undefined })}
    >
      <Field label="Rotate by">
        <Chips options={[{ id: "90", label: "90° right" }, { id: "180", label: "180°" }, { id: "270", label: "90° left" }]} value={angle} onChange={setAngle} />
      </Field>
      <Field label="Pages" hint="Leave empty to rotate every page. Example: 1,3-4">
        <Input value={pages} onChange={(e) => setPages(e.target.value)} placeholder="All pages" />
      </Field>
    </ToolRunner>
  );
}

export function OrganizeTool() {
  const [order, setOrder] = useState("");
  return (
    <ToolRunner
      key="organize" path="pdf/organize" fileField="file" multiple={false} accept={PDF} submitLabel="Reorder pages"
      validate={() => (!order.trim() ? "Enter the new page order." : null)}
      buildFields={() => ({ order })}
    >
      <Field label="New page order" hint="Use source page numbers, e.g. 3,1,2. Pages you leave out are deleted.">
        <Input value={order} onChange={(e) => setOrder(e.target.value)} placeholder="3,1,2" />
      </Field>
    </ToolRunner>
  );
}

export function ToImagesTool({ defaultFormat = "png" }: { defaultFormat?: string } = {}) {
  const [format, setFormat] = useState(defaultFormat);
  const [dpi, setDpi] = useState(150);
  const [pages, setPages] = useState("");
  return (
    <ToolRunner
      key="to-images" path="pdf/to-images" fileField="file" multiple={false} accept={PDF} submitLabel="Convert to images"
      buildFields={() => ({ format, dpi, pages: pages || undefined })}
    >
      <Field label="Image format">
        <Chips options={[{ id: "png", label: "PNG" }, { id: "jpg", label: "JPG" }, { id: "webp", label: "WEBP" }]} value={format} onChange={setFormat} />
      </Field>
      <Field label={`Resolution: ${dpi} DPI`}>
        <input type="range" min={72} max={300} step={6} value={dpi} onChange={(e) => setDpi(Number(e.target.value))} className="w-full accent-accent" />
      </Field>
      <Field label="Pages" hint="Optional, e.g. 1-3">
        <Input value={pages} onChange={(e) => setPages(e.target.value)} placeholder="All pages" />
      </Field>
    </ToolRunner>
  );
}

export function ExtractTextTool() {
  return (
    <ToolRunner
      key="extract" path="pdf/extract-text" fileField="file" multiple={false} accept={PDF}
      submitLabel="Extract text" buildFields={() => ({})}
    />
  );
}

export function FromImagesTool() {
  const [size, setSize] = useState("fit");
  return (
    <ToolRunner
      key="from-images" path="pdf/from-images" accept={IMG} submitLabel="Create PDF"
      hint="Images become pages in the order listed."
      buildFields={() => ({ page_size: size })}
    >
      <Field label="Page size">
        <Chips options={[{ id: "fit", label: "Fit to image" }, { id: "a4", label: "A4" }, { id: "letter", label: "Letter" }]} value={size} onChange={setSize} />
      </Field>
    </ToolRunner>
  );
}

const TABS = [
  { id: "merge", label: "Merge", icon: <Merge className="h-3.5 w-3.5" />, node: <MergeTool /> },
  { id: "split", label: "Split", icon: <Scissors className="h-3.5 w-3.5" />, node: <SplitTool /> },
  { id: "rotate", label: "Rotate", icon: <RotateCw className="h-3.5 w-3.5" />, node: <RotateTool /> },
  { id: "organize", label: "Organize", icon: <ListOrdered className="h-3.5 w-3.5" />, node: <OrganizeTool /> },
  { id: "to-images", label: "To images", icon: <ImageIcon className="h-3.5 w-3.5" />, node: <ToImagesTool /> },
  { id: "from-images", label: "From images", icon: <FileStack className="h-3.5 w-3.5" />, node: <FromImagesTool /> },
  { id: "extract", label: "Extract text", icon: <FileText className="h-3.5 w-3.5" />, node: <ExtractTextTool /> },
];

export function PdfSuite() {
  const [tab, setTab] = useState("merge");
  const active = TABS.find((t) => t.id === tab)!;
  return (
    <>
      <Tabs
        className="mb-5"
        tabs={TABS.map(({ id, label, icon }) => ({ id, label, icon }))}
        value={tab}
        onChange={setTab}
      />
      {active.node}
    </>
  );
}
