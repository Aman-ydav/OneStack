import type { Metadata } from "next";
import { FileDown } from "lucide-react";
import { PageShell } from "@/components/PageShell";
import { ToolSwitcher } from "@/components/ToolSwitcher";
import { PDF_NAV } from "../nav";
import { PdfCompressTool } from "@/components/tools/PdfCompressTool";

export const metadata: Metadata = {
  title: 'Free PDF Compressor: Reduce PDF File Size Online',
  description: 'Shrink PDF files for email and uploads. Choose a compression level or a target size in KB. Free, no sign-up, instant download.',
  alternates: { canonical: '/pdf/compress' },
};

export default function Page() {
  return (
    <PageShell
      eyebrow="PDF compressor"
      icon={<FileDown className="h-3.5 w-3.5" />}
      title="Shrink PDFs for upload and sharing"
      lead="Embedded images are optimized and the file is rewritten for the smallest size. Compare before and after instantly."
    >
      <ToolSwitcher items={PDF_NAV} />
      <PdfCompressTool />
    </PageShell>
  );
}
