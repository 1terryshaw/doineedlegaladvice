import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getAuthFromCookies } from "@/lib/auth";
import { verifyCentralOwner } from "@/lib/owner-central-session";
import { normalizeOwnerCtx } from "@/lib/owner-ctx";

export const dynamic = "force-dynamic";

// F1a/F2a (2026-12-21): claim returns and dashboard forms share one verified handoff.
export async function GET(request: NextRequest) {
  const sp = new URL(request.url).searchParams;
  return ownerEntry(sp.get("intent"), sp.get("ctx"));
}

export async function POST(request: NextRequest) {
  const form = await request.formData().catch(() => null);
  return ownerEntry(form?.get("intent"), form?.get("ctx"));
}

// One Owner Dashboard (Dec 21, 2026), the GUARD: a retired in-site owner
// route hands off with its query string and anchor as one ctx value
// (lib/owner-ctx.ts), re-validated here and at every hop after. When the
// owner has no session yet, the ctx waits in a short first-party cookie
// across the sign-in (same browser), so an old bookmark or email link still
// lands in the right spot after the magic link brings the owner back.
const CTX_COOKIE = "owner_handoff_ctx";
const CTX_COOKIE_MAX_AGE = 24 * 60 * 60;

// Path A cutover (2026-12-19): the owner entry into the central dashboard,
// the same bridge accountant shipped at its cutover (PR #32 there). Mirrors
// /api/billing-portal-redirect exactly: read the httpOnly owner cookie
// server-side, verify access the same way every owner route does, then 303
// to empire-billing's owner-entry mint carrying the credential. The mint
// re-validates and hands off to the redirector, which routes to the central
// app or back in-site by the vertical's owner_flow_mode flag. The credential
// never appears in page HTML; it transits only in this server-issued
// redirect to the billing host, the mint's designed GET path.
async function ownerEntry(intent: unknown, rawCtx?: unknown) {
  const cookieStore = await cookies();
  const auth = getAuthFromCookies(cookieStore);
  const siteUrl = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";
  const given = normalizeOwnerCtx(rawCtx);
  // A bare dashboard handoff (no query, no anchor) picks up a ctx parked by
  // an earlier signed-out visit; anything more specific wins over the cookie.
  const parked = normalizeOwnerCtx(cookieStore.get(CTX_COOKIE)?.value);
  const ctx = given && given !== "dashboard" ? given : parked ?? given;

  const toLogin = () => {
    const res = NextResponse.redirect(`${siteUrl}/owner/login`, 303);
    if (ctx && ctx !== "dashboard") {
      res.cookies.set(CTX_COOKIE, ctx, { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: CTX_COOKIE_MAX_AGE });
    }
    return res;
  };

  if (!auth) return toLogin();

  const access = await verifyCentralOwner(auth);
  if (!access) return toLogin();

  const billingBase = process.env.BILLING_SERVICE_URL!;
  const vertical = process.env.BILLING_VERTICAL_SLUG!;
  const params = new URLSearchParams({
    vertical,
    slug: auth.slug,
    token: auth.token,
  });
  if (intent === "compare-plans" || intent === "billing-return") params.set("intent", intent);
  if (ctx) params.set("ctx", ctx);
  const url = `${billingBase}/api/owner-entry?${params.toString()}`;
  const res = NextResponse.redirect(url, 303);
  if (parked) res.cookies.delete(CTX_COOKIE);
  return res;
}
