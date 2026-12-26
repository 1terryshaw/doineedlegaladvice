import { redirect } from "next/navigation";
import { Metadata } from "next";
import { verifyOwnerAccess } from "@/lib/auth";
import OwnerDashboard from "@/components/OwnerDashboard";
import { TIER_ORDER } from "@/lib/pricing-canonical";
import LeadsPlusPanel from "@/components/owner/LeadsPlusPanel";
import { verticalAllowsLeadForms, hasLeadsPlus } from "@/lib/leads-plus";
import { getPlanInfo } from "@/lib/plan-info";
import { cookies } from "next/headers";
import UpgradeIntentLauncher from "@/components/UpgradeIntentLauncher";
import UpgradeSuccessNotice from "@/components/UpgradeSuccessNotice";
import { parseUpgradeIntent, intentFromCookie, intentQuery, UPGRADE_INTENT_COOKIE } from "@/lib/upgrade-intent";
import { SITE_URL } from "@/lib/seo";
import ReviewShowcase from "@/components/ReviewShowcase";
import HealthScore from "@/components/HealthScore";
import { listPhotosForListing } from "@/lib/listing-photos";
import { computeListingHealth } from "@/lib/listing-health";
import NextStepCard from "@/components/NextStepCard";
import SavedNotice from "@/components/SavedNotice";
import { deriveNextStep } from "@/lib/owner-next-step";
import { addressEditClass, addressEditAllowed } from "@/lib/owner-location-edit";
import ReviewKit from "@/components/ReviewKit";
import { buildReviewKit, reviewKitPlaceId } from "@/lib/review-kit";
import { handOffIfCentralOnly } from "@/lib/owner-surface";

interface Props {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Owner Dashboard",
};

export default async function OwnerDashboardPage({ params, searchParams }: Props) {
  const { slug } = await params;
  // One Owner Dashboard: with owner_surface_mode central_only this page is a
  // straight handoff into the central dashboard, query string carried. It
  // renders below only for in_site, or for a central_fallback landing (central
  // could not take the owner), never as a loop.
  await handOffIfCentralOnly("dashboard", (await searchParams) ?? {});
  const sp = ((await searchParams) ?? {}) as Record<string, string | string[] | undefined>; // leads-plus-canary-v1: ?kit=1 opens the content kit after checkout
  const saved = (await searchParams).saved === "1"; // owner-journey-friction-fix-v1
  const result = await verifyOwnerAccess(slug);

  // leads-plus-claim-continuity-v1 (TDL #1360): the Leads Plus choice survives the login hop (URL first, then the cookie
  // components/UpgradeIntentCapture set when the owner arrived on /claim or /owner/login).
  const spGet = (k: string) => { const v = sp[k]; return Array.isArray(v) ? v[0] : v; };
  const intent = parseUpgradeIntent(spGet) ?? intentFromCookie((await cookies()).get(UPGRADE_INTENT_COOKIE)?.value);
  if (!result) {
    redirect(intent ? `/owner/login?${intentQuery(intent)}` : "/owner/login");
  }

  const { listing } = result;
  const lst = listing as typeof listing & {
    google_place_id?: string;
    google_rating?: number;
    google_review_count?: number;
  };
  const reviewSlot = lst.google_place_id ? (
    <ReviewShowcase
      googlePlaceId={lst.google_place_id}
      subscriptionTier={
        (listing.subscription_tier || listing.tier || "free") as
          | "free"
          | "reviews_plus"
          | "reviews"
          | "website"
          | "growth"
      }
      fallbackRating={lst.google_rating}
      fallbackCount={lst.google_review_count}
    />
  ) : null;

  const { photos } = await listPhotosForListing(listing.id);
  const healthSlot = (
    <HealthScore health={computeListingHealth(listing, photos.length)} />
  );

  // owner-next-step-card-canary-v1: one action, derived read-only from this row.
  const row = listing as Record<string, unknown>;
  // owner-canary-fixes-and-review-kit-v1: the review kit, for a Google-connected (ChIJ) row only.
  const kitPlaceId = reviewKitPlaceId(row.google_place_id as string | null);
  const reviewKit = kitPlaceId ? buildReviewKit(kitPlaceId) : null;
  const nextStep = deriveNextStep(
    {
      slug: listing.slug,
      phone: row.phone as string | null,
      website: row.website as string | null,
      hours_json: row.hours_json,
      description: row.description as string | null,
      address: row.address as string | null,
      show_address: row.show_address as boolean | null,
      google_place_id: row.google_place_id as string | null,
      google_review_count: row.google_review_count as number | null,
    },
    photos.length,
    {
      addressEditable: addressEditAllowed(await addressEditClass(row.source as string | null)),
      photosSupported: true,
      reviewKit: !!reviewKit,
    },
  );

  // leads-plus-canary-v1: Leads Plus dashboard mode - listings with leads_plus_enabled + the entitlement only.
  const lpDash = row.leads_plus_enabled === true && verticalAllowsLeadForms() && hasLeadsPlus(listing)
    ? {
        plan: await getPlanInfo(row.stripe_subscription_id as string | null),
        mode: (row.lead_page_mode === "A" || row.lead_page_mode === "B" ? row.lead_page_mode : null) as "A" | "B" | null,
      }
    : undefined;
  // leads-plus-claim-continuity-v1: open the chosen checkout - never on the Stripe return, and only a cookie clear when the
  // listing already has Leads Plus (or above). GOAL 4: the confirmation after a Leads Plus checkout (?upgrade=success&kit=1).
  const launch = intent && verticalAllowsLeadForms() && sp.upgrade !== "success" && sp.upgrade !== "cancel" ? intent : null;
  const lpSuccess = sp.upgrade === "success" && sp.kit === "1";
  const successPlan = lpSuccess ? (lpDash?.plan ?? (await getPlanInfo(row.stripe_subscription_id as string | null))) : null;

  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      {launch && <UpgradeIntentLauncher country={listing.country} listingSlug={listing.slug} mode={launch.mode} skip={hasLeadsPlus(listing)} />}
      {lpSuccess && <UpgradeSuccessNotice plan={successPlan} />}
      <section className="border rounded-lg p-6 mb-6 bg-white">
        <h2 className="text-lg font-semibold">New owner dashboard</h2>
        <p className="text-sm text-gray-600 mt-1">
          Manage your listing, plan and tools in the new central dashboard. This dashboard stays here as a backup.
        </p>
        <form action="/api/owner-central-redirect" method="POST" className="mt-3">
          <button type="submit" className="inline-block rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white">
            Open the new dashboard
          </button>
        </form>
      </section>
      <OwnerDashboard
        listing={listing}
        hostOffer={{ leadsPlus: verticalAllowsLeadForms(), website: TIER_ORDER.some((id) => id.startsWith("website")) }}
        leadsPlus={lpDash}
        reviewSlot={reviewSlot}
        healthSlot={healthSlot}
        nextStepSlot={
          <>
            {saved && <SavedNotice />}
            <NextStepCard step={nextStep} />
            {reviewKit && <ReviewKit kit={reviewKit} slug={listing.slug} />}
            {/* leads-plus-canary-v1: listings with leads_plus_enabled only. */}
            {row.leads_plus_enabled === true && verticalAllowsLeadForms() && (
              <LeadsPlusPanel
                country={listing.country}
                slug={listing.slug}
                businessName={String(row.name || listing.slug)}
                listingUrl={`${SITE_URL}/directory/${listing.slug}`}
                phone={(row.phone as string | null) ?? null}
                openKit={sp.kit === "1"}
              />
            )}
          </>
        }
      />
    </div>
  );
}
