import { NextResponse } from "next/server";
import { clearUkOwnerCookie } from "@/lib/uk-owner";

export function POST() {
  const siteUrl = process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000";
  const response = NextResponse.redirect(new URL("/uk", siteUrl), 303);
  clearUkOwnerCookie(response);
  return response;
}
