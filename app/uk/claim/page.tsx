import Link from "next/link";
import { getUkCounties } from "@/lib/uk-solicitors";

export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const metadata = {
  title: "Claim your UK listing",
  robots: { index: false, follow: false },
};

export default async function UkClaimPage() {
  const counties = await getUkCounties();
  return (
    <div className="max-w-5xl mx-auto px-4 py-12">
      <h1 className="text-3xl font-bold mb-4">Claim your UK law firm listing</h1>
      <p>Choose your county, open your listing and select Claim Listing. We will email you a verification link.</p>
      <p className="mt-3">
        Already claimed? <Link className="underline" href="/uk/owner" prefetch={false}>Open your dashboard</Link>
      </p>
      {counties.length ? (
        <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {counties.map(({ county, county_slug }) => (
            <li key={county_slug}>
              <Link href={`/uk/${county_slug}`} prefetch={false} className="block rounded-lg border p-3 hover:underline">
                {county}
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-8">County links are unavailable. <Link href="/uk" className="underline">Browse the UK directory</Link></p>
      )}
    </div>
  );
}
