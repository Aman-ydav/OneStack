"use client";

import { useState } from "react";
import { FileDown } from "lucide-react";
import { ToolRunner } from "@/components/ToolRunner";
import { Chips, Field, Input } from "@/components/ui";

export function PdfCompressTool({ level: presetLevel = "medium", targetKb }: { level?: string; targetKb?: number } = {}) {
  const [level, setLevel] = useState(presetLevel);
  const [target, setTarget] = useState(targetKb ? String(targetKb) : "");
  return (
    <>
      <ToolRunner
        path="pdf/compress"
        fileField="file"
        multiple={false}
        accept="application/pdf,.pdf"
        submitLabel="Compress PDF"
        buildFields={() => ({ level, target_kb: target || undefined })}
      >
        <Field label="Compression level">
          <Chips
            options={[
              { id: "low", label: "Low (best quality)" },
              { id: "medium", label: "Medium" },
              { id: "high", label: "High (smallest)" },
            ]}
            value={level}
            onChange={setLevel}
          />
        </Field>
        <Field label="Target size (KB)" hint="Optional. We will get as close as we can.">
          <Input inputMode="numeric" placeholder="e.g. 500" value={target} onChange={(e) => setTarget(e.target.value.replace(/\D/g, ""))} />
        </Field>
      </ToolRunner>
    </>
  );
}
