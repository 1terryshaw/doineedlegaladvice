import type { Metadata } from "next";
import Link from "next/link";
import BeforeYouSignPrintButton from "@/components/before-you-sign/PrintButton";
import {
  CHECKLIST,
  INTRO,
  JURISDICTION_LABELS,
  JURISDICTION_TABS,
  LOCAL_PROS_HEADING,
  LOCAL_PROS_NOTE,
  NON_ADVICE_DISCLAIMER,
  OFFICIAL_SOURCES,
  PAGE_DESCRIPTION,
  PAGE_TITLE,
  SOURCES_NOTE,
  checklistHref,
  cobrandDecision,
  parseFromSlug,
  parseJurisdiction,
  readClaimedListing,
  showsCanada,
  showsUnitedStates,
  type ClaimedListingRow,
  type ListingReader,
} from "@/lib/before-you-sign";
import verticalConfig from "@/lib/vertical.config";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  alternates: { canonical: "/learn/before-you-sign" },
  openGraph: {
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    url: "/learn/before-you-sign",
    type: "website",
  },
};

const PRINT_CSS = `
  .bys-print-url { display: none; }
  @media print {
    .bys-print-url { display: inline !important; word-break: break-all; }
    .bys-no-print { display: none !important; }
    .bys-disclaimer { display: block !important; visibility: visible !important; }
    header, footer { display: none !important; }
    [aria-label="Legal disclaimer"] {
      display: block !important;
      visibility: visible !important;
      color: #111111 !important;
      background: #ffffff !important;
    }
    .bys-page section { break-inside: avoid; }
  }
`;

// Select only. A missing key, a query error, or an unknown slug shows no firm name.
async function loadSharedListing(slug: string): Promise<ClaimedListingRow | null> {
  try {
    const { supabaseAdmin, LISTINGS_TABLE } = await import("@/lib/supabase");
    return await readClaimedListing(
      supabaseAdmin as unknown as ListingReader,
      LISTINGS_TABLE,
      slug,
    );
  } catch (err) {
    console.error(
      "[before-you-sign] listing read failed:",
      err instanceof Error ? err.message : "unknown",
    );
    return null;
  }
}

function DisclaimerNote() {
  return (
    <p
      role="note"
      aria-label="Non-advice disclaimer"
      className="bys-disclaimer rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950"
    >
      {NON_ADVICE_DISCLAIMER}
    </p>
  );
}

export default async function BeforeYouSignPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string | string[]; j?: string | string[] }>;
}) {
  const params = await searchParams;
  const jurisdiction = parseJurisdiction(params.j);
  const from = parseFromSlug(params.from);
  const listing = from.kind === "slug" ? await loadSharedListing(from.slug) : null;
  const cobrand = cobrandDecision(from, listing);
  const linkColor = verticalConfig.primaryColor;
  const usSources = OFFICIAL_SOURCES.filter((source) => source.jurisdiction === "us");
  const caSources = OFFICIAL_SOURCES.filter((source) => source.jurisdiction === "ca");

  return (
    <article className="bys-page mx-auto max-w-3xl px-4 py-10 text-gray-800">
      <style dangerouslySetInnerHTML={{ __html: PRINT_CSS }} />
      <DisclaimerNote />

      <header className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-gray-500">Checklist</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-gray-900 md:text-4xl">{PAGE_TITLE}</h1>
        </div>
        <BeforeYouSignPrintButton />
      </header>

      <p className="mt-4 text-lg text-gray-700">{INTRO}</p>

      <nav aria-label="Jurisdiction" className="bys-no-print mt-6 flex flex-wrap gap-2">
        {JURISDICTION_TABS.map((tab) => {
          const current = tab.id === jurisdiction;
          return (
            <Link prefetch={false}
              key={tab.id}
              href={checklistHref(tab.id, from)}
              aria-current={current ? "page" : undefined}
              className={`rounded-full border px-4 py-2 text-sm font-semibold ${
                current ? "text-white" : "border-gray-300 bg-white text-gray-800 hover:bg-gray-50"
              }`}
              style={current ? { backgroundColor: linkColor, borderColor: linkColor } : undefined}
            >
              {tab.label}
            </Link>
          );
        })}
      </nav>
      <p className="mt-3 text-sm text-gray-600">
        Showing {JURISDICTION_LABELS[jurisdiction]}. Switch with ?j=us or ?j=ca. The default shows both.
      </p>

      <section className="mt-8">
        <h2 className="text-xl font-semibold text-gray-900 md:text-2xl">{LOCAL_PROS_HEADING}</h2>
        <p className="mt-2">{LOCAL_PROS_NOTE}</p>
        {cobrand ? (
          <p className="mt-3 font-medium text-gray-900" data-cobrand="true">
            {cobrand}
          </p>
        ) : null}
      </section>

      {CHECKLIST.map((section, index) => (
        <section key={section.id} id={section.id} className="mt-8">
          <h2 className="text-xl font-semibold text-gray-900 md:text-2xl">
            {index + 1}. {section.heading}
          </h2>
          <ul className="mt-3 list-disc space-y-2 pl-5">
            {section.points.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
          {showsUnitedStates(jurisdiction) ? (
            <p className="mt-3 rounded-md bg-slate-50 px-3 py-2 text-sm">
              <span className="font-semibold">United States (US): </span>
              {section.us}
            </p>
          ) : null}
          {showsCanada(jurisdiction) ? (
            <p className="mt-3 rounded-md bg-slate-50 px-3 py-2 text-sm">
              <span className="font-semibold">Canada (CA): </span>
              {section.ca}
            </p>
          ) : null}
        </section>
      ))}

      <section className="mt-8" id="official-sources">
        <h2 className="text-xl font-semibold text-gray-900 md:text-2xl">Official licence lookup</h2>
        <p className="mt-2">{SOURCES_NOTE}</p>

        {showsCanada(jurisdiction) ? (
          <div className="mt-4">
            <h3 className="text-lg font-semibold text-gray-900">Canada (CA)</h3>
            <ul className="mt-2 space-y-3">
              {caSources.map((source) => (
                <li key={source.url}>
                  <a
                    href={source.url}
                    className="font-medium underline"
                    style={{ color: linkColor }}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {source.name}
                  </a>
                  <span className="bys-print-url"> ({source.url})</span>
                  <span className="block text-sm text-gray-600">{source.note}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {showsUnitedStates(jurisdiction) ? (
          <div className="mt-4">
            <h3 className="text-lg font-semibold text-gray-900">United States (US)</h3>
            <ul className="mt-2 space-y-3">
              {usSources.map((source) => (
                <li key={source.url}>
                  <a
                    href={source.url}
                    className="font-medium underline"
                    style={{ color: linkColor }}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {source.name}
                  </a>
                  <span className="bys-print-url"> ({source.url})</span>
                  <span className="block text-sm text-gray-600">{source.note}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </section>

      <div className="mt-10">
        <DisclaimerNote />
      </div>
    </article>
  );
}
