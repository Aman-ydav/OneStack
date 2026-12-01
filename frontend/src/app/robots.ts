import type { MetadataRoute } from "next";
import { SITE_URL, abs } from "@/lib/seo/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/dashboard", "/login", "/signup", "/auth", "/link-unavailable"] }],
    sitemap: abs("/sitemap.xml"),
    host: SITE_URL,
  };
}
