// Index for the homepage "See Legal Guides" CTA. Same noindex,follow contract as the
// other owner guides (GuideShell): public to visitors, kept out of the sitemap.
import GuideShell, { H2, guideMetadata } from "@/components/guides/GuideShell";
import { ROUTING_GUIDES } from "@/lib/lead-routing-guides";

export const dynamic = "force-static";

export const metadata = guideMetadata(
  "/guides",
  "Legal Guides",
  "Free guides on doineedlegaladvice.com: Google Business Profile, reviews, a monthly check-up, and routing new inquiries. General information only, not legal advice.",
);

const GUIDES = [
  {
    href: "/guides/google-business-profile",
    title: "Your Google Business Profile: connect it, fix it, keep it fresh",
    summary:
      "Connect your Google Business Profile to your listing, make it complete and accurate, add real photos, and keep it current.",
  },
  {
    href: "/guides/reviews",
    title: "Reviews: why they matter, how to get more, and how to reply",
    summary: "Why reviews matter, how to ask for them the right way, what never to do, and how to reply.",
  },
  {
    href: "/guides/monthly-checkup",
    title: "Your 10-minute monthly check-up",
    summary: "Five things to check once a month so customers can find you and choose you.",
  },
  {
    href: "/guides/leads",
    title: "Route your new inquiries anywhere",
    summary:
      "Turn each new inquiry email into a phone alert, a text, a WhatsApp message, a note to your staff, or a spreadsheet row.",
  },
] as const;

export default function GuidesIndex() {
  return (
    <GuideShell
      title="Legal Guides"
      subtitle="Free guides for business owners on doineedlegaladvice.com"
    >
      <p className="mt-6 text-sm text-gray-600" data-guides-disclaimer>
        General information only. This is not legal advice, and reading these guides does not create an
        attorney-client relationship.
      </p>
      <H2>All guides</H2>
      <ul className="space-y-5">
        {GUIDES.map((guide) => (
          <li key={guide.href}>
            <a className="font-medium underline" href={guide.href}>
              {guide.title}
            </a>
            <p className="text-sm text-gray-600 mt-1">{guide.summary}</p>
            {guide.href === "/guides/leads" ? (
              <ul className="mt-2 space-y-1 pl-5 list-disc">
                {ROUTING_GUIDES.map((topic) => (
                  <li key={topic.slug}>
                    <a className="underline" href={`/guides/leads/${topic.slug}`}>
                      {topic.title}
                    </a>
                  </li>
                ))}
              </ul>
            ) : null}
          </li>
        ))}
      </ul>
    </GuideShell>
  );
}
