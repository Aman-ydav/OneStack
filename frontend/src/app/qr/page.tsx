import type { Metadata } from "next";
import { QrCode } from "lucide-react";
import { PageShell } from "@/components/PageShell";
import { QrTool } from "@/components/tools/QrTool";

export const metadata: Metadata = {
  title: 'Free QR Code Generator: Links, Wi-Fi, Contacts, PDF',
  description: 'Create styled QR codes for URLs, text, Wi-Fi, contacts, email and files. Live preview, download as PNG or SVG, no sign-up.',
  alternates: { canonical: '/qr' },
};

export default function Page() {
  return (
    <PageShell
      eyebrow="QR code studio"
      icon={<QrCode className="h-3.5 w-3.5" />}
      title="QR codes for everything"
      lead="Links, text, contacts, Wi-Fi, even images and PDFs. Style it, preview it live, download it as PNG or SVG."
    >
      
      <QrTool />
    </PageShell>
  );
}
