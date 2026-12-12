import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin, LISTINGS_TABLE } from "../../../lib/supabase";
import { suppressEmail } from "@/lib/suppression";
import {
  COLD_UNSUB_REASON,
  COLD_UNSUB_SOURCE,
  planUnsubscribe,
} from "@/lib/unsubscribe";

// Unsubscribe for doineedlegaladvice.com.
//
// ?email=&scope=pitch  claim-pitch one-click. Writes public.email_suppressions.
// ?token=&email=       cold-outreach one-click (GET and RFC 8058 POST). The token
//   must be a 32-hex outreach_unsub_token that exists on a listing. The address in
//   the link is upserted to email_suppressions directly, including when that listing
//   row has an empty email or a different email than the link. The listing flag is
//   only a mirror and is not the success signal.
// ?slug=&token=        legacy owner-notification links are rejected. This route must
//   not wipe the listing owner address.

export const dynamic = "force-dynamic";

async function suppressPitch(email: string): Promise<boolean> {
  const res = await suppressEmail(email, "claim_pitch_unsubscribe", "claim_pitch_one_click");
  await supabaseAdmin
    .from(LISTINGS_TABLE)
    .update({ outreach_unsubscribed: true })
    .eq("email", email)
    .then(undefined, () => undefined);
  return res.ok;
}

async function suppressCold(token: string, email: string): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
  const { data, error } = await supabaseAdmin
    .from(LISTINGS_TABLE)
    .select("id")
    .eq("outreach_unsub_token", token)
    .limit(1);
  if (error) {
    console.error("cold unsubscribe token lookup failed:", error.message);
    return { ok: false, status: 500, error: "token_lookup_failed" };
  }
  if (!data?.length) {
    return { ok: false, status: 400, error: "invalid_token" };
  }

  const written = await suppressEmail(email, COLD_UNSUB_REASON, COLD_UNSUB_SOURCE);
  if (!written.ok) {
    console.error("cold unsubscribe suppression failed:", written.error);
    return { ok: false, status: 500, error: "suppression_failed" };
  }

  try {
    const mirror = await supabaseAdmin
      .from(LISTINGS_TABLE)
      .update({ outreach_unsubscribed: true })
      .eq("outreach_unsub_token", token);
    if (mirror.error) {
      console.error("cold unsubscribe listing mirror failed:", mirror.error.message);
    }
  } catch (err) {
    console.error("cold unsubscribe listing mirror threw:", err instanceof Error ? err.message : err);
  }

  return { ok: true };
}

function page(title: string, body: string, status: number) {
  return new NextResponse(
    `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${title}</title></head>` +
      `<body style="font-family:sans-serif;max-width:600px;margin:60px auto;text-align:center">` +
      `<h1>${title}</h1>${body}</body></html>`,
    { status, headers: { "Content-Type": "text/html" } }
  );
}

function invalidPage() {
  return page(
    "Invalid unsubscribe link",
    "<p>This link is missing required parameters or the token is not valid. " +
      "Contact terry@marketingteaminabox.com for help.</p>",
    400,
  );
}

function failedPage() {
  return page(
    "Unsubscribe failed",
    "<p>We could not save this unsubscribe request. " +
      "Contact terry@marketingteaminabox.com for help.</p>",
    500,
  );
}

function successPage(kind: "pitch" | "cold") {
  const detail = kind === "pitch"
    ? "You will not receive any more listing-claim emails from us at this address."
    : "You will not receive any more emails from us about this listing.";
  return page(
    "You have been unsubscribed",
    `<p>${detail}</p>` +
      "<p>If this was a mistake, reply to terry@marketingteaminabox.com</p>",
    200,
  );
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const plan = planUnsubscribe({
    token: searchParams.get("token"),
    email: searchParams.get("email"),
    slug: searchParams.get("slug"),
    scope: searchParams.get("scope"),
  });
  if (!plan.ok) return invalidPage();

  if (plan.kind === "pitch") {
    const ok = await suppressPitch(plan.email);
    return ok ? successPage("pitch") : failedPage();
  }

  const result = await suppressCold(plan.token, plan.email);
  if (!result.ok) return result.status === 400 ? invalidPage() : failedPage();
  return successPage("cold");
}

// RFC 8058 one-click unsubscribe. Mail clients POST here when honoring
// List-Unsubscribe-Post: List-Unsubscribe=One-Click. The token and email stay on
// the query string. Success is JSON only after email_suppressions has the address.
export async function POST(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const plan = planUnsubscribe(
    {
      token: searchParams.get("token"),
      email: searchParams.get("email"),
      slug: searchParams.get("slug"),
      scope: searchParams.get("scope"),
    },
    { allowUnsignedEmail: true },
  );
  if (!plan.ok) {
    return NextResponse.json({ success: false, error: plan.error }, { status: plan.status });
  }

  if (plan.kind === "pitch") {
    const ok = await suppressPitch(plan.email);
    if (!ok) {
      return NextResponse.json({ success: false, error: "suppression_failed" }, { status: 500 });
    }
    return NextResponse.json({ success: true, unsubscribed: true });
  }

  const result = await suppressCold(plan.token, plan.email);
  if (!result.ok) {
    return NextResponse.json({ success: false, error: result.error }, { status: result.status });
  }
  return NextResponse.json({ success: true, unsubscribed: true });
}
