import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { verifyUkOwner } from "@/lib/uk-owner";
import { isCentralFallback, ownerSurfaceMode } from "@/lib/owner-surface";

export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
export const metadata = {
  title: "UK owner dashboard",
  robots: { index: false, follow: false },
};

export default async function UkOwnerPage({ params, searchParams }: {
  params: { slug?: string[] };
  searchParams?: Record<string, string | string[] | undefined>;
}) {
  const owner = await verifyUkOwner();
  const [slug, extra] = params.slug ?? [];
  if (extra || (owner && slug && slug !== owner.slug)) notFound();

  if (!owner) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16">
        <h1 className="text-2xl font-bold">UK owner dashboard</h1>
        <p className="mt-4">Open the verification link in your UK claim email to access your dashboard.</p>
        <Link href="/uk/claim" prefetch={false} className="inline-block mt-4 underline">
          Find and claim your law firm
        </Link>
      </div>
    );
  }

  // One Owner Dashboard: with owner_surface_mode central_only on the UK row, a
  // signed-in owner goes straight to central. A signed-out visitor keeps the
  // sign-in note above, and a central_fallback landing renders below, so the
  // two hosts can never bounce an owner.
  if (!isCentralFallback(searchParams) && (await ownerSurfaceMode("solicitor_uk")) === "central_only") {
    redirect("/api/owner-central-redirect-uk");
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-12">
      <h1 className="text-2xl font-bold">{owner.name}</h1>
      <div className="my-6 rounded-lg border border-blue-200 bg-blue-50 p-4">
        <h2 className="font-semibold text-blue-900">UK owner dashboard</h2>
        <p className="text-sm text-gray-600 mt-1">
          Manage your listing, plan and tools in the new central dashboard.
        </p>
        <form action="/api/owner-central-redirect-uk" method="POST" className="mt-3">
          <button type="submit" className="inline-block rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white">
            Open the new dashboard
          </button>
        </form>
      </div>
      <div className="flex flex-wrap gap-5 text-sm underline">
        <Link href={`/uk/directory/${encodeURIComponent(owner.publicId)}`} prefetch={false}>View listing</Link>
        <Link href="/uk/pricing" prefetch={false}>Compare plans</Link>
        <form action="/api/uk/owner/logout" method="POST">
          <button type="submit">Sign out</button>
        </form>
      </div>
    </div>
  );
}
