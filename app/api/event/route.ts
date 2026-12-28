// Simulator pilot counts only. This site has no general event collector, and this route does not add one:
// anything that is not a valid simulator count is rejected.
import { NextRequest, NextResponse } from "next/server";
import { handleSimEvent } from "@/lib/sim107-event";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const result = body?.surface === "sim107" ? await handleSimEvent(body, req) : "invalid";
  if (result === "invalid") return NextResponse.json({ ok: false, error: "invalid event" }, { status: 400 });
  return NextResponse.json({ ok: true, recorded: result === "accepted" });
}
