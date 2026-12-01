import type { Metadata } from "next";
import { Minimize2 } from "lucide-react";
import { PageShell } from "@/components/PageShell";
import { IMAGE_NAV, ToolSwitcher } from "@/components/ToolSwitcher";
import { ImageCompressTool } from "@/components/tools/ImageCompressTool";

export const metadata: Metadata = {
  title: 'Free Image Compressor: Reduce Image Size to Any KB',
  description: 'Compress JPG, PNG and WEBP images by quality or to an exact target size in KB or MB. Free, no sign-up, instant download.',
  alternates: { canonical: '/image/compress' },
};

export default function Page() {
  return (
    <PageShell
      eyebrow="Image compressor"
      icon={<Minimize2 className="h-3.5 w-3.5" />}
      title="Make images lighter, keep them sharp"
      lead="Pick a quality, or give a target size in KB or MB and we will find the best quality that fits."
    >
      <ToolSwitcher items={IMAGE_NAV} />
      <ImageCompressTool />
    </PageShell>
  );
}
