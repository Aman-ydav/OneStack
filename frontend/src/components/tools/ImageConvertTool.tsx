"use client";

import { useState } from "react";
import { Image as ImageIcon } from "lucide-react";
import { ToolRunner } from "@/components/ToolRunner";
import { Chips, Field } from "@/components/ui";

const FORMATS = ["png", "jpg", "jpeg", "webp", "bmp", "tiff", "gif"].map((f) => ({ id: f, label: f.toUpperCase() }));

export function ImageConvertTool({ defaultFormat = "webp", accept = "image/*", hint = "PNG, JPG, WEBP, BMP, TIFF, GIF" }: { defaultFormat?: string; accept?: string; hint?: string } = {}) {
  const [format, setFormat] = useState(defaultFormat);
  return (
    <>
      <ToolRunner
        path="image/convert"
        accept={accept}
        hint={hint}
        submitLabel="Convert"
        buildFields={() => ({ format })}
      >
        <Field label="Convert to">
          <Chips options={FORMATS} value={format} onChange={setFormat} />
        </Field>
      </ToolRunner>
    </>
  );
}
