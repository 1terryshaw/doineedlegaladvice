// Run from the site root with node --test tests/uk-market.test.mjs.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { createServer } from "node:http";
import { setTimeout as wait } from "node:timers/promises";
import { after, before, test } from "node:test";

const table = "uk_solicitors";
const id = "a1b2c3d4-5678-4123-8567-a1b2c3d4e5f6";
const publicId = id;
const token = "fixture-token+with&symbols";
const slug = "OC123456";
let state = "verified";
let base, app;

// Only loopback fixtures. The public identifier and billing slug intentionally differ.
const mock = createServer(async (req, res) => {
  const { pathname, searchParams: query } = new URL(req.url, "http://localhost");
  const send = (data, status = 200) => {
    res.writeHead(status, { "Content-Type": "application/json" });
    res.end(JSON.stringify(data));
  };
  const name = pathname.split("/").pop();
  if (name === table + "_county_stats") return send([{ county: "Kent", county_slug: "kent" }]);
  if (name === "uk_claim_verify") {
    let body = "";
    for await (const part of req) body += part;
    const args = JSON.parse(body);
    if (args.p_table !== table || args.p_listing_id !== id || args.p_token !== token) return send("invalid");
    return send(state);
  }
  if (name === "owner_session_meta") {
    if (state === "meta-error") return send({}, 500);
    return send([{ revoked_at: state === "revoked" ? "2025-01-01" : null }]);
  }
  if (name === "owner_auth_events") return send({});
  if (name !== table || state === "read-error") return send({}, 500);
  if (query.get("id") !== "eq." + publicId) return send([], 406);
  if (!query.get("owner_auth_token")) return send([{ id }]);
  if (query.get("owner_auth_token") !== "eq." + token || query.get("is_claimed") !== "eq.true" ||
      query.get("is_published") !== "eq.true") return send([], 406);
  return send({
    slug: state === "no-slug" ? null : slug,
    business_name: "Example UK listing",
    is_claimed: state !== "unclaimed",
    owner_auth_token: state === "mismatch" ? "different" : token,
    owner_auth_token_expires_at: state === "expired" ? "2000-01-01T00:00:00Z" : state === "malformed" ? "bad" : null,
  });
});

async function listen(server) {
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  return server.address().port;
}

before(async () => {
  const dbPort = await listen(mock);
  const probe = createServer();
  const port = await listen(probe);
  await new Promise(resolve => probe.close(resolve));
  base = "http://127.0.0.1:" + port;
  app = spawn(process.execPath, ["node_modules/next/dist/bin/next", "dev", "-H", "127.0.0.1", "-p", String(port)], {
    stdio: "inherit",
    env: {
      PATH: process.env.PATH, HOME: process.env.HOME, NEXT_TELEMETRY_DISABLED: "1",
      NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:" + dbPort,
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "offline", SUPABASE_SERVICE_ROLE_KEY: "offline",
      STRIPE_SECRET_KEY: "sk_test_placeholder", NEXT_PUBLIC_BASE_URL: base, BILLING_SERVICE_URL: "https://billing.invalid", BILLING_VERTICAL_SLUG: "us-only",
    },
  });
  for (let i = 0; i < 100 && app.exitCode === null; i++) {
    try { await fetch(base + "/pricing"); return; } catch { await wait(200); }
  }
  assert.fail("Next did not start");
});

after(async () => {
  mock.close();
  if (app && app.exitCode === null) {
    app.kill("SIGTERM");
    await once(app, "exit");
  }
});

async function page(path, cookie = "") {
  const r = await fetch(base + path, {
    redirect: "manual", headers: { cookie, "x-vercel-ip-country": path.startsWith("/uk") ? "GB" : "US" },
  });
  assert.equal(r.status, 200);
  const html = await r.text();
  // Also inspect the full server payload before stripping hydration scripts.
  if (path.startsWith("/uk/owner")) assert.doesNotMatch(html, /fixture-token/);
  if (path === "/uk/pricing") {
    assert.doesNotMatch(html, /Leads Plus|Reviews Plus|Opening by request|Prices are USD|mailto:|[\u2013\u2014]/i);
  }
  return html.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, "");
}

function checkPrices(html, currency, claim) {
  const cards = [...html.matchAll(/<article\b[\s\S]*?<\/article>/g)].map(m => m[0]);
  assert.deepEqual(cards.map(c => c.match(/<h2[^>]*>(.*?)<\/h2>/)[1]),
    ["Free", "Sales Team", "Sales Team + Agentic Workforce"]);
  assert.deepEqual(cards.map(c => c.match(/class="gate1-price">([^<]+)/)[1]),
    [0, 49, 199].map(price => currency + price));
  for (const card of cards) {
    assert.deepEqual([...card.matchAll(/<a\b[^>]*href="([^"]+)"/g)].map(m => m[1]), [claim]);
  }
}

test("UK renders exactly three USD cards and the US route retains its own pricing", async () => {
  const us = await page("/pricing");
  checkPrices(us, "$", "/claim");
  assert.match(us, /\$49\b/);
  assert.match(us, /\$199\b/);
  assert.doesNotMatch(us, /£|\/uk\/claim/);
  const uk = await page("/uk/pricing");
  checkPrices(uk, "$", "/uk/claim");
  const cards = [...uk.matchAll(/<article\b[^>]*data-pricing-card=[\s\S]*?<\/article>/g)].map(m => m[0]);
  assert.equal(cards.length, 3);
  assert.deepEqual(uk.match(/\$[\d,.]+/g), ["$0", "$49", "$199", "$49", "$199"]);
  assert.doesNotMatch(uk, /£|GBP/);
  for (const [i, card] of cards.entries()) {
    assert.match(card, /href="\/uk\/claim"[^>]*>Claim Your Free Listing<\/a>/);
    assert.equal(card.includes("7-day free trial included."), i > 0);
  }
  const lines = html => [...html.matchAll(/<\/span><span>([^<]+)<\/span><\/li>/g)].map(m => m[1].replace(/&quot;/g, '"'));
  assert.deepEqual(cards.map(lines), [
    [
      '"Claimed" badge - becomes "Reviews verified" once your Google rating loads',
      "Contact info, hours, services displayed",
      "Up to 3 photos",
      "Star rating + Google review count",
      "Customers call, email or visit you directly (no inquiry form)",
      "Custom description and service area",
    ],
    [
      "AI outreach to commercial businesses and associations: 1 researched opportunity a day, drafted for your approval. Nothing is sent without your OK.",
      "Customer inquiries sent straight to your inbox",
      "AI-powered outreach: auto-follow-ups to new inquiries",
      "Customizable email sequences for your prospects",
      "Monthly performance report delivered to your inbox",
      "Priority listing placement in search results",
      "Dedicated onboarding call to get you set up",
      "Review highlights, a featured badge and a shareable listing link",
      "Team inbox: assign and track leads across your team",
      "A funnel with landing pages, built for you - keep your current website",
    ],
    [
      "Everything in Sales Team, plus:",
      "Agentic Growth Engine: AI nurtures every lead automatically",
      "Smart re-engagement for cold prospects",
      "Review request automation after job completion",
      "Monthly growth analysis + recommendations call",
      "First listing in category search - guaranteed top placement",
      "All Sales Team features",
      "Custom AI persona trained on your business",
      "Direct integrations: Google Calendar, email, SMS",
    ],
  ]);
  assert.ok(uk.includes("Start free. Claim your listing, then upgrade from your dashboard when you are ready."));
  assert.match(uk, /UK buyers pay US\$49 or US\$199 a month plus VAT/);
  assert.ok(uk.includes("then upgrade from your owner dashboard"));
  assert.match(uk, /7-day free trial,\s*card required up front/);
  assert.doesNotMatch(uk, /Leads Plus|Reviews Plus|Opening by request|CAD|HST|mailto:|[\u2013\u2014]|href="\/(?:claim|pricing|owner)/i);
  assert.match(await page("/uk/claim"), /href="\/uk\/kent"/);
});

const post = (cookie, path = "/api/owner-central-redirect-uk") =>
  fetch(base + path, { method: "POST", headers: { cookie }, redirect: "manual" });

test("verified UK claims open the correct tenant without exposing the token in HTML", async () => {
  const link = base + "/api/uk/claim/verify?" + new URLSearchParams({ slug: publicId, token });
  for (state of ["invalid", "error"]) {
    const r = await fetch(link, { redirect: "manual" });
    assert.equal(r.headers.get("set-cookie"), null);
  }
  for (state of ["verified", "verified_legacy", "already_verified"]) {
    const r = await fetch(link, { redirect: "manual" });
    assert.equal(r.status, 303);
    assert.equal(r.headers.get("location"), base + "/uk/owner");
    const set = r.headers.get("set-cookie");
    assert.match(set, /HttpOnly/i);
    assert.match(set, /SameSite=Lax/i);
    const cookie = set.split(";")[0];
    const dashboard = await page(state === "verified" ? "/uk/owner/" + slug : "/uk/owner", cookie);
    assert.match(dashboard, /action="\/api\/owner-central-redirect-uk" method="POST"/i);
    assert.doesNotMatch(dashboard, /fixture-token/);
    assert.ok(dashboard.includes("/uk/directory/" + publicId));
    const bridge = await post(cookie);
    assert.equal(bridge.status, 303);
    assert.equal(bridge.headers.get("cache-control"), "no-store");
    assert.equal(bridge.headers.get("referrer-policy"), "no-referrer");
    const url = new URL(bridge.headers.get("location"));
    assert.equal(url.origin + url.pathname, "https://billing.invalid/api/owner-entry");
    assert.deepEqual(Object.fromEntries(url.searchParams), { vertical: "solicitor_uk", slug, token });
    assert.match((await post(cookie, "/api/uk/owner/logout")).headers.get("set-cookie"), /Max-Age=0/i);
  }
});

test("US, malformed, mismatched, expired, unclaimed, revoked and unreadable sessions stay on site", async () => {
  const value = encodeURIComponent(publicId + ":" + token);
  const key = table + "_owner_token=";
  async function refused(cookie) {
    const r = await post(cookie);
    assert.equal(r.status, 303);
    assert.equal(r.headers.get("location"), base + "/uk/owner");
  }
  state = "verified";
  for (const cookie of ["", "legal_owner_token=" + value, key + "broken", key + "wrong:" + token]) {
    await refused(cookie);
  }
  for (state of ["mismatch", "unclaimed", "expired", "malformed", "revoked", "read-error", "meta-error", "no-slug"]) {
    await refused(key + value);
  }
  assert.doesNotMatch(await page("/uk/owner", key + value), /owner-central-redirect-uk|Example UK listing/);
});
