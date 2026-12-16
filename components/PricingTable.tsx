// pricing-version: 2026-05-17-reviews-plus-canonical
"use client";

import { pricingLabel } from "@/lib/pricing-label";
import { useState } from "react";
import Link from "next/link";
import verticalConfig from "@/lib/vertical.config";
import { TIERS, TIER_ORDER } from "@/lib/pricing-canonical";
import { useOwnerAuth } from "@/lib/useOwnerAuth";

export default function PricingTable() {
  const [annual, setAnnual] = useState(false);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const { authenticated, slug, tier: currentTier, country } = useOwnerAuth({ context: true });

  const primary = verticalConfig.primaryColor || "#374151";

  // Public pricing page — visitors aren't authenticated owners, so every
  // paid CTA routes to the upgrade flow (claim first if not logged in).
  const cycleParam = annual ? "annual" : "monthly";   // annual-toggle-fix-v1: the CTAs carry the billing period
  const upgradeHref = authenticated && slug ? `/directory/${slug}?upgrade=true&cycle=${cycleParam}` : `/claim?cycle=${cycleParam}`;
  // leads-plus-claim-continuity-v1 (TDL #1360): the Leads Plus buttons carry the owner's choice through claim / login to its checkout.
  const leadsPlusHref = (mode: string) => `${authenticated && slug ? `/owner/${slug}` : "/claim"}?plan=leads-plus&cycle=monthly&mode=${mode}`;

  return (
    <div>
      {/* Monthly / Annual toggle */}
      <div className="flex justify-center mb-10">
        <div className="inline-flex items-center gap-3 bg-gray-100 rounded-full p-1">
          <button
            className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
              !annual ? "bg-white shadow text-gray-900" : "text-gray-500"
            }`}
            onClick={() => setAnnual(false)}
          >
            Monthly
          </button>
          <button
            className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
              annual ? "bg-white shadow text-gray-900" : "text-gray-500"
            }`}
            onClick={() => setAnnual(true)}
          >
            Annual <span className="text-green-600 text-xs font-semibold">save 2 months</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6 max-w-7xl mx-auto items-start">
        {TIER_ORDER.map((id) => {
          const tier = TIERS[id];
          const anchored = tier.anchored;
          const isFree = tier.priceMonthlyUSD === 0;
          // annual-toggle-fix-v1: every priced tier follows the toggle (Website $99/mo <-> $990/yr).
          const yearly = annual && tier.priceAnnualUSD > 0 && !tier.monthlyOnly; // monthly-only tiers ignore the toggle
          const price = yearly ? tier.priceAnnualUSD : tier.priceMonthlyUSD;
          const unit = yearly ? "year" : "month";
          const isCurrent = authenticated && currentTier === tier.id;
          const isExpanded = !!expanded[tier.id];
          const claimHref = tier.cta.mode === "free" ? "/claim" : upgradeHref;

          return (
            <div
              key={tier.id}
              className="rounded-xl p-8 flex flex-col bg-white relative"
              style={{
                border: anchored
                  ? `1.5px solid ${primary}`
                  : `0.5px solid #e5e7eb`,
                boxShadow: anchored ? "0 10px 25px -5px rgba(0,0,0,0.1)" : undefined,
              }}
            >
              <h3 className="text-xl font-bold">{tier.name}</h3>

              {/* Anchored tier: "Most pros start here" tag above price.
                  No "Most Popular" / "Recommended" badge anywhere. */}
              {anchored ? (
                <span
                  className="self-start text-xs font-semibold px-3 py-1 rounded-full text-white mt-2 mb-1"
                  style={{ backgroundColor: primary }}
                >
                  {tier.subtitle}
                </span>
              ) : tier.subtitle ? (
                <p className="text-sm text-gray-500 mt-2">{tier.subtitle}</p>
              ) : (
                <div className="mt-2 h-5" />
              )}

              <div className="mt-3">
                {isFree ? (
                  <span className="text-4xl font-bold">Free</span>
                ) : (
                  <>
                    <span className="text-4xl font-bold">{pricingLabel(`$${price}`, country)}</span>
                    <span className="text-gray-500">/{unit}</span>
                    {yearly && tier.annualPurchasable === false && (
                      <p className="text-xs text-gray-500 mt-1">Annual billing coming soon — monthly available now.</p>
                    )}
                  </>
                )}
              </div>

              <ul className="mt-6 space-y-3 flex-1">
                {tier.visibleFeatures.map((feature) => (
                  <li key={feature} className="flex items-start gap-2 text-sm">
                    <span className="text-green-500 mt-0.5">&#10003;</span>
                    <span>{feature}</span>
                  </li>
                ))}
                {isExpanded &&
                  tier.expandedFeatures.map((feature) => (
                    <li key={feature} className="flex items-start gap-2 text-sm">
                      <span className="text-green-500 mt-0.5">&#10003;</span>
                      <span>{feature}</span>
                    </li>
                  ))}
              </ul>

              {tier.expandedFeatures.length > 0 && (
                <button
                  className="mt-3 text-sm font-semibold text-left"
                  style={{ color: primary }}
                  onClick={() => setExpanded((e) => ({ ...e, [tier.id]: !e[tier.id] }))}
                >
                  {isExpanded ? "Hide features" : "See all features"}
                </button>
              )}

              {/* CTA block */}
              {isCurrent ? (
                <div
                  className="mt-8 w-full py-3 rounded-lg text-center font-medium border-2 bg-gray-50 text-gray-500 cursor-default"
                  style={{ borderColor: "#d1d5db" }}
                >
                  ✓ Your Current Plan
                </div>
              ) : isFree ? (
                <Link prefetch={false}
                  href={claimHref} rel="nofollow"
                  className="mt-8 w-full py-3 rounded-lg text-center font-medium border-2 hover:bg-gray-50 transition-colors"
                  style={{ borderColor: primary, color: primary }}
                >
                  {tier.cta.label}
                </Link>
              ) : (
                <div className="mt-8 flex flex-col gap-2">
                  <Link prefetch={false}
                    href={tier.id === "reviews_plus" ? leadsPlusHref(tier.cta.mode) : upgradeHref} rel="nofollow"
                    className="w-full py-3 rounded-lg text-white font-medium hover:opacity-90 transition-opacity text-center"
                    style={{ backgroundColor: anchored ? primary : "#374151" }}
                  >
                    {tier.cta.mode === "direct"
                      ? pricingLabel(`${tier.cta.label} — $${price}/${yearly ? "yr" : "mo"}`, country)
                      : tier.cta.label}
                  </Link>
                  {tier.secondaryCta && (
                    <Link prefetch={false}
                      href={tier.id === "reviews_plus" ? leadsPlusHref(tier.secondaryCta.mode) : upgradeHref} rel="nofollow"
                      className="w-full text-center text-xs font-medium text-gray-500 underline hover:text-gray-700"
                    >
                      {pricingLabel(yearly ? tier.secondaryCta.label.replace(/\$[0-9]+\/mo$/, () => `$${price}/yr`) : tier.secondaryCta.label, country)}
                    </Link>
                  )}
                </div>
              )}

              {tier.footnote && (
                <p className="mt-2 text-xs text-center text-gray-500">{tier.footnote}</p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
