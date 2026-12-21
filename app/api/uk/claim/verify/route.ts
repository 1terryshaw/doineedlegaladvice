import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { UK_TABLE } from "@/lib/uk-solicitors";
import { revalidateUkSlugs } from "@/lib/uk-revalidate";
import { verifyUkClaim } from "@/lib/uk-claim-guard";
import { setUkOwnerCookie } from "@/lib/uk-owner";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const token = searchParams.get("token");
  const slug = searchParams.get("slug");
  const siteUrl = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";

  if (!token || !slug) {
    return NextResponse.redirect(`${siteUrl}/claim/error`);
  }

  const { data: firm, error } = await supabaseAdmin
    .from(UK_TABLE)
    .select("id")
    .eq("id", slug)
    .eq("is_published", true)
    .maybeSingle();

  if (error || !firm) {
    return NextResponse.redirect(`${siteUrl}/claim/error`);
  }

  // Only the UK verifier can bind the token to this published listing.
  const status = await verifyUkClaim(UK_TABLE, String(firm.id), token);
  if (status !== "verified" && status !== "verified_legacy" && status !== "already_verified") {
    if (status === "error") console.error("[uk/claim/verify] claim verification failed");
    return NextResponse.redirect(`${siteUrl}/claim/error`);
  }

  const publicId = String(firm.id);
  const response = NextResponse.redirect(new URL("/uk/owner", siteUrl), 303);
  setUkOwnerCookie(response, publicId, token);
  if (status === "already_verified") return response;

  // Keep the public listing fresh even though the owner lands on the dashboard.
  try {
    await revalidateUkSlugs([publicId]);
  } catch (e) {
    console.error("[uk/claim/verify] revalidation failed", e instanceof Error ? e.message : e);
  }

  return response;
}
