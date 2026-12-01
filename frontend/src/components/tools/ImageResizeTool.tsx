"use client";

import { useState } from "react";
import { Scaling } from "lucide-react";
import { ToolRunner } from "@/components/ToolRunner";
import { Chips, Field, Input, Select } from "@/components/ui";

export function ImageResizeTool() {
  const [mode, setMode] = useState<"pixels" | "percent">("pixels");
  const [width, setWidth] = useState("");
  const [height, setHeight] = useState("");
  const [percent, setPercent] = useState("50");
  const [keep, setKeep] = useState(true);
  const [format, setFormat] = useState("");

  return (
    <>
      <ToolRunner
        path="image/resize"
        accept="image/*"
        submitLabel="Resize"
        validate={() =>
          mode === "pixels" && !width && !height ? "Enter a width, a height, or both." : null
        }
        buildFields={() => ({
          mode,
          width: mode === "pixels" ? width : undefined,
          height: mode === "pixels" ? height : undefined,
          percent: mode === "percent" ? percent : undefined,
          keep_aspect: keep,
          format: format || undefined,
        })}
      >
        <Field label="Resize by">
          <Chips
            options={[{ id: "pixels", label: "Pixels" }, { id: "percent", label: "Percent" }]}
            value={mode}
            onChange={setMode}
          />
        </Field>
        {mode === "pixels" ? (
          <div className="grid grid-cols-2 gap-3">
            <Field label="Width (px)"><Input inputMode="numeric" placeholder="1280" value={width} onChange={(e) => setWidth(e.target.value.replace(/\D/g, ""))} /></Field>
            <Field label="Height (px)"><Input inputMode="numeric" placeholder="auto" value={height} onChange={(e) => setHeight(e.target.value.replace(/\D/g, ""))} /></Field>
          </div>
        ) : (
          <Field label={`Scale: ${percent}%`}>
            <input type="range" min={5} max={200} value={percent} onChange={(e) => setPercent(e.target.value)} className="w-full accent-accent" />
          </Field>
        )}
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex items-center gap-2.5 text-sm text-fg2">
            <input type="checkbox" checked={keep} onChange={(e) => setKeep(e.target.checked)} className="h-4 w-4 accent-accent" />
            Keep aspect ratio
          </label>
          <Field label="Output format">
            <Select value={format} onChange={(e) => setFormat(e.target.value)}>
              <option value="">Same as original</option>
              <option value="png">PNG</option>
              <option value="jpg">JPG</option>
              <option value="webp">WEBP</option>
            </Select>
          </Field>
        </div>
      </ToolRunner>
    </>
  );
}
