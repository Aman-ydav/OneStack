import type { Metadata } from "next";
import { Image as ImageIcon } from "lucide-react";
import { PageShell } from "@/components/PageShell";
import { IMAGE_NAV, ToolSwitcher } from "@/components/ToolSwitcher";
import { ImageConvertTool } from "@/components/tools/ImageConvertTool";

export const metadata: Metadata = {
  title: 'Free Image Converter: PNG, JPG, WEBP, BMP, TIFF, GIF',
  description: 'Convert images between PNG, JPG, WEBP, BMP, TIFF and GIF online for free. Batch convert, no sign-up, instant download.',
  alternates: { canonical: '/image/convert' },
};

export default function Page() {
  return (
    <PageShell
      eyebrow="Image converter"
      icon={<ImageIcon className="h-3.5 w-3.5" />}
      title="Convert images between formats"
      lead="PNG, JPG, JPEG, WEBP, BMP, TIFF and GIF. Drop several files and convert them all at once."
    >
      <ToolSwitcher items={IMAGE_NAV} />
      <ImageConvertTool />
    </PageShell>
  );
}
