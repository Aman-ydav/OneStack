import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import "./globals.css";
import "@/stageshow/kit/stageshow.css";
import { AuthProvider } from "@/components/AuthProvider";
import { ThemeProvider, themeInitScript } from "@/components/ThemeProvider";
import { AppToaster } from "@/components/AppToaster";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { JsonLd } from "@/components/seo/JsonLd";
import { GITHUB_URL, LINKEDIN_URL, SITE_NAME, abs } from "@/lib/seo/site";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: { default: "OneStack: Free Online PDF, Image and QR Tools. No Sign-up", template: "%s | OneStack" },
  description:
    "Merge and compress PDF, convert Word to PDF, resize and compress images, make QR codes and short links. Free online tools, no sign-up, instant download.",
  applicationName: "OneStack",
  // Search engine ownership checks. Paste the codes into Vercel env vars (see docs/SEARCH-CONSOLE.md).
  verification: {
    // Public by design (it is a meta tag anyone can see). The env var, if set, overrides it.
    google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || "zq6odNVLIyg3zZdV4SxpVl8B1PZjGT7ouMSNsbC-ybI",
    ...(process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION
      ? { other: { "msvalidate.01": process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION } }
      : {}),
  },
  alternates: { canonical: "/" },
  // Logo lives in /public/logo-mark.svg (see docs/ASSETS.md). Social cards are generated: app/opengraph-image.tsx
  openGraph: {
    type: "website",
    siteName: "OneStack",
    title: "OneStack: Free Online PDF, Image and QR Tools",
    description: "Merge and compress PDF, convert Word and images, make QR codes and short links. No sign-up.",
  },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#ffffff" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={GeistSans.variable} data-theme="light" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body>
        <JsonLd
          data={[
            { "@context": "https://schema.org", "@type": "Organization", name: SITE_NAME, url: abs("/"), logo: abs("/icon-512.png"), sameAs: [GITHUB_URL, LINKEDIN_URL] },
            { "@context": "https://schema.org", "@type": "WebSite", name: SITE_NAME, url: abs("/") },
          ]}
        />
        <ThemeProvider>
          <AuthProvider>
            <Navbar />
            <main className="relative">{children}</main>
            <Footer />
            <AppToaster />
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
