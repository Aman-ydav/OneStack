import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

// `next dev` and `next build` must never share a build folder: a build rewrites
// .next while the dev server is still reading it, which crashes the dev server
// with "Cannot find module './627.js'". Dev gets its own folder.
export default function config(phase: string): NextConfig {
  return {
    distDir: phase === PHASE_DEVELOPMENT_SERVER ? ".next-dev" : ".next",
    // Optional: serve short links on the main domain. Set SHORT_LINK_PROXY=1 and API_ORIGIN=https://api.yourdomain.com
    async rewrites() {
      if (process.env.SHORT_LINK_PROXY !== "1" || !process.env.API_ORIGIN) return [];
      return [{ source: "/s/:code", destination: `${process.env.API_ORIGIN.replace(/\/$/, "")}/s/:code` }];
    },
    async redirects() {
      return [{ source: "/signup", destination: "/login", permanent: true }];
    },
    images: { remotePatterns: [{ protocol: "https", hostname: "res.cloudinary.com" }] },
    typescript: { ignoreBuildErrors: false },
    eslint: { ignoreDuringBuilds: true },
  };
}
