// Spec B3: Before You Sign checklist. Claimed-only co-brand, plain copy, official URLs.
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import {
  CHECKLIST,
  INTRO,
  JURISDICTION_LABELS,
  JURISDICTION_TABS,
  LISTING_SELECT,
  LOCAL_PROS_HEADING,
  LOCAL_PROS_NOTE,
  NO_FIRM_LINE,
  NON_ADVICE_DISCLAIMER,
  OFFICIAL_SOURCES,
  PAGE_DESCRIPTION,
  PAGE_TITLE,
  SOURCES_NOTE,
  checklistHref,
  cobrandDecision,
  parseFromSlug,
  parseJurisdiction,
  readClaimedListing,
  type ClaimedListingRow,
  type ListingReader,
} from "../lib/before-you-sign";
import { stripEmDashForChecklist } from "../lib/plain-copy";
import verticalConfig from "../lib/vertical.config";

const EM = "\u2014";
const ROOT = path.resolve(__dirname, "..");

const EXPECTED_URLS = [
  "https://flsc.ca/about-us/",
  "https://lso.ca/find-a-legal-professional-and-public-resources/how-to-find-a-lawyer-or-paralegal/lawyer-and-paralegal-directory",
  "https://www.lawsociety.bc.ca/lsbc/apps/lkup/directory/mbr-search.cfm",
  "https://www.lawsociety.ab.ca/public/findalawyer/",
  "https://www.barreau.qc.ca/en/find-a-lawyer/",
  "https://apps.calbar.ca.gov/attorney/LicenseeSearch/QuickSearch",
  "https://www.texasbar.com/AM/Template.cfm?Section=Find_A_Lawyer&Template=/CustomSource/MemberDirectory/Search_Form_Client_Main.cfm&Find=0",
  "https://www.floridabar.org/directories/find-mbr/",
];

const COPY_FILES = [
  "lib/before-you-sign.ts",
  "lib/plain-copy.ts",
  "app/learn/before-you-sign/page.tsx",
  "components/before-you-sign/PrintButton.tsx",
  "components/Disclaimer.tsx",
  "components/FooterTagline.tsx",
  "components/LegalDisclaimer.tsx",
];

function read(rel: string): string {
  return fs.readFileSync(path.join(ROOT, rel), "utf8");
}

function claimedRow(overrides: Partial<ClaimedListingRow> = {}): ClaimedListingRow {
  return {
    slug: "acme-law",
    business_name: "Acme Law",
    city: "Austin",
    country: "US",
    is_claimed: true,
    ...overrides,
  };
}

function reader(
  result: { data: ClaimedListingRow | null; error: { message: string } | null },
  ops: string[],
): ListingReader {
  const query = {
    eq(column: string, value: string) {
      ops.push(`eq:${column}=${value}`);
      return query;
    },
    neq(column: string, value: boolean) {
      ops.push(`neq:${column}=${String(value)}`);
      return query;
    },
    maybeSingle() {
      ops.push("maybeSingle");
      return Promise.resolve(result);
    },
    insert() {
      ops.push("insert");
      return query;
    },
    update() {
      ops.push("update");
      return query;
    },
    upsert() {
      ops.push("upsert");
      return query;
    },
    delete() {
      ops.push("delete");
      return query;
    },
  };
  return {
    from(table: string) {
      ops.push(`from:${table}`);
      return {
        select(columns: string) {
          ops.push(`select:${columns}`);
          return query;
        },
      };
    },
  };
}

test("claimed slug co-brands; missing, invalid, unknown, and unclaimed do not", () => {
  const from = parseFromSlug("Acme-Law");
  assert.deepEqual(from, { kind: "slug", slug: "acme-law" });
  assert.equal(
    cobrandDecision(from, claimedRow()),
    "Shared by Acme Law (Austin)",
  );
  assert.equal(
    cobrandDecision(from, claimedRow({ city: "  " })),
    "Shared by Acme Law",
  );
  assert.equal(cobrandDecision({ kind: "absent" }, claimedRow()), null);
  assert.equal(cobrandDecision({ kind: "invalid" }, claimedRow()), NO_FIRM_LINE);
  assert.equal(cobrandDecision(from, null), NO_FIRM_LINE);
  assert.equal(cobrandDecision(from, claimedRow({ is_claimed: false })), NO_FIRM_LINE);
  assert.equal(cobrandDecision(from, claimedRow({ is_claimed: null })), NO_FIRM_LINE);
  assert.equal(cobrandDecision(from, claimedRow({ slug: "other-law" })), NO_FIRM_LINE);
  assert.equal(cobrandDecision(from, claimedRow({ business_name: "  " })), NO_FIRM_LINE);

  const hidden = cobrandDecision(from, claimedRow({ is_claimed: false, business_name: "Hidden Law", city: "Toronto" }));
  assert.equal(hidden, NO_FIRM_LINE);
  assert.equal(hidden.includes("Hidden"), false);
  assert.equal(hidden.includes("Toronto"), false);
});

test("a firm name that contains an em dash is shown without one", () => {
  const line = cobrandDecision(parseFromSlug("acme-law"), claimedRow({
    business_name: `Acme ${EM} Law`,
    city: `Austin ${EM} TX`,
  }));
  assert.equal(line, "Shared by Acme, Law (Austin, TX)");
  assert.equal(line?.includes(EM), false);
});

test("from slug parsing rejects blanks and unsafe values", () => {
  assert.deepEqual(parseFromSlug(undefined), { kind: "absent" });
  assert.deepEqual(parseFromSlug("   "), { kind: "absent" });
  assert.deepEqual(parseFromSlug(["  Ok-Firm  "]), { kind: "slug", slug: "ok-firm" });
  assert.deepEqual(parseFromSlug("../etc"), { kind: "invalid" });
  assert.deepEqual(parseFromSlug("a b"), { kind: "invalid" });
  assert.deepEqual(parseFromSlug("law?from=other"), { kind: "invalid" });
});

test("jurisdiction defaults to both and only accepts us or ca", () => {
  assert.equal(parseJurisdiction(undefined), "both");
  assert.equal(parseJurisdiction("US"), "us");
  assert.equal(parseJurisdiction("ca"), "ca");
  assert.equal(parseJurisdiction([" ca "]), "ca");
  assert.equal(parseJurisdiction("uk"), "both");
  assert.equal(parseJurisdiction("both"), "both");
});

test("jurisdiction links keep a valid from slug and drop an invalid one", () => {
  const slug = parseFromSlug("acme-law");
  assert.equal(checklistHref("both", { kind: "absent" }), "/learn/before-you-sign");
  assert.equal(checklistHref("us", { kind: "absent" }), "/learn/before-you-sign?j=us");
  assert.equal(checklistHref("ca", slug), "/learn/before-you-sign?j=ca&from=acme-law");
  assert.equal(checklistHref("both", slug), "/learn/before-you-sign?from=acme-law");
  assert.equal(checklistHref("us", { kind: "invalid" }), "/learn/before-you-sign?j=us");
});

test("listing read is a select on legal_listings and never writes", async () => {
  const ops: string[] = [];
  const row = claimedRow();
  const found = await readClaimedListing(
    reader({ data: row, error: null }, ops),
    "legal_listings",
    "acme-law",
  );
  assert.deepEqual(found, row);
  assert.deepEqual(ops, [
    "from:legal_listings",
    `select:${LISTING_SELECT}`,
    "eq:slug=acme-law",
    "neq:is_published=false",
    "maybeSingle",
  ]);
  assert.equal(LISTING_SELECT, "slug, business_name, city, country, is_claimed");
  assert.equal(ops.some((op) => /insert|update|upsert|delete/.test(op)), false);

  const missed = await readClaimedListing(
    reader({ data: null, error: null }, []),
    "legal_listings",
    "missing-law",
  );
  assert.equal(missed, null);
  const failed = await readClaimedListing(
    reader({ data: claimedRow(), error: { message: "db unavailable" } }, []),
    "legal_listings",
    "acme-law",
  );
  assert.equal(failed, null);

  const mismatched = await readClaimedListing(
    reader({ data: claimedRow({ slug: "other-law" }), error: null }, []),
    "legal_listings",
    "acme-law",
  );
  assert.equal(mismatched, null);
});

test("checklist copy has US and CA labels, the non-advice line, and the eight official URLs", () => {
  const copy = JSON.stringify({
    PAGE_TITLE,
    PAGE_DESCRIPTION,
    NON_ADVICE_DISCLAIMER,
    LOCAL_PROS_HEADING,
    LOCAL_PROS_NOTE,
    INTRO,
    CHECKLIST,
    OFFICIAL_SOURCES,
    SOURCES_NOTE,
    JURISDICTION_TABS,
    JURISDICTION_LABELS,
  });
  assert.equal(PAGE_TITLE, "Before You Sign: Lawyer Retainer & Scope Checklist");
  assert.equal(LOCAL_PROS_HEADING, "Local Pros You Work With");
  assert.equal(
    NON_ADVICE_DISCLAIMER,
    "Not legal advice. General information only. Confirm terms, scope, and standing directly with a licensed lawyer or your local bar or law society.",
  );
  assert.match(copy, /United States/);
  assert.match(copy, /Canada/);
  assert.match(copy, /\bUS\b/);
  assert.match(copy, /\bCA\b/);
  assert.equal(copy.includes(EM), false);
  assert.equal(/trusted/i.test(copy), false);
  assert.equal(copy.toLowerCase().includes("doineedalawyer"), false);
  assert.equal(copy.toLowerCase().includes("americanbar.org"), false);
  assert.deepEqual(OFFICIAL_SOURCES.map((source) => source.url), EXPECTED_URLS);
  assert.equal(new Set(OFFICIAL_SOURCES.map((source) => source.url)).size, 8);
  for (const section of CHECKLIST) {
    assert.ok(section.us.length > 0, section.id);
    assert.ok(section.ca.length > 0, section.id);
  }
  const headings = CHECKLIST.map((section) => section.heading).join(" ");
  assert.match(headings, /licence and standing/i);
  assert.match(headings, /Scope of representation/);
  assert.match(headings, /Fee structure/);
  assert.match(headings, /Conflict check/);
  assert.match(headings, /file-transfer/);
});

test("checklist route strips em dashes; other routes keep config copy", () => {
  assert.equal(verticalConfig.description.includes(EM), true);
  const stripped = stripEmDashForChecklist(verticalConfig.description, "/learn/before-you-sign");
  assert.equal(stripped.includes(EM), false);
  assert.match(stripped, /General information only, not legal advice/);
  assert.equal(stripEmDashForChecklist(verticalConfig.description, "/about"), verticalConfig.description);
  assert.equal(stripEmDashForChecklist(verticalConfig.description, "/learn/before-you-sign/"), stripped);
});

test("new checklist files and Disclaimer.tsx contain no em dash, Trusted, lawyer typo domain, or ABA link", () => {
  for (const rel of COPY_FILES) {
    const text = read(rel);
    assert.equal(text.includes(EM), false, rel);
    assert.equal(text.toLowerCase().includes("doineedalawyer"), false, rel);
    assert.equal(text.toLowerCase().includes("americanbar.org"), false, rel);
    assert.equal(/trusted/i.test(text), false, rel);
  }
});

test("the route is force-dynamic, printable, select-only, and does not add a /learn index", () => {
  const page = read("app/learn/before-you-sign/page.tsx");
  assert.match(page, /export const dynamic = "force-dynamic"/);
  assert.match(page, /@media print/);
  assert.match(page, /bys-disclaimer/);
  assert.match(page, /bys-print-url/);
  assert.match(page, /<BeforeYouSignPrintButton \/>/);
  assert.match(read("components/before-you-sign/PrintButton.tsx"), /Print \/ Save PDF/);
  assert.match(page, /supabaseAdmin/);
  assert.match(page, /LISTINGS_TABLE/);
  assert.match(page, /readClaimedListing/);
  assert.match(page, /NON_ADVICE_DISCLAIMER/);
  assert.match(page, /LOCAL_PROS_HEADING/);
  assert.equal(page.includes("<form"), false);
  assert.equal(page.includes("<input"), false);
  assert.equal(page.includes("<textarea"), false);
  assert.equal(/\.insert\s*\(/.test(page), false);
  assert.equal(/\.update\s*\(/.test(page), false);
  assert.equal(/\.upsert\s*\(/.test(page), false);
  assert.equal(/\.delete\s*\(/.test(page), false);
  assert.match(read("components/FooterTagline.tsx"), /stripEmDashForChecklist/);
  assert.match(read("components/OrgJsonLd.tsx"), /stripEmDashForChecklist/);
  assert.equal(fs.existsSync(path.join(ROOT, "app/learn/page.tsx")), false);
  assert.equal(fs.existsSync(path.join(ROOT, "app/learn/page.ts")), false);
  assert.equal(fs.existsSync(path.join(ROOT, "app/learn/page.jsx")), false);
});
