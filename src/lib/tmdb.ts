import "server-only";
import { cacheLife } from "next/cache";
import { buildProviderOptions, type RawProvider } from "./providers";
import {
  WATCH_REGION,
  type ApiErrorBody,
  type ApiErrorCode,
  type DiscoverFilters,
  type DiscoverResponse,
  type Genre,
  type MediaItem,
  type MediaType,
  type ProviderOption,
  type StreamingProvider,
} from "@/types/media";

/* ==================================================================
   TMDB-Anbindung (nur Server). Der Schlüssel wird ausschließlich hier
   gelesen und nie an den Browser ausgeliefert.
================================================================== */

const API_BASE = "https://api.themoviedb.org/3";
const LANGUAGE = "de-DE";
/** TMDB liefert über Discover höchstens 500 Seiten. */
const MAX_DISCOVER_PAGE = 500;

/* ---------- Ergebnis- und Fehlertyp ---------- */

/**
 * Gecachte Funktionen geben Fehler als Wert zurück, statt sie zu werfen:
 * Geworfene Fehler verlieren beim Überqueren der `use cache`-Grenze im
 * Produktionsbuild Klasse, Code und Nachricht (siehe Next.js-Doku zu `use cache`).
 * Fehlerergebnisse werden nur sekundenkurz gecacht.
 */
export type TmdbResult<T> = { ok: true; data: T } | { ok: false; code: ApiErrorCode };

const ERROR_RESPONSES: Record<ApiErrorCode, { status: number; message: string }> = {
  missing_api_key: {
    status: 503,
    message:
      "Es ist noch kein TMDB-Schlüssel hinterlegt. Trage TMDB_API_KEY in .env.local ein und starte den Server neu.",
  },
  invalid_api_key: {
    status: 502,
    message:
      "TMDB hat den Schlüssel abgelehnt. Prüfe TMDB_API_KEY in .env.local (API-Lesezugriffstoken oder API-Schlüssel).",
  },
  bad_request: { status: 400, message: "Ungültige Anfrage." },
  tmdb_unavailable: {
    status: 502,
    message: "TMDB ist gerade nicht erreichbar. Bitte versuche es gleich noch einmal.",
  },
  unknown: { status: 500, message: "Unerwarteter Fehler beim Laden der Daten." },
};

/** Einheitliche JSON-Fehlerantwort für die API-Routen. */
export function errorResponse(code: ApiErrorCode): Response {
  const { status, message } = ERROR_RESPONSES[code];
  const body: ApiErrorBody = { error: { code, message } };
  return Response.json(body, { status });
}

/* ---------- Low-Level-Fetch ---------- */

type QueryValue = string | number | boolean | undefined;

/** Ungecachter TMDB-Aufruf. Wirft nie, sondern liefert ein `TmdbResult`. */
async function tmdbRequest<T>(
  path: string,
  query: Record<string, QueryValue> = {},
): Promise<TmdbResult<T>> {
  const credential = process.env.TMDB_API_KEY?.trim();
  if (!credential) return { ok: false, code: "missing_api_key" };

  const url = new URL(API_BASE + path);
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== "") url.searchParams.set(key, String(value));
  }

  const headers: HeadersInit = { accept: "application/json" };
  // Lesezugriffstoken (JWT, "eyJ…") als Bearer-Header, kurzer v3-Schlüssel als Query-Parameter.
  if (credential.startsWith("eyJ")) headers.Authorization = `Bearer ${credential}`;
  else url.searchParams.set("api_key", credential);

  try {
    const res = await fetch(url, { headers, signal: AbortSignal.timeout(10_000) });
    if (res.status === 401) return { ok: false, code: "invalid_api_key" };
    if (res.status === 404) return { ok: false, code: "bad_request" };
    if (!res.ok) {
      console.error(`[tmdb] HTTP ${res.status} für ${path}`);
      return { ok: false, code: "tmdb_unavailable" };
    }
    return { ok: true, data: (await res.json()) as T };
  } catch (err) {
    console.error(`[tmdb] Netzwerkfehler für ${path}:`, (err as Error).message);
    return { ok: false, code: "tmdb_unavailable" };
  }
}

/* ---------- Rohtypen der TMDB-Antworten ---------- */

type TmdbPaged<T> = {
  page: number;
  results: T[];
  total_pages: number;
  total_results: number;
};

type TmdbBaseResult = {
  id: number;
  overview: string;
  poster_path: string | null;
  backdrop_path: string | null;
  vote_average: number;
  vote_count: number;
  genre_ids: number[];
};

type TmdbMovieResult = TmdbBaseResult & { title: string; release_date?: string };
type TmdbTvResult = TmdbBaseResult & { name: string; first_air_date?: string };

type TmdbCountryAvailability = {
  link?: string;
  flatrate?: RawProvider[];
  rent?: RawProvider[];
  buy?: RawProvider[];
  ads?: RawProvider[];
  free?: RawProvider[];
};

type TmdbWatchProviders = {
  id: number;
  results: Record<string, TmdbCountryAvailability | undefined>;
};

/* ---------- Öffentliche, gecachte Funktionen ---------- */

/** Genres für Filme bzw. Serien (getrennte TMDB-Listen). */
export async function getGenres(mediaType: MediaType): Promise<TmdbResult<Genre[]>> {
  "use cache";

  const res = await tmdbRequest<{ genres: Genre[] }>(`/genre/${mediaType}/list`, {
    language: LANGUAGE,
  });
  if (!res.ok) {
    cacheLife("seconds");
    return res;
  }
  cacheLife("weeks");
  return {
    ok: true,
    data: [...res.data.genres].sort((a, b) => a.name.localeCompare(b.name, "de")),
  };
}

/** Die fünf WatchMatch-Dienste, aufgelöst gegen die Live-Providerliste der Region. */
export async function getProviderOptions(
  mediaType: MediaType,
): Promise<TmdbResult<ProviderOption[]>> {
  "use cache";

  const res = await tmdbRequest<{ results: RawProvider[] }>(`/watch/providers/${mediaType}`, {
    watch_region: WATCH_REGION,
    language: LANGUAGE,
  });
  if (!res.ok) {
    cacheLife("seconds");
    return res;
  }
  cacheLife("days");
  return { ok: true, data: buildProviderOptions(res.data.results) };
}

export type Availability = { providers: StreamingProvider[]; link: string | null };

/**
 * Streaming-Verfügbarkeit eines Titels in der Region.
 * Berücksichtigt ausschließlich reguläre Abos (`flatrate`) – Miete (`rent`),
 * Kauf (`buy`) sowie Gratis-/Werbeangebote (`free`, `ads`) zählen nicht.
 */
export async function getAvailability(
  mediaType: MediaType,
  id: number,
): Promise<TmdbResult<Availability>> {
  "use cache";

  const res = await tmdbRequest<TmdbWatchProviders>(`/${mediaType}/${id}/watch/providers`);
  if (!res.ok) {
    cacheLife("seconds");
    return res;
  }
  cacheLife("hours");

  const region = res.data.results[WATCH_REGION];
  const seen = new Set<number>();
  const providers = [...(region?.flatrate ?? [])]
    .sort((a, b) => (a.display_priority ?? 999) - (b.display_priority ?? 999))
    .filter((p) => !seen.has(p.provider_id) && seen.add(p.provider_id))
    .map((p) => ({ id: p.provider_id, name: p.provider_name, logoPath: p.logo_path }));

  return { ok: true, data: { providers, link: region?.link ?? null } };
}

/** Englische Beschreibung als Fallback, falls keine deutsche Übersetzung existiert. */
async function getFallbackOverview(mediaType: MediaType, id: number): Promise<string> {
  "use cache";

  const res = await tmdbRequest<{ overview?: string }>(`/${mediaType}/${id}`, {
    language: "en-US",
  });
  if (!res.ok) {
    cacheLife("seconds");
    return "";
  }
  cacheLife("weeks");
  return res.data.overview ?? "";
}

/**
 * Discover + Verfügbarkeitsprüfung.
 *
 * TMDB Discover filtert mit `with_watch_providers` bereits vor. Weil Discover
 * und die Watch-Provider-Endpunkte unterschiedliche Aufgaben haben, wird jeder
 * Treffer zusätzlich über `/{type}/{id}/watch/providers` geprüft: Angezeigt wird
 * ein Titel nur, wenn er in CH bei mindestens einem gewählten Dienst im Abo läuft.
 */
export async function discoverTitles(
  mediaType: MediaType,
  filters: DiscoverFilters,
  page: number,
): Promise<TmdbResult<DiscoverResponse>> {
  "use cache";

  const safePage = Math.min(Math.max(1, Math.floor(page)), MAX_DISCOVER_PAGE);
  const hasProviderFilter = filters.providerIds.length > 0;

  const [res, genreRes] = await Promise.all([
    tmdbRequest<TmdbPaged<TmdbMovieResult | TmdbTvResult>>(`/discover/${mediaType}`, {
      language: LANGUAGE,
      page: safePage,
      sort_by: "popularity.desc",
      include_adult: false,
      // Mindestanzahl Stimmen, damit die Bewertung aussagekräftig ist
      "vote_count.gte": mediaType === "movie" ? 50 : 20,
      // "|" = ODER: Titel aus mindestens einem der gewählten Genres
      with_genres: filters.genreIds.join("|") || undefined,
      ...(hasProviderFilter && {
        watch_region: WATCH_REGION,
        // "|" = ODER: Titel bei mindestens einem der gewählten Anbieter
        with_watch_providers: filters.providerIds.join("|"),
        with_watch_monetization_types: "flatrate",
      }),
    }),
    getGenres(mediaType),
  ]);
  if (!res.ok) {
    cacheLife("seconds");
    return res;
  }

  const genreNames = new Map((genreRes.ok ? genreRes.data : []).map((g) => [g.id, g.name]));
  const selected = new Set(filters.providerIds);
  let incomplete = !genreRes.ok;

  const items = await Promise.all(
    res.data.results
      .filter((r) => r.poster_path) // ohne Poster keine gute Swipe-Karte
      .map(async (r): Promise<MediaItem | null> => {
        const availabilityRes = await getAvailability(mediaType, r.id);
        if (!availabilityRes.ok) incomplete = true;
        const availability = availabilityRes.ok
          ? availabilityRes.data
          : { providers: [], link: null };

        if (hasProviderFilter && !availability.providers.some((p) => selected.has(p.id))) {
          return null; // laut Watch-Providers nicht (mehr) bei einem gewählten Dienst im Abo
        }

        const isMovie = "title" in r;
        const date = isMovie ? r.release_date : (r as TmdbTvResult).first_air_date;
        const overview = r.overview.trim() || (await getFallbackOverview(mediaType, r.id));

        return {
          key: `${mediaType}-${r.id}`,
          id: r.id,
          mediaType,
          title: isMovie ? r.title : (r as TmdbTvResult).name,
          year: date ? Number(date.slice(0, 4)) || null : null,
          overview,
          posterPath: r.poster_path,
          backdropPath: r.backdrop_path,
          rating: Math.round(r.vote_average * 10) / 10,
          voteCount: r.vote_count,
          genres: r.genre_ids.map((id) => genreNames.get(id)).filter((n): n is string => !!n),
          providers: availability.providers,
          watchLink: availability.link,
        };
      }),
  );

  // Unvollständige Seiten (Teilausfälle bei TMDB) nur kurz cachen
  if (incomplete) cacheLife("minutes");
  else cacheLife("hours");

  return {
    ok: true,
    data: {
      items: items.filter((i): i is MediaItem => i !== null),
      page: safePage,
      totalPages: Math.min(res.data.total_pages, MAX_DISCOVER_PAGE),
      totalResults: res.data.total_results,
    },
  };
}
