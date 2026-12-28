"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

type Placement = "homepage" | "category" | "footer";

function send(action: string, placement: Placement) {
  try {
    navigator.sendBeacon(
      "/api/event",
      new Blob([JSON.stringify({ surface: "sim107", action, placement })], { type: "application/json" }),
    );
  } catch {
    /* counting must never affect the page */
  }
}

/** The placement whose simulator visit led back here, read from the same-site referrer. Nothing is stored. */
function returnedFrom(): Placement | null {
  try {
    const u = new URL(document.referrer);
    const from = u.searchParams.get("from");
    if (u.origin !== location.origin || !u.pathname.startsWith("/sim-107/Business-Simulator")) return null;
    return from === "homepage" || from === "category" || from === "footer" ? from : null;
  } catch {
    return null;
  }
}

/** Mounted only when counting is on. One eligible view per page, and one impression per placement per page. */
export default function SimulatorMeasure() {
  const pathname = usePathname();

  useEffect(() => {
    const placements = Array.from(document.querySelectorAll<HTMLElement>("[data-sim107-placement]"));
    if (!placements.length) return;
    const name = (el: Element) => (el as HTMLElement).dataset.sim107Placement as Placement;
    placements.forEach((el) => send("page_view", name(el)));
    const seen = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          seen.unobserve(e.target);
          send("card_impression", name(e.target));
        }),
      { threshold: 0.5 },
    );
    placements.forEach((el) => seen.observe(el));
    return () => seen.disconnect();
  }, [pathname]);

  useEffect(() => {
    const from = returnedFrom();
    if (!from) return;
    const onClick = (e: MouseEvent) => {
      const href = (e.target as HTMLElement | null)?.closest?.("a[href]")?.getAttribute("href") ?? "";
      if (/^\/claim(\/|\?|$)/.test(href)) send("claim_click", from);
      else if (/^\/pricing(\/|\?|$)/.test(href)) send("upgrade_interest", from);
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  return null;
}
