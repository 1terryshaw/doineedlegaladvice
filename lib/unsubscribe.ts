// Cold-token and claim-pitch unsubscribe request parsing for doineedlegaladvice.com.
//
// Cold outreach tokens on legal_listings.outreach_unsub_token are 32 lowercase hex
// characters (16 random bytes). Anything else is malformed and must be rejected
// before a handler claims the address was unsubscribed.
//
// Legacy ?slug=&token= owner-notification links are not a plan. Callers must not
// clear a listing owner address from this parser.

export const COLD_UNSUB_REASON = "outreach_unsubscribe";
export const COLD_UNSUB_SOURCE = "cold_outreach_one_click";

const COLD_TOKEN = /^[0-9a-f]{32}$/;
const EMAIL = /^[^\s@]+@[^\s@]+$/;

export function normalizeColdToken(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const token = raw.trim().toLowerCase();
  if (!COLD_TOKEN.test(token)) return null;
  return token;
}

export function normalizeUnsubscribeEmail(
  raw: string | null | undefined,
  opts?: { stripUPrefix?: boolean },
): string | null {
  if (!raw) return null;
  let email = raw.trim();
  if (opts?.stripUPrefix) email = email.replace(/^u-/, "").trim();
  if (!email || email.length > 320) return null;
  if (!EMAIL.test(email)) return null;
  return email;
}

export type UnsubscribePlan =
  | { ok: true; kind: "pitch"; email: string }
  | { ok: true; kind: "cold"; token: string; email: string }
  | {
      ok: false;
      status: 400;
      error: "malformed_token" | "invalid_email" | "missing_parameters";
    };

export function planUnsubscribe(
  params: {
    token: string | null;
    email: string | null;
    slug: string | null;
    scope: string | null;
  },
  opts?: { allowUnsignedEmail?: boolean },
): UnsubscribePlan {
  // Claim-pitch links are unsigned (scope=pitch). RFC 8058 POST also accepts a bare
  // email when no cold token is present, matching the existing one-click handler.
  const unsignedPitch = opts?.allowUnsignedEmail && !params.token?.trim() && !!params.email?.trim();
  if (params.scope === "pitch" || unsignedPitch) {
    if (!params.email?.trim()) {
      return { ok: false, status: 400, error: "missing_parameters" };
    }
    const email = normalizeUnsubscribeEmail(params.email, { stripUPrefix: true });
    if (!email) return { ok: false, status: 400, error: "invalid_email" };
    return { ok: true, kind: "pitch", email };
  }

  const tokenRaw = params.token?.trim() ?? "";
  const emailRaw = params.email?.trim() ?? "";

  // ?slug=&token= never becomes a successful plan, even when slug is present.
  if (tokenRaw) {
    const token = normalizeColdToken(tokenRaw);
    if (!token) return { ok: false, status: 400, error: "malformed_token" };
    if (!emailRaw) return { ok: false, status: 400, error: "missing_parameters" };
    const email = normalizeUnsubscribeEmail(emailRaw);
    if (!email) return { ok: false, status: 400, error: "invalid_email" };
    return { ok: true, kind: "cold", token, email };
  }

  return { ok: false, status: 400, error: "missing_parameters" };
}
