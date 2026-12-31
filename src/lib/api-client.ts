import type {
  AvailabilityResponse,
  ApiErrorBody,
  ApiErrorCode,
  DiscoverFilters,
  DiscoverResponse,
  FilterOptionsResponse,
  MediaType,
} from "@/types/media";

/** Fehler aus den eigenen API-Routen, so wie der Browser ihn sieht. */
export class ApiClientError extends Error {
  constructor(
    public readonly code: ApiErrorCode,
    message: string,
  ) {
    super(message);
    this.name = "ApiClientError";
  }
}

async function getJson<T>(url: string, signal?: AbortSignal): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, { signal });
  } catch (err) {
    if ((err as Error).name === "AbortError") throw err;
    throw new ApiClientError(
      "tmdb_unavailable",
      "Keine Verbindung. Prüfe deine Internetverbindung und versuche es erneut.",
    );
  }

  const body = (await res.json().catch(() => null)) as T | ApiErrorBody | null;
  if (!res.ok || !body) {
    const error = (body as ApiErrorBody | null)?.error;
    throw new ApiClientError(
      error?.code ?? "unknown",
      error?.message ?? "Unerwarteter Fehler beim Laden der Daten.",
    );
  }
  return body as T;
}

export function fetchFilterOptions(mediaType: MediaType, signal?: AbortSignal) {
  return getJson<FilterOptionsResponse>(`/api/tmdb/${mediaType}/filters`, signal);
}

export function fetchDiscoverPage(
  mediaType: MediaType,
  filters: DiscoverFilters,
  page: number,
  signal?: AbortSignal,
) {
  const params = new URLSearchParams({ page: String(page) });
  if (filters.genreIds.length) params.set("genres", filters.genreIds.join(","));
  if (filters.providerIds.length) params.set("providers", filters.providerIds.join(","));
  return getJson<DiscoverResponse>(`/api/tmdb/${mediaType}/discover?${params}`, signal);
}

export function fetchAvailability(keys: string[], signal?: AbortSignal) {
  const params = new URLSearchParams({ keys: keys.join(",") });
  return getJson<AvailabilityResponse>(`/api/tmdb/availability?${params}`, signal);
}
