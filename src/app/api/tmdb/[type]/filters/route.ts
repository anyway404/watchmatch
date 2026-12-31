import type { NextRequest } from "next/server";
import { errorResponse, getGenres, getProviderOptions } from "@/lib/tmdb";
import { isMediaType, type FilterOptionsResponse } from "@/types/media";

/** GET /api/tmdb/movie/filters – Genres und Streaming-Dienste (CH) für einen Modus. */
export async function GET(_req: NextRequest, ctx: RouteContext<"/api/tmdb/[type]/filters">) {
  const { type } = await ctx.params;
  if (!isMediaType(type)) return errorResponse("bad_request");

  const [genres, providers] = await Promise.all([getGenres(type), getProviderOptions(type)]);
  if (!genres.ok) return errorResponse(genres.code);
  if (!providers.ok) return errorResponse(providers.code);

  const body: FilterOptionsResponse = { genres: genres.data, providers: providers.data };
  return Response.json(body);
}
