// One Owner Dashboard (Terry GO Dec 21, 2026): deep-link context carried
// across the owner handoff (in-site page -> /api/owner-central-redirect ->
// empire-billing /api/owner-entry -> /api/owner-redirect -> central
// /handoff -> /api/handoff/session -> the central dashboard).
//
// GUARD (Terry, mandatory): a retired in-site owner route must land the owner
// in the right spot in central, so its query string and anchor ride along as
// ONE value, `ctx`, in the shape  <section>[?<query>][#<anchor>].
//   section: dashboard | edit | get-found | upgrade (the retired route)
//   query:   the original query string minus handoff-reserved keys
//   anchor:  [A-Za-z0-9_-]{1,64}
// The same file ships byte-identical in doineedalandscaper, empire-billing
// and empire-owner. Pure module: no server imports, safe on any runtime.
// The value only ever selects a section and decorates an /owner/<slug> URL
// that the receiving app builds itself; it is never a redirect target.

export const OWNER_CTX_SECTIONS = ["dashboard", "edit", "get-found", "upgrade"] as const;
export type OwnerCtxSection = (typeof OWNER_CTX_SECTIONS)[number];
export type OwnerCtx = { section: OwnerCtxSection; query: URLSearchParams; anchor: string | null };

export const OWNER_CTX_MAX = 1024;
const MAX_KEYS = 20;
const MAX_VALUE = 256;
const ANCHOR = /^[A-Za-z0-9_-]{1,64}$/;
const KEY = /^[A-Za-z0-9_.-]{1,64}$/;
/** Keys the handoff itself owns; never forwarded from an old URL. */
export const OWNER_CTX_RESERVED: ReadonlySet<string> = new Set([
  "token", "slug", "vertical", "listing_slug", "intent", "fail", "ctx", "central_fallback", "hash",
]);

function cleanQuery(input: URLSearchParams): URLSearchParams {
  const out = new URLSearchParams();
  let n = 0;
  input.forEach((value, key) => {
    if (n >= MAX_KEYS || OWNER_CTX_RESERVED.has(key) || !KEY.test(key) || value.length > MAX_VALUE) return;
    out.append(key, value);
    n += 1;
  });
  return out;
}

export function cleanAnchor(raw: unknown): string | null {
  const a = typeof raw === "string" ? raw.replace(/^#/, "") : "";
  return ANCHOR.test(a) ? a : null;
}

/** Build the ctx value. `query` may be URLSearchParams or a Next searchParams record. */
export function buildOwnerCtx(
  section: OwnerCtxSection,
  query?: URLSearchParams | Record<string, string | string[] | undefined> | null,
  anchor?: string | null,
): string {
  const qs = new URLSearchParams();
  if (query instanceof URLSearchParams) {
    query.forEach((v, k) => qs.append(k, v));
  } else if (query) {
    for (const [k, v] of Object.entries(query)) {
      if (Array.isArray(v)) v.forEach((x) => qs.append(k, x));
      else if (typeof v === "string") qs.append(k, v);
    }
  }
  return serializeOwnerCtx({ section, query: cleanQuery(qs), anchor: cleanAnchor(anchor) });
}

export function serializeOwnerCtx(ctx: OwnerCtx): string {
  const q = cleanQuery(ctx.query).toString();
  const a = cleanAnchor(ctx.anchor);
  const out = `${ctx.section}${q ? `?${q}` : ""}${a ? `#${a}` : ""}`;
  return out.length <= OWNER_CTX_MAX ? out : ctx.section;
}

/** Parse and re-validate a ctx value. Anything malformed returns null. */
export function parseOwnerCtx(raw: unknown): OwnerCtx | null {
  if (typeof raw !== "string" || !raw || raw.length > OWNER_CTX_MAX) return null;
  const hashAt = raw.indexOf("#");
  const beforeHash = hashAt >= 0 ? raw.slice(0, hashAt) : raw;
  const anchorRaw = hashAt >= 0 ? raw.slice(hashAt + 1) : "";
  const qAt = beforeHash.indexOf("?");
  const section = (qAt >= 0 ? beforeHash.slice(0, qAt) : beforeHash) as OwnerCtxSection;
  if (!(OWNER_CTX_SECTIONS as readonly string[]).includes(section)) return null;
  let query: URLSearchParams;
  try {
    query = cleanQuery(new URLSearchParams(qAt >= 0 ? beforeHash.slice(qAt + 1) : ""));
  } catch {
    return null;
  }
  if (anchorRaw && !cleanAnchor(anchorRaw)) return null;
  return { section, query, anchor: cleanAnchor(anchorRaw) };
}

/** Re-validate a ctx in transit (billing hops). Returns the normalized value or null. */
export function normalizeOwnerCtx(raw: unknown): string | null {
  const p = parseOwnerCtx(raw);
  return p ? serializeOwnerCtx(p) : null;
}

/** The path segment of the retired in-site route a section came from. */
export function inSiteSectionPath(section: OwnerCtxSection): string {
  return section === "edit" ? "/edit" : section === "get-found" ? "/get-found" : section === "upgrade" ? "/upgrade" : "";
}
