// Per-listing wording overrides for /uk/directory/[slug].
// Overrides apply only to claimed firms whose owner supplied corrected wording.
// Keyed by uk_solicitors id (which is also the firm's slug).

export interface UkListingOverride {
  description: string;
  categoryLabel: string;
}

export const UK_LISTING_OVERRIDES: Record<string, UkListingOverride> = {
  // JV LEGAL LTD — regulated by the Immigration Advice Authority, not the SRA.
  "4a2a4c82-9b85-41ef-a588-d039fceb184f": {
    description:
      "JV LEGAL is a UK immigration law firm in Marylebone, London, regulated by the Immigration Advice Authority.",
    categoryLabel: "Immigration Advisers",
  },
};

export function getUkListingOverride(id: string): UkListingOverride | null {
  return Object.prototype.hasOwnProperty.call(UK_LISTING_OVERRIDES, id)
    ? UK_LISTING_OVERRIDES[id]
    : null;
}
