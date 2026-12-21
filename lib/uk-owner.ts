import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { hasValidOwnerAuthorization } from "@/lib/owner-authorization";
import { isOwnerSessionRevoked } from "@/lib/owner-session-guard";
import { supabaseAdmin } from "@/lib/supabase";
import { UK_TABLE } from "@/lib/uk-solicitors";

const COOKIE_NAME = `${UK_TABLE}_owner_token`;

// The existing UK verification link identifies the public directory entry.
// Billing needs the corresponding row's slug, which may differ.
export function setUkOwnerCookie(response: NextResponse, publicId: string, token: string) {
  response.cookies.set(COOKIE_NAME, `${publicId}:${token}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export function clearUkOwnerCookie(response: NextResponse) {
  response.cookies.set(COOKIE_NAME, "", { path: "/", httpOnly: true, maxAge: 0 });
}

export async function verifyUkOwner() {
  const value = (await cookies()).get(COOKIE_NAME)?.value;
  if (!value) return null;
  const [publicId, token, extra] = value.split(":");
  if (!publicId || !token || extra !== undefined) return null;

  const { data, error } = await supabaseAdmin
    .from(UK_TABLE)
    .select("slug, business_name, is_claimed, owner_auth_token, owner_auth_token_expires_at")
    .eq("id", publicId)
    .eq("owner_auth_token", token)
    .eq("is_claimed", true)
    .eq("is_published", true)
    .single();

  if (error || !data?.slug || !hasValidOwnerAuthorization({ ...data, claimed: data.is_claimed }, token)) {
    return null;
  }
  if (await isOwnerSessionRevoked(token, data.slug)) return null;
  return { slug: data.slug, publicId, token, name: data.business_name };
}
