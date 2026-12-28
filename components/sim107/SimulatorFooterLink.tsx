"use client";

import { usePathname } from "next/navigation";

/** Footer link for business owners. Hidden on the UK pages: the pilot covers the United States and Canada only. */
export default function SimulatorFooterLink({ href, label }: { href: string; label: string }) {
  const pathname = usePathname() ?? "";
  if (pathname === "/uk" || pathname.startsWith("/uk/")) return null;
  return (
    <div data-sim107-placement="footer">
      <h4 className="text-white font-semibold mt-6 mb-4">Business Resources</h4>
      <ul className="space-y-2 text-sm">
        <li><a href={href} className="hover:text-white">{label}</a></li>
      </ul>
    </div>
  );
}
