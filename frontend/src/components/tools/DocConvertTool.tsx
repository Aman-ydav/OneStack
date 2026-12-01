"use client";

import { useEffect, useState } from "react";
import { FileOutput } from "lucide-react";
import { ToolRunner } from "@/components/ToolRunner";
import { Chips, Field } from "@/components/ui";
import { docFormats } from "@/lib/api";

const FALLBACK: Record<string, string[]> = {
  docx: ["pdf", "txt"],
  pptx: ["pdf", "txt"],
  xlsx: ["pdf", "csv"],
  txt: ["pdf", "docx"],
  pdf: ["docx", "txt"],
  csv: ["xlsx", "pdf"],
};

export function DocConvertTool({ source: presetSource, defaultTarget = "pdf" }: { source?: string; defaultTarget?: string } = {}) {
  const [formats, setFormats] = useState(FALLBACK);
  const [source, setSource] = useState<string | null>(presetSource ?? null);
  const [target, setTarget] = useState(defaultTarget);

  useEffect(() => {
    docFormats().then(setFormats).catch(() => undefined);
  }, []);

  const options = source && formats[source] ? formats[source] : [];
  const effective = options.includes(target) ? target : options[0] ?? defaultTarget;
  const accept = presetSource ? `.${presetSource}` : Object.keys(formats).map((e) => `.${e}`).join(",");

  return (
    <>
      <ToolRunner
        path="docs/convert"
        fileField="file"
        multiple={false}
        accept={accept}
        hint={presetSource ? `${presetSource.toUpperCase()} files` : "DOCX, PPTX, XLSX, TXT, CSV or PDF"}
        submitLabel={`Convert to ${effective.toUpperCase()}`}
        validate={(files) => {
          const ext = files[0].name.split(".").pop()?.toLowerCase() ?? "";
          if (!formats[ext]) return `.${ext} files are not supported.`;
          return null;
        }}
        onFilesChange={(f) => setSource(f[0]?.name.includes(".") ? f[0].name.split(".").pop()!.toLowerCase() : null)}
        buildFields={() => ({ target: effective })}
      >
        <Field label="Convert to" hint={source ? `Source detected: .${source}` : "Add a file to see supported formats."}>
          <Chips
            options={(options.length ? options : ["pdf"]).map((o) => ({ id: o, label: o.toUpperCase() }))}
            value={effective}
            onChange={setTarget}
          />
        </Field>
      </ToolRunner>
    </>
  );
}
