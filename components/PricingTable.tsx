import Link from "next/link";

const REQUEST_EMAIL = "terry@marketingteaminabox.com";

const CARDS = [
  {
    id: "free",
    name: "Free",
    price: "$0",
    badge: null,
    paid: false,
    summary:
      "Claim your listing and get found by local buyers. Customers contact you directly, with zero monthly commitment.",
    features: [
      "Claimed directory listing",
      "Get found by local buyers",
      "Contact info and services displayed",
      "Up to 3 photos",
      "Star rating + review count",
      "Customers reach you directly",
      "No monthly commitment",
    ],
    cta: "Claim Your Free Listing",
    href: "/claim",
  },
  {
    id: "sales-team",
    name: "Sales Team",
    price: "$49",
    badge: null,
    paid: true,
    summary:
      "A custom website or funnel plus a researched opportunity every day. Outreach automation is available only upon your approval.",
    features: [
      "Everything in Free",
      "Custom website or landing page funnel built for your business",
      "1 researched opportunity every day",
      "Up to 5 active follow-ups at a time",
      "Outreach automation available upon your approval",
      "You review, edit, and approve every send",
    ],
    cta: "Claim Your Free Listing",
    href: "/claim",
  },
  {
    id: "agentic-growth-engine",
    name: "Sales Team + Agentic Growth Engine",
    price: "$199",
    badge: "Full Agentic Scale",
    paid: true,
    summary:
      "Specialized AI agents handle three researched opportunities a day and execute outreach on your behalf, with automation available only upon your approval.",
    features: [
      "Everything in Sales Team",
      "Agentic workforce of specialized AI agents",
      "3 researched opportunities every day",
      "Executes outreach on your behalf, with automation available upon your approval",
      "Up to 100 active follow-ups at a time",
      "Full pipeline visibility and ROI reporting",
    ],
    cta: "Claim Your Free Listing",
    href: "/claim",
  },
] as const;

const CSS = `
.gate1-pricing{max-width:1180px;margin:0 auto}
.gate1-cards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:20px;align-items:stretch}
.gate1-card{position:relative;background:#fff;border:1px solid #d9ded9;border-radius:16px;padding:30px 26px 26px;display:flex;flex-direction:column;box-shadow:0 8px 28px rgba(23,33,27,.07);transition:transform 180ms ease-out,box-shadow 180ms ease-out,border-color 180ms ease-out}
.gate1-card:hover,.gate1-card:focus-within{transform:translateY(-3px);border-color:#b9c7bd;box-shadow:0 14px 36px rgba(23,33,27,.11)}
.gate1-featured{border:2px solid #14532d;box-shadow:0 16px 38px rgba(20,83,45,.15)}
.gate1-featured:hover,.gate1-featured:focus-within{border-color:#0f3d21}
.gate1-badge{position:absolute;top:-14px;left:50%;transform:translateX(-50%);white-space:nowrap;background:#14532d;color:#fff;border-radius:999px;padding:6px 14px;font-size:12px;font-weight:800;letter-spacing:.02em;margin:0}
.gate1-card h2{margin:0 0 18px;font-size:22px;line-height:1.25;min-height:55px}
.gate1-price{font-size:50px;font-weight:800;line-height:1;margin:0}
.gate1-price span{font-size:16px;font-weight:600;color:#52605a;margin-left:4px}
.gate1-status{font-size:14px;font-weight:700;color:#374151;margin:10px 0 0}
.gate1-summary{color:#52605a;line-height:1.55;margin:14px 0 0;min-height:75px}
.gate1-card ul{list-style:none;padding:22px 0 8px;margin:22px 0 18px;border-top:1px solid #e5e9e5;line-height:1.45;flex:1}
.gate1-card li{display:flex;gap:10px;align-items:flex-start;margin:11px 0;color:#2f3a33}
.gate1-check{color:#16803c;font-weight:800;line-height:1.35}
.gate1-button{display:flex;align-items:center;justify-content:center;min-height:50px;border-radius:10px;font:inherit;font-weight:800;padding:12px 14px;text-align:center;transition:transform 180ms ease-out,box-shadow 180ms ease-out,background-color 180ms ease-out,border-color 180ms ease-out}
.gate1-button:hover{transform:translateY(-1px);box-shadow:0 8px 20px rgba(23,33,27,.12)}
.gate1-button:focus-visible{outline:3px solid #16803c;outline-offset:3px}
.gate1-outline{background:#fff;color:#111827;border:2px solid #111827}
.gate1-charcoal{background:#1f2937;color:#fff;border:2px solid #1f2937}
.gate1-forest{background:#14532d;color:#fff;border:2px solid #14532d}
.gate1-banner{margin-top:28px;background:#14532d;color:#fff;border-radius:16px;padding:32px;display:flex;gap:28px;align-items:center;justify-content:space-between;box-shadow:0 14px 34px rgba(20,83,45,.16)}
.gate1-banner h2{font-size:28px;line-height:1.2;margin:0 0 8px}
.gate1-banner p{margin:0;color:#dcfce7;max-width:760px;line-height:1.55}
.gate1-banner summary{cursor:pointer;white-space:nowrap;background:#fff;color:#14532d;border:2px solid #fff;padding:12px 20px;border-radius:10px;font-weight:800}
.gate1-banner details p{margin-top:12px;overflow-wrap:anywhere}
.gate1-fine{max-width:1000px;margin:18px auto 0;text-align:center;color:#66736b;font-size:12.5px;line-height:1.6}
@media(max-width:900px){.gate1-cards{grid-template-columns:1fr}.gate1-card{max-width:680px;width:100%;margin:0 auto;box-sizing:border-box}.gate1-card h2{min-height:0}.gate1-banner{align-items:flex-start;flex-direction:column;padding:26px}}
@media(prefers-reduced-motion:reduce){.gate1-card,.gate1-button{transition:none}.gate1-card:hover,.gate1-card:focus-within,.gate1-button:hover{transform:none}}
`;

export default function PricingTable() {
  return (
    <div className="gate1-pricing">
      <style>{CSS}</style>
      <section className="gate1-cards" aria-label="Pricing tiers">
        {CARDS.map((card) => (
          <article
            className={`gate1-card${card.badge ? " gate1-featured" : ""}`}
            data-pricing-card={card.id}
            key={card.id}
          >
            {card.badge ? <p className="gate1-badge">{card.badge}</p> : null}
            <h2>{card.name}</h2>
            <p className="gate1-price">
              {card.price}
              <span>/month</span>
            </p>
            {card.paid ? <p className="gate1-status">7-day free trial included.</p> : null}
            <p className="gate1-summary">{card.summary}</p>
            <ul>
              {card.features.map((feature) => (
                <li key={feature}>
                  <span className="gate1-check" aria-hidden="true">
                    &#10003;
                  </span>
                  <span>{feature}</span>
                </li>
              ))}
            </ul>
            <Link
              prefetch={false}
              className={`gate1-button ${!card.paid ? "gate1-outline" : card.badge ? "gate1-forest" : "gate1-charcoal"}`}
              href={card.href}
              rel="nofollow"
            >
              {card.cta}
            </Link>
          </article>
        ))}
      </section>

      <section className="gate1-banner" aria-label="Free research sample">
        <div>
          <h2>Want to see our research before you commit?</h2>
          <p>
            Request a free sample list of 5 local opportunities in your area, researched for
            your law practice.
          </p>
        </div>
        <details>
          <summary>Request Sample List</summary>
          <p>
            Email {REQUEST_EMAIL} with the subject &quot;Request sample list - www.doineedlegaladvice.com&quot;
            and include your law practice name and city.
          </p>
        </details>
      </section>

      <p className="gate1-fine">
        Prices follow your country: CA$49 or CA$199 a month plus HST in Canada,
        US$49 or US$199 a month with no HST in the United States. Claim your free listing first,
        then upgrade from your owner dashboard. Paid plans start with a 7-day free trial,
        card required up front. Outreach begins only after you approve it.
        Existing buyers keep their current plans and access.
      </p>
    </div>
  );
}
