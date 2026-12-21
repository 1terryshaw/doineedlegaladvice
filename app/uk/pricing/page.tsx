import PricingTable from "./PricingTable";
import { ukPageMetadata } from "@/lib/uk-seo";

export const metadata = ukPageMetadata({
  title: "UK Pricing Plans",
  description: "Claim your UK law firm listing for free and compare monthly plans in GBP.",
  path: "/uk/pricing",
});

export default function UkPricingPage() {
  return (
    <div className="max-w-7xl mx-auto px-4 py-16">
      <div className="text-center mb-12">
        <h1 className="text-3xl font-bold mb-4">UK Pricing Plans</h1>
        <p className="text-gray-600 max-w-2xl mx-auto">
          Start free. Claim your listing, then upgrade from your dashboard when you are ready.
        </p>
      </div>
      <PricingTable />
    </div>
  );
}
