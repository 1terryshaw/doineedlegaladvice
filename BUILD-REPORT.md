# Wave 5 | lawyer

GitHub `1terryshaw/doineedlegaladvice` | Local branch `feat/wave5-canary-dec21` | December 21, 2026

Fresh GitHub clone from main at `5c785c5`. No equivalent central bridge existed.

## Files changed

- `app/api/owner-central-redirect/route.ts` matches barber `a25a630` byte for byte and imports this site's `getAuthFromCookies` and `verifyOwnerAccess`.
- `app/owner/[slug]/page.tsx` adds the barber POST form above the existing dashboard.
- `app/pricing/page.tsx` renders the claim-first heading and one table.
- `components/PricingTable.tsx` uses the barber cards, trial terms and sample request wording for a law practice on www.doineedlegaladvice.com.
- `components/pizzazz/ShareButtons.tsx` omits the email share link only on `/pricing`.
- `tests/pricing-gate1.test.ts` ports the three barber tests and adds a rendered pricing page check.
- `lib/plain-copy.ts` applies the existing checklist punctuation rule to the pricing footer and organization JSON-LD.
- `BUILD-REPORT.md` records the results.

## Checks

- `node --import tsx --test tests/*.test.ts tests/*.test.cjs` passed 55/55, including the four pricing tests.
- `npm run type-check -- --incremental false` passed, including generated route types. `npm run prebuild` passed both client import and data source checks.
- Local Next GET `/pricing` returned 200. The full HTML contained one pricing grid and exactly three cards. Chromium confirmed the same result at 1280 and 390 pixels without horizontal overflow. The only displayed amounts were Free ($0), Sales Team ($49) and Sales Team + Agentic Growth Engine ($199), plus the matching country prices in the fine print. No legacy plan, additional price, prohibited phrase, email link or long dash appeared.
- The subheading reads "Start free. Claim your listing, then upgrade from your dashboard when you are ready." All three links read "Claim Your Free Listing" and target `/claim`. Only the two paid cards show "7-day free trial included." Fine print covers CA$49 or CA$199 plus HST in Canada, US$49 or US$199 with no HST in the US, the free claim before dashboard upgrade and the 7-day trial with a card up front.
- A synthetic owner dashboard returned 200 with one POST form and no owner token in the HTML. Checked 12 synthetic POST cases and GET against local fixtures. GET returned 405. Missing, malformed, mismatched or revoked credentials and lookup failures returned 303 to login. A valid cookie returned 303 to `/api/owner-entry` with the exact vertical, slug and URL-encoded token. No billing redirect was followed.

Expired and unclaimed fixtures also returned to login.

## Scope and deviations

The shared header and the legal description in the footer and JSON-LD required pricing-specific handling. Other pages retain their existing behavior. Tests used placeholders and loopback fixtures. No project database access, live Stripe calls, push, merge or deployment.

## Production bridge environment

- `BILLING_SERVICE_URL`
- `BILLING_VERTICAL_SLUG`
- `NEXT_PUBLIC_BASE_URL`
- `NEXT_PUBLIC_SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
