import { Metadata } from "next";
import Link from "next/link";
import verticalConfig from "@/lib/vertical.config";
import { getUkCounties, getUkRegionChips } from "@/lib/uk-solicitors";
import { ukBreadcrumbSchema, ukCollectionPageSchema, ukPageMetadata } from "@/lib/uk-seo";

// ISR (2026-08-24, K32 /uk ISR pilot): these /uk pages are public Companies House
// directory data with NO per-request dependency (no cookies/headers/searchParams).
// force-dynamic made Googlebot re-render every page on every crawl, uncached, on
// Vercel's meter. Dropping force-dynamic is NOT sufficient on its own: lib/supabase.ts
// hardcodes `cache: "no-store"` in supabaseAdmin's global fetch override, and per the
// Next docs an explicit no-store fetch forces the whole route to render dynamically.
// Route-level fetchCache="force-cache" overrides that AT THE ROUTE BOUNDARY, so the
// shared client is left untouched and /uk/claim keeps its own force-no-store (claims
// still read fresh).
export const revalidate = 86400; // 24h - directory rows change infrequently
export const fetchCache = "force-cache";

const TITLE = "Find a Solicitor in the UK | DoINeedLegalAdvice";
const DESCRIPTION =
  "Browse a directory of UK solicitors and law firms by county and town. Find contact details, registered addresses, and claim your firm's listing for free.";

export const metadata: Metadata = ukPageMetadata({
  title: TITLE,
  description: DESCRIPTION,
  path: "/uk",
});

export default async function UkIndexPage() {
  const [counties, regions] = await Promise.all([getUkCounties(), getUkRegionChips()]);
  const totalFirms = counties.reduce((sum, c) => sum + Number(c.firm_count), 0);

  return (
    <div className="max-w-7xl mx-auto px-4 py-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(ukBreadcrumbSchema([])) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            ukCollectionPageSchema("UK Solicitors", "/uk", totalFirms, "the United Kingdom")
          ),
        }}
      />

      <nav className="text-sm text-gray-500 mb-4" aria-label="Breadcrumb">
        <Link prefetch={false} href="/" className="hover:underline">Home</Link>
        <span className="mx-2">/</span>
        <span className="text-gray-700">UK Solicitors</span>
      </nav>

      <h1 className="text-3xl font-bold mb-2" style={{ color: verticalConfig.primaryColor }}>
        Find a Solicitor in the UK
      </h1>
      <p className="text-gray-600 mb-8 max-w-3xl">
        Browse {totalFirms.toLocaleString("en-GB")} solicitor firms across{" "}
        {counties.length} UK counties. Choose a county to find solicitors near you, see
        registered details, and connect directly.
      </p>

      {counties.length === 0 ? (
        <p className="text-gray-500 text-center py-12">
          UK listings are coming soon. Check back shortly.
        </p>
      ) : (
        <>
        {regions.length > 0 && (
          <section className="mb-10">
            <h2 className="text-xl font-semibold mb-3 text-gray-900">Browse by region</h2>
            <div className="flex flex-wrap gap-2">
              {regions.map((r) => (
                <Link prefetch={false}
                  key={r.region_slug}
                  href={r.path}
                  className="inline-flex items-center gap-2 border rounded-full px-4 py-1.5 text-sm bg-white hover:shadow-md hover:border-gray-300 transition-all"
                >
                  <span className="text-gray-800">{r.region}</span>
                  <span className="text-xs text-gray-400">
                    {Number(r.firm_count).toLocaleString("en-GB")}
                  </span>
                </Link>
              ))}
            </div>
          </section>
        )}
        <h2 className="text-xl font-semibold mb-3 text-gray-900">Browse by county</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {counties.map((c) => (
            <Link prefetch={false}
              key={c.county_slug}
              href={`/uk/${c.county_slug}`}
              className="flex items-center justify-between border rounded-lg px-4 py-3 bg-white hover:shadow-md hover:border-gray-300 transition-all"
            >
              <span className="font-medium text-gray-900">{c.county}</span>
              <span className="text-xs text-gray-500">
                {Number(c.firm_count).toLocaleString("en-GB")}
              </span>
            </Link>
          ))}
        </div>
        </>
      )}
    </div>
  );
}
