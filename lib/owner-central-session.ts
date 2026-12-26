// One Owner Dashboard: the one session check behind the central handoff, used by
// both /api/owner-central-redirect and /owner/login. Billing only accepts a
// claimed listing with an unexpired token, so an owner who passes here is an
// owner central can take. The two callers must agree: a looser check on the
// login page would send a stale session to the handoff, which would send it
// back, an endless redirect with no way to sign in.
import { verifyOwnerAccess } from "@/lib/auth";
import { supabaseAdmin, LISTINGS_TABLE } from "@/lib/supabase";

export async function verifyCentralOwner(auth: { slug: string; token: string }): Promise<boolean> {
  if (!(await verifyOwnerAccess(auth.slug))) return false;
  const { data, error } = await supabaseAdmin
    .from(LISTINGS_TABLE)
    .select("is_claimed, owner_auth_token_expires_at")
    .eq("slug", auth.slug)
    .eq("owner_auth_token", auth.token)
    .single();
  const row = data as { is_claimed?: boolean | null; owner_auth_token_expires_at?: string | null } | null;
  if (error || row?.is_claimed !== true) return false;
  const expires = row.owner_auth_token_expires_at;
  return expires == null || Date.parse(expires) >= Date.now(); // a malformed expiry is NaN and is refused
}
