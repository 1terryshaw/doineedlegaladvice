import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { NextRequest } from "next/server";
import {
  normalizeColdToken,
  normalizeUnsubscribeEmail,
  planUnsubscribe,
} from "../lib/unsubscribe";

process.env.NEXT_PUBLIC_SUPABASE_URL ||= "https://example.supabase.co";
process.env.SUPABASE_SERVICE_ROLE_KEY ||= "test-service-role-key";

const TOKEN = "a".repeat(32);

test("cold token must be 32 hex characters", () => {
  assert.equal(normalizeColdToken(TOKEN), TOKEN);
  assert.equal(normalizeColdToken(TOKEN.toUpperCase()), TOKEN);
  assert.equal(normalizeColdToken(`  ${TOKEN}  `), TOKEN);
  assert.equal(normalizeColdToken("not-a-token"), null);
  assert.equal(normalizeColdToken("a".repeat(31)), null);
  assert.equal(normalizeColdToken("a".repeat(33)), null);
  assert.equal(normalizeColdToken("zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz"), null);
  assert.equal(normalizeColdToken("11111111-2222-3333-4444-555555555555"), null);
  assert.equal(normalizeColdToken(""), null);
  assert.equal(normalizeColdToken(null), null);
});

test("unsubscribe email accepts a normal address and rejects malformed ones", () => {
  assert.equal(normalizeUnsubscribeEmail("  Owner@Example.com "), "Owner@Example.com");
  assert.equal(normalizeUnsubscribeEmail("a+b@firm.co.uk"), "a+b@firm.co.uk");
  assert.equal(normalizeUnsubscribeEmail("not-an-email"), null);
  assert.equal(normalizeUnsubscribeEmail("a b@firm.com"), null);
  assert.equal(normalizeUnsubscribeEmail(""), null);
  assert.equal(normalizeUnsubscribeEmail("u-owner@firm.com"), "u-owner@firm.com");
  assert.equal(
    normalizeUnsubscribeEmail("u-owner@firm.com", { stripUPrefix: true }),
    "owner@firm.com",
  );
  assert.equal(
    normalizeUnsubscribeEmail("u-u-owner@firm.com", { stripUPrefix: true }),
    "u-owner@firm.com",
  );
});

test("cold plan requires a real token and email and does not depend on slug", () => {
  const plan = planUnsubscribe({
    token: TOKEN,
    email: "person@firm.com",
    slug: "some-listing",
    scope: null,
  });
  assert.deepEqual(plan, { ok: true, kind: "cold", token: TOKEN, email: "person@firm.com" });
});

test("malformed cold token is rejected with 400", () => {
  const plan = planUnsubscribe({
    token: "nope",
    email: "person@firm.com",
    slug: null,
    scope: null,
  });
  assert.deepEqual(plan, { ok: false, status: 400, error: "malformed_token" });
});

test("legacy slug and token links are rejected and never clear an owner address", () => {
  const plan = planUnsubscribe({
    token: "11111111-2222-3333-4444-555555555555",
    email: null,
    slug: "some-listing",
    scope: null,
  });
  assert.equal(plan.ok, false);
  if (!plan.ok) assert.equal(plan.status, 400);
  assert.equal("clearOwnerEmail" in plan, false);
});

test("missing cold params are 400", () => {
  assert.equal(
    planUnsubscribe({ token: null, email: null, slug: null, scope: null }).ok,
    false,
  );
  const emailOnly = planUnsubscribe({
    token: null,
    email: "person@firm.com",
    slug: null,
    scope: null,
  });
  assert.deepEqual(emailOnly, { ok: false, status: 400, error: "missing_parameters" });
});

test("claim-pitch scope strips one u- prefix and does not require a cold token", () => {
  assert.deepEqual(
    planUnsubscribe({
      token: null,
      email: "u-owner@firm.com",
      slug: null,
      scope: "pitch",
    }),
    { ok: true, kind: "pitch", email: "owner@firm.com" },
  );
  const missing = planUnsubscribe({ token: null, email: null, slug: null, scope: "pitch" });
  assert.deepEqual(missing, { ok: false, status: 400, error: "missing_parameters" });
});

test("a failed suppression write is an error and does not claim unsubscribed", async () => {
  const { GET, POST } = await import("../app/api/unsubscribe/route");
  const base = "https://doineedlegaladvice.com/api/unsubscribe";
  const token = "a".repeat(32);

  const post = await POST(new NextRequest(
    `${base}?token=${token}&email=person@firm.com`,
    { method: "POST", body: "List-Unsubscribe=One-Click" },
  ));
  assert.equal(post.status, 500);
  const postBody = await post.json();
  assert.equal(postBody.success, false);
  assert.equal(postBody.unsubscribed, undefined);

  const pitch = await GET(new NextRequest(`${base}?scope=pitch&email=u-person@firm.com`));
  assert.equal(pitch.status, 500);
  const pitchHtml = await pitch.text();
  assert.equal(/unsubscribed/i.test(pitchHtml), false);
});

test("rejected unsubscribe requests do not claim unsubscribed", async () => {
  const { GET, POST } = await import("../app/api/unsubscribe/route");
  const base = "https://doineedlegaladvice.com/api/unsubscribe";

  const malformed = await GET(new NextRequest(`${base}?token=nope&email=person@firm.com`));
  assert.equal(malformed.status, 400);
  const malformedHtml = await malformed.text();
  assert.equal(/unsubscribed/i.test(malformedHtml), false);

  const legacy = await POST(new NextRequest(
    `${base}?slug=some-listing&token=11111111-2222-3333-4444-555555555555`,
    { method: "POST", body: "List-Unsubscribe=One-Click" },
  ));
  assert.equal(legacy.status, 400);
  const legacyBody = await legacy.json();
  assert.equal(legacyBody.success, false);
  assert.equal(legacyBody.unsubscribed, undefined);

  const missing = await POST(new NextRequest(base, { method: "POST" }));
  assert.equal(missing.status, 400);
  const missingBody = await missing.json();
  assert.equal(missingBody.unsubscribed, undefined);
});

test("unsubscribe route writes central suppression and does not clear owner_email", () => {
  const src = readFileSync(new URL("../app/api/unsubscribe/route.ts", import.meta.url), "utf8");
  assert.equal(src.includes("owner_email"), false);
  assert.equal(src.includes("doineeda" + "lawyer.com"), false);
  assert.equal(src.includes("\u2014"), false);
  assert.equal(src.includes("suppressEmail"), true);
  assert.equal(src.includes("COLD_UNSUB_SOURCE"), true);
  assert.equal(src.includes("outreach_unsub_token"), true);
  const helper = readFileSync(new URL("../lib/unsubscribe.ts", import.meta.url), "utf8");
  const suppression = readFileSync(new URL("../lib/suppression.ts", import.meta.url), "utf8");
  assert.equal(helper.includes("cold_outreach_one_click"), true);
  assert.equal(helper.includes("\u2014"), false);
  assert.equal(suppression.includes("email_suppressions"), true);
  assert.equal(suppression.includes("ignoreDuplicates"), true);
  assert.equal(suppression.includes("\u2014"), false);
  assert.equal(src.includes('unsubscribed: true'), true);
});
