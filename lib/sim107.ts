// Simulator 10.7 lawyer pilot: placement copy, links and the counting switch.
import verticalConfig from "@/lib/vertical.config";

export type SimMarket = "US" | "CA";
export type SimPlacement = "homepage" | "category" | "footer";

export const SIM107 = {
  anchor: "Free Legal Practice Simulator",
  label: "Your legal practice simulator",
  headline: "Which inquiries can become paid consultations?",
  body: "Start with sample numbers for the United States or Canada, then try your own. Three questions. No sign-up.",
  accent: verticalConfig.primaryColor as string,
};

// Off unless SIM107_MEASURE is "on". Unset in Production, so production collects nothing until it is set there.
// Pages are cached, so a change takes effect on the next deployment.
export const simMeasureOn = () => process.env.SIM107_MEASURE === "on";

/** Pass a market only when the visitor chose one. Without it the simulator asks: US / USD or Canada / CAD. */
export function simHref(placement: SimPlacement, market?: SimMarket, returnPath = "/"): string {
  const q = new URLSearchParams({ vertical: "lawyer", ...(market ? { market } : {}), from: placement, return: returnPath });
  if (simMeasureOn()) q.set("measure", "1");
  return `/sim-107/Business-Simulator.html?${q.toString()}`;
}
