import type { MetadataRoute } from "next";
import { ALL_PAGES } from "@/lib/seo/pages";
import { abs } from "@/lib/seo/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const core = ["/", "/tools", "/shorten", "/qr", "/pdf", "/pdf/compress", "/convert", "/image/convert", "/image/resize", "/image/compress"];
  return [
    ...core.map((p) => ({ url: abs(p), lastModified: now, changeFrequency: "weekly" as const, priority: p === "/" ? 1 : 0.7 })),
    // Landing pages for specific searches (word to pdf, compress image to 20kb, ...)
    ...ALL_PAGES.map((p) => ({ url: abs(`/${p.slug}`), lastModified: now, changeFrequency: "monthly" as const, priority: 0.9 })),
  ];
}
