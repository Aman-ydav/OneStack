import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

// `next dev` and `next build` must never share a build folder: a build rewrites
// .next while the dev server is still reading it, which crashes the dev server
// with "Cannot find module './627.js'". Dev gets its own folder.
export default function config(phase: string): NextConfig {
  return {
    distDir: phase === PHASE_DEVELOPMENT_SERVER ? ".next-dev" : ".next",
    images: { remotePatterns: [{ protocol: "https", hostname: "res.cloudinary.com" }] },
    typescript: { ignoreBuildErrors: false },
    eslint: { ignoreDuringBuilds: true },
  };
}
