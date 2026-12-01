import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Check, ChevronDown, ShieldCheck, Sparkles, Zap } from "lucide-react";
import { PageShell } from "@/components/PageShell";
import { JsonLd } from "@/components/seo/JsonLd";
import { SeoTool } from "@/components/seo/SeoTool";
import { ALL_PAGES, GROUP_LABEL, getPage, relatedPages, type SeoPage } from "@/lib/seo/pages";
import { SITE_NAME, abs } from "@/lib/seo/site";

// Every landing page is generated at build time. Unknown slugs are real 404s.
export const dynamicParams = false;
export const generateStaticParams = () => ALL_PAGES.map((p) => ({ slug: p.slug }));

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const page = getPage((await params).slug);
  if (!page) return {};
  const url = abs(`/${page.slug}`);
  return {
    title: page.title,
    description: page.description,
    keywords: page.keywords,
    alternates: { canonical: `/${page.slug}` },
    openGraph: { type: "website", url, siteName: SITE_NAME, title: `${page.title} | ${SITE_NAME}`, description: page.description },
    twitter: { card: "summary_large_image", title: `${page.title} | ${SITE_NAME}`, description: page.description },
  };
}

function structuredData(p: SeoPage) {
  const url = abs(`/${p.slug}`);
  return [
    {
      "@context": "https://schema.org",
      "@type": "WebApplication",
      name: p.h1,
      url,
      description: p.description,
      applicationCategory: "UtilitiesApplication",
      operatingSystem: "Any",
      browserRequirements: "Requires JavaScript",
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      provider: { "@type": "Organization", name: SITE_NAME, url: abs("/") },
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: p.faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    },
    {
      "@context": "https://schema.org",
      "@type": "HowTo",
      name: p.h1,
      step: p.steps.map((s, i) => ({ "@type": "HowToStep", position: i + 1, name: s.title, text: s.text })),
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: abs("/") },
        { "@type": "ListItem", position: 2, name: GROUP_LABEL[p.group], item: abs("/tools") },
        { "@type": "ListItem", position: 3, name: p.name, item: url },
      ],
    },
  ];
}

const ICONS = [Zap, ShieldCheck, Sparkles];

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const page = getPage((await params).slug);
  if (!page) notFound();
  const related = relatedPages(page);

  return (
    <>
      <JsonLd data={structuredData(page)} />
      <PageShell eyebrow={GROUP_LABEL[page.group]} title={page.h1} lead={page.lead}>
        <nav aria-label="Breadcrumb" className="-mt-4 mb-6 text-xs text-subtle">
          <ol className="flex flex-wrap items-center gap-1.5">
            <li><Link href="/" className="hover:text-fg">Home</Link></li>
            <li aria-hidden>/</li>
            <li><Link href="/tools" className="hover:text-fg">{GROUP_LABEL[page.group]}</Link></li>
            <li aria-hidden>/</li>
            <li className="text-muted" aria-current="page">{page.name}</li>
          </ol>
        </nav>

        {/* The working tool, above the fold */}
        <SeoTool tool={page.tool} />

        <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted" aria-label="Highlights">
          {["Free, no sign-up", "No watermark", "Files deleted automatically"].map((t) => (
            <li key={t} className="flex items-center gap-2"><Check className="h-4 w-4 text-ok" /> {t}</li>
          ))}
        </ul>

        {/* Content */}
        <div className="mt-16 grid gap-16">
          <section aria-labelledby="about" className="grid gap-4">
            <h2 id="about" className="text-2xl font-semibold tracking-tight text-fg sm:text-3xl">{page.name}: what it does</h2>
            <div className="grid max-w-3xl gap-4 text-[15px] leading-relaxed text-muted sm:text-base">
              {page.intro.map((t, i) => <p key={i}>{t}</p>)}
            </div>
          </section>

          <section aria-labelledby="how" className="grid gap-6">
            <h2 id="how" className="text-2xl font-semibold tracking-tight text-fg sm:text-3xl">How to: {page.h1.toLowerCase()}</h2>
            <ol className="grid gap-4 md:grid-cols-3">
              {page.steps.map((s, i) => (
                <li key={s.title} className="rounded-2xl border border-fg/10 bg-panel p-6">
                  <span className="grid h-8 w-8 place-items-center rounded-full bg-fg text-sm font-semibold text-on-fg">{i + 1}</span>
                  <h3 className="mt-4 font-medium text-fg">{s.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted">{s.text}</p>
                </li>
              ))}
            </ol>
          </section>

          <section aria-labelledby="why" className="grid gap-6">
            <h2 id="why" className="text-2xl font-semibold tracking-tight text-fg sm:text-3xl">Why use OneStack for this</h2>
            <ul className="grid gap-4 md:grid-cols-3">
              {page.benefits.map((b, i) => {
                const Icon = ICONS[i % ICONS.length];
                return (
                  <li key={b.title} className="rounded-2xl border border-fg/10 p-6">
                    <Icon className="h-5 w-5 text-accent" />
                    <h3 className="mt-4 font-medium text-fg">{b.title}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted">{b.text}</p>
                  </li>
                );
              })}
            </ul>
          </section>

          {page.tips.length > 0 && (
            <section aria-labelledby="tips" className="grid gap-4">
              <h2 id="tips" className="text-2xl font-semibold tracking-tight text-fg sm:text-3xl">Tips for better results</h2>
              <ul className="grid max-w-3xl gap-3">
                {page.tips.map((t) => (
                  <li key={t} className="flex gap-3 text-[15px] leading-relaxed text-muted sm:text-base">
                    <Check className="mt-1 h-4 w-4 flex-none text-accent" /> {t}
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section aria-labelledby="faq" className="grid gap-6">
            <h2 id="faq" className="text-2xl font-semibold tracking-tight text-fg sm:text-3xl">Frequently asked questions</h2>
            <div className="grid max-w-3xl gap-3">
              {page.faq.map((f) => (
                <details key={f.q} className="group rounded-2xl border border-fg/10 bg-panel px-5 py-4 open:bg-bg">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium text-fg [&::-webkit-details-marker]:hidden">
                    {f.q}
                    <ChevronDown className="h-4 w-4 flex-none text-subtle transition-transform duration-200 group-open:rotate-180" />
                  </summary>
                  <p className="mt-3 text-sm leading-relaxed text-muted sm:text-[15px]">{f.a}</p>
                </details>
              ))}
            </div>
          </section>

          {related.length > 0 && (
            <section aria-labelledby="related" className="grid gap-6">
              <h2 id="related" className="text-2xl font-semibold tracking-tight text-fg sm:text-3xl">More free tools</h2>
              <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {related.map((r) => (
                  <li key={r.slug}>
                    <Link
                      href={`/${r.slug}`}
                      className="group flex h-full items-center justify-between gap-3 rounded-2xl border border-fg/10 bg-panel p-5 transition-colors hover:border-fg/30"
                    >
                      <span>
                        <span className="block font-medium text-fg">{r.h1}</span>
                        <span className="mt-1 block text-sm text-muted">{r.lead}</span>
                      </span>
                      <ArrowRight className="h-4 w-4 flex-none text-subtle transition-transform duration-200 group-hover:translate-x-1 group-hover:text-fg" />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </PageShell>
    </>
  );
}
