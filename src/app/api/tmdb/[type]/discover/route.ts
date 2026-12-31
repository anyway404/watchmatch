import type { NextRequest } from "next/server";
import { discoverTitles, errorResponse } from "@/lib/tmdb";
import { isMediaType } from "@/types/media";

const MAX_IDS = 20;

/** "28,12,abc" → [12, 28] (nur positive Ganzzahlen, sortiert für stabile Cache-Keys). */
function parseIds(value: string | null): number[] | null {
  if (!value) return [];
  const parts = value.split(",").filter(Boolean);
  if (parts.length > MAX_IDS || !parts.every((p) => /^\d{1,7}$/.test(p))) return null;
  return [...new Set(parts.map(Number))].sort((a, b) => a - b);
}

/**
 * GET /api/tmdb/movie/discover?genres=28,12&providers=8,337&page=1
 * Mehrere Genres bzw. Anbieter werden jeweils per ODER kombiniert.
 */
export async function GET(req: NextRequest, ctx: RouteContext<"/api/tmdb/[type]/discover">) {
  const { type } = await ctx.params;
  if (!isMediaType(type)) return errorResponse("bad_request");

  const params = req.nextUrl.searchParams;
  const genreIds = parseIds(params.get("genres"));
  const providerIds = parseIds(params.get("providers"));
  const page = Number(params.get("page") ?? "1");
  if (!genreIds || !providerIds || !Number.isInteger(page) || page < 1) {
    return errorResponse("bad_request");
  }

  const result = await discoverTitles(type, { genreIds, providerIds }, page);
  return result.ok ? Response.json(result.data) : errorResponse(result.code);
}
