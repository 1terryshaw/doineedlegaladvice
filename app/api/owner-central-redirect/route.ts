import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getAuthFromCookies, verifyOwnerAccess } from "@/lib/auth";

export const dynamic = "force-dynamic";

// Path A cutover (2026-12-19): the owner entry into the central dashboard.
// Mirrors /api/billing-portal-redirect exactly: read the httpOnly owner
// cookie server-side, verify access the same way every owner route does,
// then 303 to empire-billing's owner-entry mint carrying the credential.
// The mint re-validates and hands off to the redirector, which routes to
// the central app or back in-site by the vertical's owner_flow_mode flag.
// The credential never appears in page HTML; it transits only in this
// server-issued redirect to the billing host, the mint's designed GET path.
export async function POST(request: NextRequest) {
  const cookieStore = await cookies();
  const auth = getAuthFromCookies(cookieStore);
  const siteUrl = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";

  if (!auth) {
    return NextResponse.redirect(`${siteUrl}/owner/login`, 303);
  }

  const access = await verifyOwnerAccess(auth.slug);
  if (!access) {
    return NextResponse.redirect(`${siteUrl}/owner/login`, 303);
  }

  const billingBase = process.env.BILLING_SERVICE_URL!;
  const vertical = process.env.BILLING_VERTICAL_SLUG!;
  const params = new URLSearchParams({
    vertical,
    slug: auth.slug,
    token: auth.token,
  });
  const url = `${billingBase}/api/owner-entry?${params.toString()}`;
  return NextResponse.redirect(url, 303);
}
