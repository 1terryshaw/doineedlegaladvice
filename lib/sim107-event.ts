// Simulator pilot counts, carried by the existing /api/event collector. Three short fields come in and nothing else is
// accepted. No visitor or session identifier, address, referrer, input or result is stored: every row shares one
// constant session id, so rows can be counted but never joined into a visit.
import { classifyClient, logEvent, type EventType } from "@/lib/analytics";
import { simMeasureOn } from "@/lib/sim107";

const ACTIONS: Record<string, EventType> = {
  page_view: "started",
  card_impression: "started",
  simulator_start: "started",
  challenge_complete: "completed",
  diagnostic_start: "started",
  diagnostic_complete: "completed",
  directory_return: "started",
  claim_click: "claim_cta_click",
  upgrade_interest: "started",
};
const FIELDS = ["surface", "action", "placement", "market"];

export type SimEventResult = "invalid" | "off" | "skipped" | "accepted";

export async function handleSimEvent(body: Record<string, unknown>, req: { headers: Headers }): Promise<SimEventResult> {
  const { action, placement, market } = body;
  if (
    Object.keys(body).some((k) => !FIELDS.includes(k)) ||
    typeof action !== "string" ||
    !Object.hasOwn(ACTIONS, action) ||
    (placement !== "homepage" && placement !== "category" && placement !== "footer") ||
    (market !== undefined && market !== "US" && market !== "CA")
  ) {
    return "invalid";
  }
  if (!simMeasureOn()) return "off";
  // Most page loads on this site are declared crawlers. They are not counted.
  if (classifyClient(req.headers.get("user-agent")) !== "human_browser") return "skipped";
  await logEvent(
    {
      session_id: "sim107-aggregate",
      surface: "claim",
      event_type: ACTIONS[action],
      payload: { feature: "sim107", action, placement, ...(market ? { market } : {}) },
    },
    req,
    { minimizeRequestMetadata: true },
  );
  return "accepted";
}
