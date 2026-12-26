// One Owner Dashboard (Terry GO Dec 21, 2026), spec sections 1 and 6.
//
// The per-vertical owner surface flag, empire_verticals.owner_surface_mode:
//   in_site       (default) every in-site owner page renders as before.
//   central_only  the in-site owner pages are straight handoffs into the
//                 central dashboard through /api/owner-central-redirect.
// Read with a 30s cache so a flip (or a rollback) takes effect within about
// 30 seconds with no redeploy. Any read failure or unknown value reads as
// in_site, the default: the in-site code stays deployed and dark behind the
// flag, so failing toward it never strands an owner.
//
// Loop guard: when the central side cannot take the owner (central app down,
// token refused), the empire-billing redirector sends the owner back in-site
// with central_fallback=1. A page that sees it renders its in-site body
// instead of handing off again, so the two hosts can never bounce an owner.
import { redirect } from "next/navigation";
import { buildOwnerCtx, type OwnerCtxSection } from "@/lib/owner-ctx";

export type OwnerSurfaceMode = "in_site" | "central_only";

const TTL_MS = 30 * 1000;
const cache = new Map<string, { mode: OwnerSurfaceMode; expiresAt: number }>();

export function verticalSlug(): string {
  return process.env.BILLING_VERTICAL_SLUG || "lawyer";
}

/** The UK pages of this repo are their own registry row, so they pass its slug. */
export async function ownerSurfaceMode(vertical: string = verticalSlug()): Promise<OwnerSurfaceMode> {
  const hit = cache.get(vertical);
  if (hit && hit.expiresAt > Date.now()) return hit.mode;
  let mode: OwnerSurfaceMode = "in_site";
  try {
    // Loaded lazily so this module stays importable without database env.
    const { supabaseAdmin } = await import("@/lib/supabase");
    const { data, error } = await supabaseAdmin
      .from("empire_verticals")
      .select("owner_surface_mode")
      .eq("vertical_slug", vertical)
      .single();
    mode = !error && (data as { owner_surface_mode?: string } | null)?.owner_surface_mode === "central_only"
      ? "central_only"
      : "in_site";
  } catch {
    mode = "in_site";
  }
  cache.set(vertical, { mode, expiresAt: Date.now() + TTL_MS });
  return mode;
}

type SP = Record<string, string | string[] | undefined>;

export function isCentralFallback(sp: SP | null | undefined): boolean {
  const v = sp?.central_fallback;
  return (Array.isArray(v) ? v[0] : v) === "1";
}

/** The handoff URL for a retired route, carrying its query string as ctx. */
export function centralHandoffPath(section: OwnerCtxSection, sp?: SP | URLSearchParams | null, intent?: "compare-plans" | "billing-return"): string {
  const q = new URLSearchParams({ ctx: buildOwnerCtx(section, sp ?? null) });
  if (intent) q.set("intent", intent);
  return `/api/owner-central-redirect?${q.toString()}`;
}

/**
 * Call first thing in a retired owner page. When the flag is central_only and
 * this is not a fallback landing, it redirects (never returns). Otherwise it
 * returns and the page renders its in-site body exactly as before.
 */
export async function handOffIfCentralOnly(section: OwnerCtxSection, sp?: SP | null): Promise<void> {
  if (isCentralFallback(sp)) return;
  if ((await ownerSurfaceMode()) !== "central_only") return;
  redirect(centralHandoffPath(section, sp));
}
