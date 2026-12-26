import { NextResponse } from "next/server";
import { verifyUkOwner } from "@/lib/uk-owner";

export const dynamic = "force-dynamic";

// One Owner Dashboard: GET is the handoff for the retired UK owner page, POST the
// dashboard button. A top-level link carries the lax session cookie like the US bridge.
export async function GET() {
  return ownerEntry();
}

export async function POST() {
  return ownerEntry();
}

async function ownerEntry() {
  const owner = await verifyUkOwner();
  const siteUrl = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";
  if (!owner) return NextResponse.redirect(new URL("/uk/owner", siteUrl), 303);

  const billing = process.env.BILLING_SERVICE_URL;
  if (!billing || !URL.canParse(billing)) return new NextResponse("Dashboard unavailable", { status: 503 });

  const target = new URL("/api/owner-entry", billing);
  if (target.protocol !== "https:" || target.username || target.password) {
    return new NextResponse("Dashboard unavailable", { status: 503 });
  }
  target.search = new URLSearchParams({
    vertical: "solicitor_uk",
    slug: owner.slug,
    token: owner.token,
  }).toString();
  return NextResponse.redirect(target, {
    status: 303,
    headers: { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" },
  });
}
