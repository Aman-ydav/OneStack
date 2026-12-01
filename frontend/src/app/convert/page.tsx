import type { Metadata } from "next";
import { FileOutput } from "lucide-react";
import { PageShell } from "@/components/PageShell";
import { ToolSwitcher } from "@/components/ToolSwitcher";
import { PDF_NAV } from "../pdf/nav";
import { DocConvertTool } from "@/components/tools/DocConvertTool";

export const metadata: Metadata = {
  title: 'Free Document Converter: Word, Excel, PowerPoint, PDF',
  description: 'Convert DOCX, PPTX, XLSX, TXT, CSV and PDF files online. Word to PDF, Excel to PDF, PDF to Word and more. Free, no sign-up.',
  alternates: { canonical: '/convert' },
};

export default function Page() {
  return (
    <PageShell
      eyebrow="Document converter"
      icon={<FileOutput className="h-3.5 w-3.5" />}
      title="Convert Word, Excel, PowerPoint, text and PDF"
      lead="Turn documents into PDFs, and PDFs into editable files. Pick a file and we will offer the formats it supports."
    >
      <ToolSwitcher items={PDF_NAV} />
      <DocConvertTool />
    </PageShell>
  );
}
