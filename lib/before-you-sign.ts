// Before You Sign: plain-English retainer checklist (Track 2, advisory).
// Read-only. No form, no stored client data, no referral fee, no steering.

import { replaceEmDash } from "./plain-copy";

export const PAGE_TITLE = "Before You Sign: Lawyer Retainer & Scope Checklist";

export const PAGE_DESCRIPTION =
  "A plain-English checklist to read before you sign a lawyer retainer or engagement letter in the United States or Canada. General information only, not legal advice.";

export const NON_ADVICE_DISCLAIMER =
  "Not legal advice. General information only. Confirm terms, scope, and standing directly with a licensed lawyer or your local bar or law society.";

export const LOCAL_PROS_HEADING = "Local Pros You Work With";

export const NO_FIRM_LINE = "No firm name shown.";

export const LOCAL_PROS_NOTE =
  "A claimed listing can share this page. When a firm name is shown, that line is attribution only. It is not a recommendation. This site does not charge or pay a referral fee, does not offer a perk, and does not steer you to a particular lawyer. Nothing on this page is submitted or stored.";

export const INTRO =
  "Read this before you pay a retainer or sign a retainer agreement or engagement letter. It is a practical list of questions for the United States and Canada. It does not tell you whether to hire a lawyer, and it does not rank or recommend one.";

export const LISTING_SELECT = "slug, business_name, city, country, is_claimed";

export type Jurisdiction = "both" | "us" | "ca";

export type FromSlug =
  | { kind: "absent" }
  | { kind: "invalid" }
  | { kind: "slug"; slug: string };

export interface ClaimedListingRow {
  slug: string;
  business_name: string | null;
  city: string | null;
  country: string | null;
  is_claimed: boolean | null;
}

export interface ListingQuery {
  eq(column: string, value: string): ListingQuery;
  neq(column: string, value: boolean): ListingQuery;
  maybeSingle(): Promise<{ data: ClaimedListingRow | null; error: { message: string } | null }>;
}

export interface ListingReader {
  from(table: string): {
    select(columns: string): ListingQuery;
  };
}

export const JURISDICTION_TABS: { id: Jurisdiction; label: string }[] = [
  { id: "both", label: "US and CA" },
  { id: "us", label: "US" },
  { id: "ca", label: "CA" },
];

export const JURISDICTION_LABELS: Record<Jurisdiction, string> = {
  both: "United States (US) and Canada (CA)",
  us: "United States (US)",
  ca: "Canada (CA)",
};

export interface ChecklistSection {
  id: string;
  heading: string;
  points: string[];
  us: string;
  ca: string;
}

export const CHECKLIST: ChecklistSection[] = [
  {
    id: "licence",
    heading: "Confirm licence and standing before paying a retainer",
    points: [
      "Ask for the lawyer's full name, the jurisdiction they are licensed in, and their licence or bar number.",
      "Look that person up yourself on the official directory for that regulator before you pay any retainer.",
      "Confirm they are currently licensed and in good standing, and read any limits, suspensions, or conditions.",
      "If someone else will sign documents or appear for you, confirm that person's standing too.",
    ],
    us: "Licensing is by state. The regulator is usually a State Bar, or in some states the state's highest court. A license in one state does not by itself authorize practice in another. The usual spelling in the United States is license. Ask the lawyer which state's license rules apply, then confirm standing on that state's official directory.",
    ca: "Licensing is by province or territory. The regulator is the Law Society. In Quebec the regulator is the Barreau du Québec. A licence in one province does not by itself authorize practice in another. The usual spelling in Canada is licence. Ask which Law Society's rules apply, then confirm standing on that society's official directory.",
  },
  {
    id: "scope",
    heading: "Scope of representation and who does the day-to-day work",
    points: [
      "Ask for the scope in writing: the matter they will handle, and what they will not handle.",
      "Ask who does the day-to-day work: the lawyer you met, another lawyer, a paralegal, or other staff, and who is responsible for the file.",
      "Ask what happens if the work grows past that scope, and whether a change has to be in writing before extra fees start.",
      "Ask which decisions stay yours, and which the lawyer will make without checking with you first.",
    ],
    us: "In the United States this writing is often called an engagement letter or a retainer agreement. Ask for the scope, the names of the people who will work on the file, and what a change of scope looks like, before you sign.",
    ca: "In Canada, law societies commonly expect a retainer agreement or engagement letter that states the scope. The name of that document and what it must include differ by Law Society. Ask for the scope and the names of the people who will work on the file before you sign.",
  },
  {
    id: "fees",
    heading: "Fee structure, retainer terms, disbursements, and billing cadence",
    points: [
      "Ask whether the fee is hourly, flat, contingency, or a mix, and what the rate, cap, or percentage is.",
      "Ask what the retainer money covers, whether any of it is refundable, and when it moves from the trust account to the firm's fee.",
      "Ask which disbursements you pay (court filing fees, searches, couriers, experts) and whether they need your approval first.",
      "Ask how often you receive a bill, what the bill will show, and how you can question a charge.",
    ],
    us: "In the United States, money paid before it is earned is commonly held in a trust account. Many states use an IOLTA account for pooled client trust funds. That money is separate from the firm's operating account. The label and the rules differ by state. Ask which rules apply to your money.",
    ca: "In Canada, unearned retainer money is held under the provincial or territorial Law Society's trust-account rules, separate from the firm's own money. Do not assume a United States IOLTA label applies. Ask which trust rules govern your money and when it can be taken as a fee.",
  },
  {
    id: "conflict",
    heading: "Conflict check and confidentiality",
    points: [
      "Ask the firm to run a conflict check before you share more than they need to do that check.",
      "Give the names of the other people and organizations involved so the check means something.",
      "Ask what stays confidential, who inside the firm can see your file, and whether anyone outside the firm will receive it.",
      "Ask what happens to information you already shared if you decide not to hire them.",
    ],
    us: "In the United States, ask which state's conflict and confidentiality rules apply to your matter. Confirm anything you are unsure about with the lawyer, and with that state's licensing authority if you want the rule from the regulator itself.",
    ca: "In Canada, ask which Law Society's conflict and confidentiality rules apply (the Barreau du Québec in Quebec). Confirm anything you are unsure about with the lawyer, and with that Law Society if you want the rule from the regulator itself.",
  },
  {
    id: "communication",
    heading: "Communication expectations, timelines, and file-transfer or termination terms",
    points: [
      "Ask who your day-to-day contact is, how you will reach them, and the usual time to hear back.",
      "Ask for a plain timeline, and for the documents or facts they need from you.",
      "Ask how either of you can end the relationship, what fees would still be payable, and how your file is copied or transferred to you or to another lawyer.",
      "Read the written terms before you sign or pay. If a term is unclear, ask for it in plain language first.",
    ],
    us: "In the United States, how fast a file must be transferred, and what the firm may keep when you leave, depend on that state's rules and on the engagement letter. Ask for those terms in the writing before you sign.",
    ca: "In Canada, how fast a file must be transferred, and what the firm may keep when you leave, depend on the Law Society's rules and on the retainer agreement. Ask for those terms in the writing before you sign.",
  },
];

export interface OfficialSource {
  jurisdiction: "us" | "ca";
  name: string;
  note: string;
  url: string;
}

// Verified live HTTP 200 official pages only. No ABA, no court portals behind a block.
export const OFFICIAL_SOURCES: OfficialSource[] = [
  {
    jurisdiction: "ca",
    name: "Federation of Law Societies of Canada",
    note: "Start here for the law society of any province or territory.",
    url: "https://flsc.ca/about-us/",
  },
  {
    jurisdiction: "ca",
    name: "Law Society of Ontario",
    note: "Lawyer and paralegal directory.",
    url: "https://lso.ca/find-a-legal-professional-and-public-resources/how-to-find-a-lawyer-or-paralegal/lawyer-and-paralegal-directory",
  },
  {
    jurisdiction: "ca",
    name: "Law Society of British Columbia",
    note: "Lawyer directory.",
    url: "https://www.lawsociety.bc.ca/lsbc/apps/lkup/directory/mbr-search.cfm",
  },
  {
    jurisdiction: "ca",
    name: "Law Society of Alberta",
    note: "Find a lawyer directory.",
    url: "https://www.lawsociety.ab.ca/public/findalawyer/",
  },
  {
    jurisdiction: "ca",
    name: "Barreau du Québec",
    note: "Find a lawyer directory for Quebec.",
    url: "https://www.barreau.qc.ca/en/find-a-lawyer/",
  },
  {
    jurisdiction: "us",
    name: "State Bar of California",
    note: "Licensee search.",
    url: "https://apps.calbar.ca.gov/attorney/LicenseeSearch/QuickSearch",
  },
  {
    jurisdiction: "us",
    name: "State Bar of Texas",
    note: "Find a Lawyer directory.",
    url: "https://www.texasbar.com/AM/Template.cfm?Section=Find_A_Lawyer&Template=/CustomSource/MemberDirectory/Search_Form_Client_Main.cfm&Find=0",
  },
  {
    jurisdiction: "us",
    name: "The Florida Bar",
    note: "Find a member directory.",
    url: "https://www.floridabar.org/directories/find-mbr/",
  },
];

export const SOURCES_NOTE =
  "These are official public pages run by the regulator. This site does not check a lawyer's standing for you, and this list is not a complete set of every state or province. If yours is not linked, use that regulator's own site. On a printed copy, each link is followed by its full URL.";

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function parseJurisdiction(raw: string | string[] | undefined): Jurisdiction {
  const value = (Array.isArray(raw) ? raw[0] : raw)?.trim().toLowerCase();
  if (value === "us" || value === "ca") return value;
  return "both";
}

export function parseFromSlug(raw: string | string[] | undefined): FromSlug {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (typeof value !== "string") return { kind: "absent" };
  const trimmed = value.trim();
  if (!trimmed) return { kind: "absent" };
  if (trimmed.length > 120 || !SLUG_RE.test(trimmed.toLowerCase())) return { kind: "invalid" };
  return { kind: "slug", slug: trimmed.toLowerCase() };
}

export function checklistHref(jurisdiction: Jurisdiction, from: FromSlug): string {
  const params = new URLSearchParams();
  if (jurisdiction === "us" || jurisdiction === "ca") params.set("j", jurisdiction);
  if (from.kind === "slug") params.set("from", from.slug);
  const query = params.toString();
  return query ? `/learn/before-you-sign?${query}` : "/learn/before-you-sign";
}

export function showsUnitedStates(jurisdiction: Jurisdiction): boolean {
  return jurisdiction === "both" || jurisdiction === "us";
}

export function showsCanada(jurisdiction: Jurisdiction): boolean {
  return jurisdiction === "both" || jurisdiction === "ca";
}

function cleanLabel(value: string): string {
  return replaceEmDash(value).replace(/\s+/g, " ").trim();
}

// Firm name is shown only for a claimed, published row that matches the requested slug.
// Missing, unknown, invalid, and unclaimed slugs never reveal a business name.
export function cobrandDecision(from: FromSlug, listing: ClaimedListingRow | null): string | null {
  if (from.kind === "absent") return null;
  if (from.kind !== "slug" || !listing || listing.is_claimed !== true || listing.slug !== from.slug) {
    return NO_FIRM_LINE;
  }
  const name = cleanLabel(listing.business_name ?? "");
  if (!name) return NO_FIRM_LINE;
  const city = cleanLabel(listing.city ?? "");
  return city ? `Shared by ${name} (${city})` : `Shared by ${name}`;
}

export async function readClaimedListing(
  reader: ListingReader,
  table: string,
  slug: string,
): Promise<ClaimedListingRow | null> {
  const { data, error } = await reader
    .from(table)
    .select(LISTING_SELECT)
    .eq("slug", slug)
    .neq("is_published", false)
    .maybeSingle();
  if (error || !data || data.slug !== slug) {
    if (error) console.error("[before-you-sign] listing read failed:", error.message);
    return null;
  }
  return {
    slug: data.slug,
    business_name: typeof data.business_name === "string" ? data.business_name : null,
    city: typeof data.city === "string" ? data.city : null,
    country: typeof data.country === "string" ? data.country : null,
    is_claimed: data.is_claimed === true ? true : data.is_claimed === false ? false : null,
  };
}
