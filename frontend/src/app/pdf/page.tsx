import type { Metadata } from "next";
import { FileStack } from "lucide-react";
import { PageShell } from "@/components/PageShell";
import { ToolSwitcher } from "@/components/ToolSwitcher";
import { PdfSuite } from "@/components/tools/PdfTools";
import { PDF_NAV } from "./nav";

export const metadata: Metadata = {
  title: "Free PDF Tools: Merge, Split, Rotate, Reorder, PDF to Image",
  description:
    "Merge PDFs, split pages, rotate, reorder, extract text, convert PDF to images and images to PDF online. Free, no sign-up, instant download.",
  alternates: { canonical: "/pdf" },
};

export default function Page() {
  return (
    <PageShell
      eyebrow="PDF tools"
      icon={<FileStack className="h-3.5 w-3.5" />}
      title="Everything you need to handle a PDF"
      lead="Merge, split, rotate, reorder, turn pages into images, pull out text, or build a PDF from pictures."
    >
      <ToolSwitcher items={PDF_NAV} />
      <PdfSuite />
    </PageShell>
  );
}
