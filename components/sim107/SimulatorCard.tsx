// Simulator 10.7 lawyer pilot: challenge card for business owners (homepage and filtered directory pages).
// The links are plain anchors because the simulator is a static file, not an app route.
import { SIM107, simHref, type SimMarket, type SimPlacement } from "@/lib/sim107";

const MARKETS: [SimMarket, string][] = [["US", "US / USD"], ["CA", "Canada / CAD"]];

export default function SimulatorCard({
  placement = "homepage",
  returnPath = "/",
}: {
  placement?: SimPlacement;
  returnPath?: string;
}) {
  return (
    <section
      aria-label="For business owners"
      data-sim107-placement={placement}
      className="mx-auto max-w-4xl rounded-xl border-2 bg-white p-6 text-left"
      style={{ borderColor: SIM107.accent }}
    >
      <p className="text-sm font-semibold text-gray-600">{SIM107.label}</p>
      <h2 className="mt-1 text-xl font-bold text-gray-900 md:text-2xl">{SIM107.headline}</h2>
      <p className="mt-2 text-sm text-gray-700 md:text-base">{SIM107.body}</p>
      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        {MARKETS.map(([market, name]) => (
          <a
            key={market}
            href={simHref(placement, market, returnPath)}
            className="inline-flex min-h-11 items-center justify-center rounded-lg px-5 py-3 text-center text-sm font-semibold text-white hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
            style={{ backgroundColor: SIM107.accent }}
          >
            {SIM107.anchor} ({name})
          </a>
        ))}
      </div>
    </section>
  );
}
