"use client";

import verticalConfig from "@/lib/vertical.config";

export default function BeforeYouSignPrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="bys-no-print inline-flex shrink-0 items-center rounded-lg px-4 py-2 text-sm font-semibold text-white hover:opacity-90"
      style={{ backgroundColor: verticalConfig.primaryColor }}
    >
      Print / Save PDF
    </button>
  );
}
