import { ImageResponse } from "next/og";
import { LOGO_COLOR, LOGO_PATH, LOGO_VIEWBOX } from "@/lib/seo/logo";

export const alt = "OneStack: free online PDF, image and QR tools";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 72, background: "#ffffff", color: "#0a0a12" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 34, fontWeight: 700 }}>
          <svg width="52" height="52" viewBox={LOGO_VIEWBOX}><path d={LOGO_PATH} fill={LOGO_COLOR} fillRule="evenodd" /></svg>
          OneStack
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div style={{ fontSize: 96, fontWeight: 800, lineHeight: 1.02, letterSpacing: -3 }}>Every link, file and QR code.</div>
          <div style={{ fontSize: 96, fontWeight: 800, lineHeight: 1.02, letterSpacing: -3, color: "#4f46e5" }}>One stack.</div>
        </div>
        <div style={{ display: "flex", gap: 14, fontSize: 28, color: "#5a5a6b" }}>
          <span>PDF</span><span>•</span><span>Images</span><span>•</span><span>QR codes</span><span>•</span><span>Short links</span><span>•</span><span>No sign-up</span>
        </div>
      </div>
    ),
    size,
  );
}
