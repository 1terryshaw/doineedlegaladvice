# Wave 11b | solicitor_uk

`doineedlegaladvice` | `feat/wave11b-canary-dec21` | main base `4210ccf` | December 21, 2026

UK pricing, county lookup, owner dashboard and sign-out now use UK paths. A successful UK verification opens a separate HTTP-only session. The dashboard and POST bridge check the published, claimed `uk_solicitors` row by UUID and token, including expiry and revocation. The bridge sends the stored slug and fixed `solicitor_uk` vertical to billing. The US pricing page, dashboard and bridge files are unchanged.

## Files changed

- `BUILD-REPORT.md`
- `app/api/owner-central-redirect-uk/route.ts`
- `app/api/uk/claim/verify/route.ts`
- `app/api/uk/owner/logout/route.ts`
- `app/uk/claim/page.tsx`
- `app/uk/owner/[[...slug]]/page.tsx`
- `app/uk/pricing/PricingTable.tsx`
- `app/uk/pricing/page.tsx`
- `components/Footer.tsx`
- `components/LegalDisclaimer.tsx`
- `components/MarketFooterLink.tsx`
- `components/OrgJsonLd.tsx`
- `components/pizzazz/ShareButtons.tsx`
- `lib/header-navigation.ts`
- `lib/uk-owner.ts`
- `tests/uk-market.test.mjs`

## Verification

| Check | Result |
| --- | --- |
| `node --import tsx --test tests/*.test.ts tests/*.test.cjs` | 55/55 passed |
| `node --test tests/uk-market.test.mjs` | 3/3 passed |
| `npm run type-check -- --incremental false` | Passed |
| `npm run prebuild` | Passed |

The local Next.js server returned 200 for `/uk/pricing`. Its full layout showed exactly Free (£0), Sales Team (£49) and Sales Team + Agentic Growth Engine (£199) per month. The specified subheading appeared. All three cards linked to `/uk/claim` with "Claim Your Free Listing". Only the two paid cards showed "7-day free trial included." The fine print covers VAT, claiming before a dashboard upgrade and a card up front. No legacy tiers, other prices, US tax terms, mailto links or long dashes appeared.

Compared local US `/pricing` renders before and after with the US country header. Removed script, style and link elements and normalised the random loopback origin, including encoded share URLs. Both SHA-256 hashes were `20556f2391ee8f022801a1c241d967acfd901cc933909bdc9e1ab5c613c9965d`.

Loopback fixtures covered all three successful verification statuses, invalid links, sign-out, the token-free dashboard HTML and the encoded 303 to `/api/owner-entry`. Twelve refusal cases stayed on site, including a US cookie, mismatched, expired and revoked credentials, missing slug and lookup errors.

## Production UK bridge variables

- `BILLING_SERVICE_URL`
- `NEXT_PUBLIC_BASE_URL`
- `NEXT_PUBLIC_SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`

## Deviations and limits

The UK claim index leads to the existing listing-specific form through the county directory. Returning owners can reopen the verification link. Verification stopped at the billing redirect. Public listing links and claim verification use the existing UUID. Billing uses the separate row slug. The UK disclaimer and organisation description used long dashes, so their punctuation was corrected.

No project database access, live billing request, email send, push, merge or deployment. The previous build report remains at `4210ccf`.
