"use client";

import { usePathname } from "next/navigation";
import verticalConfig from "@/lib/vertical.config";
import { stripEmDashForChecklist } from "@/lib/plain-copy";

// Renders the footer tagline. On /uk paths it reads "solicitor"; everywhere else it
// renders verticalConfig.description verbatim (US/CA byte-identical visible text),
// except /learn/before-you-sign, where an em dash in that description is replaced.
export default function FooterTagline() {
  const pathname = usePathname();
  const isUK = pathname?.startsWith("/uk") ?? false;
  const text = isUK
    ? "AI-driven legal triage. Describe your situation, get matched to the right type of solicitor."
    : verticalConfig.description;
  return <>{stripEmDashForChecklist(text, pathname)}</>;
}
