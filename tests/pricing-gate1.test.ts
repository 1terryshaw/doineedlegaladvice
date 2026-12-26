// Gate 1 pricing source guards. No network, no DB.
// Run: npx tsx --test tests/pricing-gate1.test.ts
import assert from "node:assert/strict";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import PricingPage from "../app/pricing/page";
import { readFileSync } from "node:fs";

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const table = read("components/PricingTable.tsx");
const page = read("app/pricing/page.tsx");

test("exactly three approved tiers with summaries", () => {
  assert.equal((table.match(/data-pricing-card=/g) || []).length, 1);
  assert.equal((table.match(/    name: "/g) || []).length, 3);
  for (const s of [
    'name: "Free"', 'price: "$0"', 'name: "Sales Team"', 'price: "$49"',
    'name: "Sales Team + Agentic Growth Engine"', 'price: "$199"',
    "Claim your listing and get found by local buyers.",
    "A custom website or funnel plus a researched opportunity every day.",
    "Specialized AI agents handle three researched opportunities a day",
    "Full Agentic Scale", "Request Sample List",
  ]) assert.ok(table.includes(s), s);
});

test("country pricing, free trial and dashboard upgrade after claiming", () => {
  for (const s of [
    "Prices follow your country", "CA$49", "CA$199", "plus HST in Canada",
    "US$49", "US$199", "with no HST in the United States",
    "7-day free trial included.", "card required up front", "Claim your free listing first",
    "upgrade from your owner dashboard",
  ]) assert.ok(table.includes(s), s);
  for (const source of [table, page]) {
    assert.doesNotMatch(source, /mailto:|Request Access|Opening by request|Leads Plus/i);
    assert.doesNotMatch(source, /Prices are USD/i);
  }
  assert.ok(table.includes("Existing buyers keep their"));
  assert.equal((table.match(/cta: "Claim Your Free Listing"/g) || []).length, 3);
  assert.equal((table.match(/href: "\/claim"/g) || []).length, 3);
  assert.ok(table.includes("Request sample list - www.doineedlegaladvice.com"));
  for (const bad of [
    "one business day", "Marketing Team in a Box",
    "Leads Plus", '"$19"', '"$99"', "$149", "$490", "$1,990",
    "human workforce", "pricing-canonical", "DossierCallout",
    "STAGING", "font-family",
  ]) assert.ok(!table.includes(bad), bad);
});

test("motion and page guards", () => {
  assert.ok(table.includes("180ms ease-out"));
  assert.ok(table.includes("translateY(-3px)"));
  assert.ok(table.includes("prefers-reduced-motion:reduce"));
  assert.ok(page.includes("Start free. Claim your listing, then upgrade from your dashboard when you are ready."));
  assert.ok(!/[\u2013\u2014]/.test(table + page));
});

test("the pricing route renders just the approved plans and claim links", () => {
  // The offline TSX runner uses the classic JSX runtime.
  Object.assign(globalThis, { React });
  const html = renderToStaticMarkup(React.createElement(PricingPage));
  assert.doesNotMatch(html, /mailto:|Leads Plus|Reviews Plus|Opening by request|Prices are USD|Request Access|Ranks &amp; Charters|[\u2013\u2014]/i);
  assert.deepEqual(html.match(/\$[0-9,.]+/g), ["$0", "$49", "$199", "$49", "$199", "$49", "$199"]);
  const cards = html.match(/<article\b[\s\S]*?<\/article>/g) ?? [];
  const tiers = ["Free", "Sales Team", "Sales Team + Agentic Growth Engine"];
  assert.equal(cards.length, tiers.length);
  cards.forEach((card, index) => {
    assert.ok(card.includes(`<h2>${tiers[index]}</h2>`));
    assert.match(card, /<a [^>]*href="\/claim"[^>]*>Claim Your Free Listing<\/a>/);
    assert.equal(card.includes("7-day free trial included."), index > 0);
  });
});

test("cards carry the canonical feature lines, extras behind See all features", () => {
  const free = [
    '"Claimed" badge - becomes "Reviews verified" once your Google rating loads',
    "Contact info, hours, services displayed",
    "Up to 3 photos",
    "Star rating + Google review count",
    "Customers call, email or visit you directly (no inquiry form)",
    "Custom description and service area",
  ];
  const sales = [
    "AI outreach to commercial businesses and associations: 1 researched opportunity a day, drafted for your approval. Nothing is sent without your OK.",
    "Customer inquiries sent straight to your inbox",
    "AI-powered outreach: auto-follow-ups to new inquiries",
    "Customizable email sequences for your prospects",
    "Monthly performance report delivered to your inbox",
    "Priority listing placement in search results",
    "Dedicated onboarding call to get you set up",
  ];
  const salesMore = [
    "Review highlights, a featured badge and a shareable listing link",
    "Team inbox: assign and track leads across your team",
    "A funnel with landing pages, built for you - keep your current website",
  ];
  const agentic = [
    "Everything in Sales Team, plus:",
    "Agentic Growth Engine: AI nurtures every lead automatically",
    "Smart re-engagement for cold prospects",
    "Review request automation after job completion",
    "Monthly growth analysis + recommendations call",
    "First listing in category search - guaranteed top placement",
  ];
  const agenticMore = [
    "All Sales Team features",
    "Custom AI persona trained on your business",
    "Direct integrations: Google Calendar, email, SMS",
  ];
  const lists = (key: string) =>
    (table.match(new RegExp(`^    ${key}: \\[\\n[\\s\\S]*?\\n    \\],`, "gm")) || []).map((block) =>
      block.split("\n").slice(1, -1).map((line) => line.trim().replace(/^["']|["'],$/g, "")),
    );
  assert.deepEqual(lists("features"), [free, sales, agentic]);
  assert.deepEqual(lists("expandedFeatures"), [salesMore, agenticMore]);
  assert.equal((table.match(/<summary>See all features<\/summary>/g) || []).length, 1);
});
