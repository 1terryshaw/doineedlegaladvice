// Anything under /sim-107/ that is not a file in public/sim-107 is a 404. Without this, /sim-107/<name> matches
// app/[region]/[city] and queries the database. Static files are served before this route is considered.
export const dynamic = "force-dynamic";

export function GET() {
  return new Response("Not found\n", {
    status: 404,
    headers: { "Content-Type": "text/plain; charset=utf-8", "X-Robots-Tag": "noindex", "Cache-Control": "no-store" },
  });
}
