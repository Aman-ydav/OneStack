"use client";

import { useState } from "react";
import { Minimize2 } from "lucide-react";
import { ToolRunner } from "@/components/ToolRunner";
import { Chips, Field, Input, Select } from "@/components/ui";

export function ImageCompressTool({ targetKb, format: presetFormat = "keep" }: { targetKb?: number; format?: string } = {}) {
  const [mode, setMode] = useState<"quality" | "target">(targetKb ? "target" : "quality");
  const [quality, setQuality] = useState(75);
  const [targetValue, setTargetValue] = useState(String(targetKb ?? 200));
  const [unit, setUnit] = useState<"kb" | "mb">("kb");
  const [format, setFormat] = useState(presetFormat);
  const [maxWidth, setMaxWidth] = useState("");

  return (
    <>
      <ToolRunner
        path="image/compress"
        accept="image/*"
        submitLabel="Compress"
        validate={() => (mode === "target" && !Number(targetValue) ? "Enter a target size." : null)}
        buildFields={() => ({
          quality: mode === "quality" ? quality : undefined,
          target_kb: mode === "target" ? Math.round(Number(targetValue) * (unit === "mb" ? 1024 : 1)) : undefined,
          format,
          max_width: maxWidth || undefined,
        })}
      >
        <Field label="Optimize by">
          <Chips
            options={[{ id: "quality", label: "Quality" }, { id: "target", label: "Target size" }]}
            value={mode}
            onChange={setMode}
          />
        </Field>
        {mode === "quality" ? (
          <Field label={`Quality: ${quality}`} hint="Lower is smaller. 70-80 is a good balance.">
            <input type="range" min={1} max={100} value={quality} onChange={(e) => setQuality(Number(e.target.value))} className="w-full accent-accent" />
          </Field>
        ) : (
          <div className="grid grid-cols-[1fr_6rem] gap-3">
            <Field label="Target size"><Input inputMode="decimal" value={targetValue} onChange={(e) => setTargetValue(e.target.value.replace(/[^\d.]/g, ""))} /></Field>
            <Field label="Unit">
              <Select value={unit} onChange={(e) => setUnit(e.target.value as "kb" | "mb")}>
                <option value="kb">KB</option>
                <option value="mb">MB</option>
              </Select>
            </Field>
          </div>
        )}
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Output format">
            <Select value={format} onChange={(e) => setFormat(e.target.value)}>
              <option value="keep">Keep original</option>
              <option value="jpg">JPG</option>
              <option value="webp">WEBP</option>
              <option value="png">PNG</option>
            </Select>
          </Field>
          <Field label="Max width (px)" hint="Optional">
            <Input inputMode="numeric" placeholder="e.g. 1920" value={maxWidth} onChange={(e) => setMaxWidth(e.target.value.replace(/\D/g, ""))} />
          </Field>
        </div>
      </ToolRunner>
    </>
  );
}
