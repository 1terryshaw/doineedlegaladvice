"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function MarketFooterLink({ href, children }: {
  href: "/claim" | "/pricing" | "/owner/login";
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const uk = pathname === "/uk" || pathname.startsWith("/uk/");
  const ukHref = href === "/owner/login" ? "/uk/owner" : `/uk${href}`;
  return (
    <Link prefetch={false} href={uk ? ukHref : href} className="hover:text-white">
      {children}
    </Link>
  );
}
