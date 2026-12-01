import type { Metadata } from "next";
import { Scaling } from "lucide-react";
import { PageShell } from "@/components/PageShell";
import { IMAGE_NAV, ToolSwitcher } from "@/components/ToolSwitcher";
import { ImageResizeTool } from "@/components/tools/ImageResizeTool";

export const metadata: Metadata = {
  title: 'Free Image Resizer: Resize to Exact Pixels or Percent',
  description: 'Resize images to exact width and height in pixels or by percentage. Keep the aspect ratio, batch resize, no sign-up.',
  alternates: { canonical: '/image/resize' },
};

export default function Page() {
  return (
    <PageShell
      eyebrow="Image resizer"
      icon={<Scaling className="h-3.5 w-3.5" />}
      title="Resize to exact dimensions"
      lead="Set a width and height in pixels, or scale by percentage. Keep the aspect ratio or break it on purpose."
    >
      <ToolSwitcher items={IMAGE_NAV} />
      <ImageResizeTool />
    </PageShell>
  );
}
