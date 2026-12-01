import type { Metadata } from "next";
import { Link2 } from "lucide-react";
import { PageShell } from "@/components/PageShell";
import { ShortenTool } from "@/components/tools/ShortenTool";

export const metadata: Metadata = {
  title: 'Free URL Shortener with Custom Alias and Click Analytics',
  description: 'Shorten long links with a custom alias, set an expiry date and track every click. Create a short link in seconds, no sign-up needed.',
  alternates: { canonical: '/shorten' },
};

export default function Page() {
  return (
    <PageShell
      eyebrow="URL shortener"
      icon={<Link2 className="h-3.5 w-3.5" />}
      title="Short links you can actually manage"
      lead="Custom aliases, expiry dates and click analytics. Create one in seconds without signing up."
    >
      
      <ShortenTool />
    </PageShell>
  );
}
