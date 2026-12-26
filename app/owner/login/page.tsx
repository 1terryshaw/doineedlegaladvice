import { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import LoginForm from "@/components/LoginForm";
import { getAuthFromCookies } from "@/lib/auth";
import { verifyCentralOwner } from "@/lib/owner-central-session";
import { centralHandoffPath, ownerSurfaceMode } from "@/lib/owner-surface";
import { intentQuery, parseUpgradeIntent } from "@/lib/upgrade-intent";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Owner Login",
};

// One Owner Dashboard: with owner_surface_mode central_only this page is an
// auth utility only. An owner with a live session goes straight through the
// handoff into the central dashboard, and a fresh magic-link sign-in lands
// there too (app/api/owner/auth).
//
// The session check is verifyCentralOwner, the SAME check the handoff route
// makes. Anything looser (getActiveOwnerAuth only checks revocation) would
// send a stale cookie, for example a rotated token, to the handoff, which
// sends it back here: an endless redirect with no way to sign in.
export default async function OwnerLoginPage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = (await searchParams) ?? {};
  if (!sp.error && (await ownerSurfaceMode()) === "central_only") {
    const auth = getAuthFromCookies(await cookies());
    if (auth && (await verifyCentralOwner(auth))) {
      const intent = parseUpgradeIntent((k) => { const v = sp[k]; return Array.isArray(v) ? v[0] : v; });
      redirect(centralHandoffPath("dashboard", intent ? new URLSearchParams(intentQuery(intent)) : null));
    }
  }
  return (
    <div className="max-w-7xl mx-auto px-4 py-16">
      <LoginForm />
    </div>
  );
}
