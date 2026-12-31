import type { NextRequest } from "next/server";
import { errorResponse, getAvailability } from "@/lib/tmdb";
import { isMediaType, type AvailabilityResponse } from "@/types/media";

const MAX_KEYS = 60;

/**
 * GET /api/tmdb/availability?keys=movie-27205,tv-1399
 * Aktuelle Abo-Verfügbarkeit (CH) für gespeicherte Matches. Titel, deren Abfrage
 * fehlschlägt, fehlen in der Antwort und behalten clientseitig ihren letzten Stand.
 */
export async function GET(req: NextRequest) {
  const raw = req.nextUrl.searchParams.get("keys") ?? "";
  const keys = [...new Set(raw.split(",").filter(Boolean))];
  const parsed = keys.map((key) => {
    const match = key.match(/^(movie|tv)-(\d{1,9})$/);
    return match && isMediaType(match[1]) ? { key, mediaType: match[1], id: Number(match[2]) } : null;
  });
  if (keys.length === 0 || keys.length > MAX_KEYS || parsed.some((p) => p === null)) {
    return errorResponse("bad_request");
  }

  const results = await Promise.all(
    parsed.map(async (p) => ({ key: p!.key, res: await getAvailability(p!.mediaType, p!.id) })),
  );

  // Konfigurationsfehler betreffen alle Titel gleich → als Fehler melden
  const configError = results.find(
    (r) => !r.res.ok && (r.res.code === "missing_api_key" || r.res.code === "invalid_api_key"),
  );
  if (configError && !configError.res.ok) return errorResponse(configError.res.code);

  const body: AvailabilityResponse = { results: {} };
  for (const { key, res } of results) {
    if (res.ok) body.results[key] = { providers: res.data.providers, watchLink: res.data.link };
  }
  return Response.json(body);
}
