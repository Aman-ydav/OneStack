import { ImageResponse } from "next/og";
import { LOGO_COLOR, LOGO_PATH, LOGO_VIEWBOX } from "@/lib/seo/logo";
import { ALL_PAGES, GROUP_LABEL, getPage } from "@/lib/seo/pages";

export const alt = "OneStack free online tool";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const generateStaticParams = () => ALL_PAGES.map((p) => ({ slug: p.slug }));

/** A social card per landing page, generated at build time so shared links always look right. */
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const page = getPage((await params).slug);
  const title = page?.h1 ?? "OneStack";
  const group = page ? GROUP_LABEL[page.group] : "Free online tools";
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, background: "#ffffff", color: "#0a0a12" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 34, fontWeight: 700 }}>
          <svg width="52" height="52" viewBox={LOGO_VIEWBOX}><path d={LOGO_PATH} fill={LOGO_COLOR} fillRule="evenodd" /></svg>
          OneStack
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ fontSize: 28, color: "#4f46e5", fontWeight: 600, letterSpacing: 2, textTransform: "uppercase" }}>{group}</div>
          <div style={{ fontSize: 92, fontWeight: 800, lineHeight: 1.02, letterSpacing: -3 }}>{title}</div>
        </div>
        <div style={{ display: "flex", gap: 14, fontSize: 28, color: "#5a5a6b" }}>
          <span>Free</span><span>•</span><span>No sign-up</span><span>•</span><span>Instant download</span>
        </div>
      </div>
    ),
    size,
  );
}
