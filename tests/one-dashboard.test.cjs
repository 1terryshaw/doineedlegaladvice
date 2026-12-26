// One Owner Dashboard: runs the real owner routes and pages with an in-memory
// database. No network, no DB. Run: node --test tests/one-dashboard.test.cjs
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");
const root = path.resolve(__dirname, "..");
const VERTICAL = "lawyer";
const UK_VERTICAL = "solicitor_uk";
const SITE = "https://site.invalid";
const SLUG = "business-1";
const TOKEN = "fixture-token-1";
Object.assign(process.env, { NEXT_PUBLIC_BASE_URL: SITE, NEXT_PUBLIC_SITE_URL: SITE, BILLING_SERVICE_URL: "https://billing.invalid", BILLING_VERTICAL_SLUG: VERTICAL });
global.fetch = async () => { throw Error("Network forbidden in fixtures"); };

// Loaded for real; every other project module is a stub.
const REAL = ["owner-surface", "owner-ctx", "auth", "owner-authorization", "owner-session-guard", "owner-central-session", "upgrade-intent", "vertical.config", "get-found", "uk-owner", "constants", "seo", "provinces", "listing-columns", "region-scope", "category-registry", "pricing-label", "legal-consolidation"];
const stub = () => new Proxy({ __esModule: true }, { get: (t, k) => (k in t ? t[k] : k === "default" ? {} : /^((is|can|has|parse|deny)[A-Z]|tokenPastExpiry)/.test(String(k)) ? () => null : async () => null) });

function fixture({ mode = "central_only", ukMode = "central_only", dbError = false, row = {}, cookies = {}, session = true } = {}) {
  const listing = { id: "1", slug: SLUG, name: "Business 1", business_name: "Business 1", owner_email: "o@example.test", company_number: "C1",
    claimed: true, is_claimed: true, claimed_at: new Date().toISOString(), owner_auth_token: TOKEN, owner_auth_token_expires_at: null, is_published: true, ...row };
  const flags = { mode, reads: 0 };
  const db = { rpc: async () => ({ data: null, error: null }), from(table) {
    let update = null;
    const filters = [];
    const b = new Proxy({}, { get(_t, k) {
      if (k === "then") return (res, rej) => {
        let out;
        if (table === "empire_verticals") {
          flags.reads += 1;
          const v = filters.find(([c]) => c === "vertical_slug")?.[1];
          const m = v === VERTICAL ? flags.mode : v === UK_VERTICAL ? ukMode : null;
          out = dbError || !m ? { data: null, error: { message: "down" } } : { data: { owner_surface_mode: m }, error: null };
        } else if (/listings|operators|^uk_/.test(table)) {
          const match = filters.every(([c, v]) => listing[c] === v || (c === "id" && v === listing.company_number));
          if (update) { if (match) Object.assign(listing, update); out = { error: null, count: match ? 1 : 0, data: match ? [{ ...listing }] : [] }; }
          else out = match ? { data: { ...listing }, error: null } : { data: null, error: { message: "none" } };
        } else out = { data: null, error: null, count: 0 };
        return Promise.resolve(out).then(res, rej);
      };
      if (k === "eq") return (c, v) => { filters.push([c, v]); return b; };
      if (k === "update") return (v) => { update = v; return b; };
      return () => b;
    } });
    return b;
  } };
  const jar = { ...cookies };
  const redirect = (location) => { throw Object.assign(Error("redirect"), { location }); };
  class NextResponse {
    constructor(body, init = {}) { this.body = body; this.status = init.status ?? 200; }
    static redirect(location, init) {
      const set = {};
      return { location: String(location), status: (typeof init === "object" ? init.status : init) ?? 307, set, headers: new Map(), cookies: { set: (k, v) => { typeof k === "object" ? (set[k.name] = k.value) : (set[k] = v); }, delete: (k) => { set[k] = null; } } };
    }
    static json(body, init = {}) { return { body, status: init.status ?? 200 }; }
  }
  const mocks = {
    "@/lib/supabase": { supabaseAdmin: db, LISTINGS_TABLE: "t_listings", TRADE_CATEGORY: "t" },
    "@/lib/supabase-server": { supabaseAdmin: db, createServiceClient: () => db },
    "next/server": { NextResponse },
    "next/headers": { cookies: async () => ({ get: (k) => (k in jar ? { value: jar[k] } : undefined) }) },
    "next/navigation": { redirect, notFound: () => { throw Error("notFound"); } },
    "next/cache": { revalidateTag() {}, revalidatePath() {}, unstable_cache: (f) => f },
    "next/link": "a",
    "react/jsx-runtime": { jsx: (type, props) => ({ type, props }), jsxs: (type, props) => ({ type, props }), Fragment: "f" },
    react: { cache: (f) => f, Suspense: "s" },
  };
  const cache = new Map();
  const load = (file) => {
    file = path.resolve(root, file);
    if (cache.has(file)) return cache.get(file).exports;
    const mod = { exports: {} };
    cache.set(file, mod);
    const code = ts.transpileModule(fs.readFileSync(file, "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true, jsx: ts.JsxEmit.ReactJSX } }).outputText;
    const req = (n) => {
      if (Object.hasOwn(mocks, n)) return mocks[n];
      if (n.startsWith("@/components/")) return { __esModule: true, default: n };
      if (n.startsWith("@/lib/uk-") && n !== "@/lib/uk-owner" && fs.existsSync(path.join(root, n.slice(2) + ".ts")) && /UK_TABLE/.test(fs.readFileSync(path.join(root, n.slice(2) + ".ts"), "utf8"))) return { __esModule: true, UK_TABLE: "uk_fixture" };
      if (n.startsWith("@/lib/") && !REAL.includes(n.slice(6))) return stub();
      if (n.startsWith(".")) { const p = path.resolve(path.dirname(file), n); return load(fs.existsSync(p) && fs.statSync(p).isFile() ? p : p + ".ts"); }
      if (n.startsWith("@/")) return load(n.slice(2) + ".ts");
      return require(n);
    };
    new Function("require", "module", "exports", code)(req, mod, mod.exports);
    return mod.exports;
  };
  if (session) {
    const probe = NextResponse.redirect("x");
    load("lib/auth.ts").setAuthCookie(probe, TOKEN, SLUG);
    Object.assign(jar, probe.set);
  }
  const page = async (file, sp = {}, params = { slug: SLUG }) => {
    try { return { rendered: await load(file).default({ params: Object.assign(Promise.resolve(params), params), searchParams: Object.assign(Promise.resolve(sp), sp) }) }; }
    // A page body that trips on a stub was reached, which is all these tests ask of it.
    catch (e) { return e.location ? { location: e.location } : { rendered: e }; }
  };
  return { load, page, flags, listing, jar, NextResponse };
}
const has = (f) => fs.existsSync(path.join(root, f));
const LP = has("lib/upgrade-intent.ts") ? { plan: "leads-plus", mode: "trial", cycle: "monthly" } : null;
const PAGES = [["app/owner/[slug]/page.tsx", "dashboard"], ["app/owner/[slug]/edit/page.tsx", "edit"], ["app/owner/[slug]/get-found/page.tsx", "get-found"]].filter(([f]) => has(f));
const LOGIN = "app/owner/login/page.tsx";
const lp = (f) => LP && fs.readFileSync(path.join(root, f), "utf8").includes("lpIntent"); // some routes never carried the choice
const LANDING = "/owner/";
const handoff = (ctx) => `/api/owner-central-redirect?ctx=${encodeURIComponent(ctx)}`;
const form = (o) => ({ url: `${SITE}/x`, headers: new Headers(), cookies: { get: () => undefined }, formData: async () => new Map(Object.entries(o)) });
const claim = (f, extra = {}) => f.load("app/api/claim/verify/route.ts").POST(form({ token: TOKEN, slug: SLUG, ...extra }));

test("flag reader: 30s cache, fails safe to in_site on error or unknown value", async () => {
  const f = fixture();
  const { ownerSurfaceMode } = f.load("lib/owner-surface.ts");
  assert.equal(await ownerSurfaceMode(), "central_only");
  f.flags.mode = "in_site";
  assert.equal(await ownerSurfaceMode(), "central_only");
  assert.equal(f.flags.reads, 1);
  const now = Date.now;
  try { Date.now = () => now() + 31_000; assert.equal(await ownerSurfaceMode(), "in_site"); } finally { Date.now = now; }
  assert.equal(await fixture({ dbError: true }).load("lib/owner-surface.ts").ownerSurfaceMode(), "in_site");
  assert.equal(await fixture({ mode: "bogus" }).load("lib/owner-surface.ts").ownerSurfaceMode(), "in_site");
});

test("claim: central under central_only, in-site under in_site or a flag read failure", async () => {
  const f = fixture({ session: false, row: { claimed: false, is_claimed: false } });
  const r = await claim(f);
  assert.equal(r.status, 303);
  assert.equal(r.location, SITE + handoff("dashboard"));
  assert.ok(Object.values(r.set).includes(`${SLUG}:${TOKEN}`));
  for (const o of [{ mode: "in_site" }, { dbError: true }]) assert.ok((await claim(fixture(o))).location.startsWith(`${SITE}${LANDING}${SLUG}`));
  if (lp("app/api/claim/verify/route.ts")) assert.match((await claim(fixture(), LP)).location, new RegExp(`^${SITE}${LANDING}${SLUG}\\?.*plan=leads-plus`));
});

test("owner pages hand off with their query under central_only and never on a fallback landing", async () => {
  for (const [file, section] of PAGES) {
    assert.equal((await fixture().page(file, { saved: "1", token: "SECRET" })).location, handoff(`${section}?saved=1`), file);
    for (const [o, sp] of [[{}, { central_fallback: "1" }], [{ mode: "in_site" }, {}], [{ dbError: true }, {}]]) {
      const r = await fixture(o).page(file, sp);
      assert.ok(!(r.location ?? "").includes("owner-central-redirect"), file);
      if (o.mode !== "in_site" && !o.dbError && (r.location ?? "").startsWith(`/owner/${SLUG}`)) assert.match(r.location, /central_fallback=1/, file);
    }
  }
});

test("login: live session hands off, stale or missing session gets the form, never a loop", async () => {
  assert.equal((await fixture().page(LOGIN)).location, handoff("dashboard"));
  if (LP) assert.equal((await fixture().page(LOGIN, LP)).location, handoff("dashboard?plan=leads-plus&cycle=monthly&mode=trial"));
  for (const o of [{ row: { owner_auth_token: "rotated" } }, { row: { claimed: false, is_claimed: false } }, { row: { owner_auth_token_expires_at: "2000-01-01T00:00:00Z" } }, { session: false }, { mode: "in_site" }])
    assert.ok((await fixture(o).page(LOGIN)).rendered, JSON.stringify(o));
  assert.ok((await fixture().page(LOGIN, { error: "expired" })).rendered);
});

test("magic link lands on the handoff under central_only and in-site otherwise", async () => {
  const go = (o, q = "") => fixture(o).load("app/api/owner/auth/route.ts").GET({ url: `${SITE}/api/owner/auth?slug=${SLUG}&token=${TOKEN}${q}` });
  assert.equal((await go()).location, SITE + handoff("dashboard"));
  if (lp("app/api/owner/auth/route.ts")) assert.equal((await go({}, "&plan=leads-plus&mode=trial")).location, SITE + handoff("dashboard?plan=leads-plus&cycle=monthly&mode=trial"));
  assert.equal((await go({ mode: "in_site" })).location, `${SITE}/owner/${SLUG}`);
});

test("bridge: GET and POST carry ctx and allowed intents only; signed-out ctx is parked and used once", async () => {
  const get = (o, q) => fixture(o).load("app/api/owner-central-redirect/route.ts").GET({ url: `${SITE}/api/owner-central-redirect${q}` });
  const ok = await get({}, "?ctx=edit%3Fsaved%3D1&intent=compare-plans");
  const u = new URL(ok.location);
  assert.equal(ok.status, 303);
  assert.equal(u.origin + u.pathname, "https://billing.invalid/api/owner-entry");
  assert.deepEqual(Object.fromEntries(u.searchParams), { vertical: VERTICAL, slug: SLUG, token: TOKEN, intent: "compare-plans", ctx: "edit?saved=1" });
  const junk = new URL((await get({}, "?intent=evil&ctx=https://evil.invalid")).location);
  assert.equal(junk.searchParams.get("intent"), null);
  assert.equal(junk.searchParams.get("ctx"), null);
  for (const row of [{ claimed: false, is_claimed: false }, { owner_auth_token_expires_at: "2000-01-01T00:00:00Z" }]) assert.equal((await get({ row }, "")).location, `${SITE}/owner/login`);
  const out = await get({ session: false }, "?ctx=edit%3Fsaved%3D1");
  assert.equal(out.location, `${SITE}/owner/login`);
  assert.equal(out.set.owner_handoff_ctx, "edit?saved=1");
  const back = await get({ cookies: { owner_handoff_ctx: "edit?saved=1" } }, "?ctx=dashboard");
  assert.equal(new URL(back.location).searchParams.get("ctx"), "edit?saved=1");
  assert.equal(back.set.owner_handoff_ctx, null);
  const post = await fixture().load("app/api/owner-central-redirect/route.ts").POST(form({}));
  assert.equal(new URL(post.location).searchParams.get("slug"), SLUG);
});

test("UK owner page follows the UK row's flag, not the US one, and never loops", async () => {
  const UK = "app/uk/owner/[[...slug]]/page.tsx";
  const uk = (o = {}, sp = {}) => {
    const f = fixture({ session: false, ...o });
    if (o.ukSession !== false) { const p = f.NextResponse.redirect("x"); f.load("lib/uk-owner.ts").setUkOwnerCookie(p, "C1", TOKEN); Object.assign(f.jar, p.set); }
    return f.page(UK, sp, {});
  };
  assert.equal((await uk({ mode: "in_site" })).location, "/api/owner-central-redirect-uk");
  for (const [o, sp] of [[{ ukMode: "in_site" }], [{ dbError: true }], [{ ukSession: false }], [{ row: { owner_auth_token: "rotated" } }], [{}, { central_fallback: "1" }]])
    assert.ok((await uk(o, sp)).rendered, JSON.stringify([o, sp]));
  const f = fixture({ session: false });
  const p = f.NextResponse.redirect("x");
  f.load("lib/uk-owner.ts").setUkOwnerCookie(p, "C1", TOKEN);
  Object.assign(f.jar, p.set);
  for (const m of ["GET", "POST"]) {
    const u = new URL((await f.load("app/api/owner-central-redirect-uk/route.ts")[m]()).location);
    assert.deepEqual([u.pathname, u.searchParams.get("vertical"), u.searchParams.get("slug")], ["/api/owner-entry", UK_VERTICAL, SLUG]);
  }
});
