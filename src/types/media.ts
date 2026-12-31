/**
 * Zentrale Domänentypen für WatchMatch.
 * Filme und Serien teilen dieselbe Struktur; der Unterschied steckt
 * ausschließlich im `MediaType`, damit alle Komponenten wiederverwendbar bleiben.
 */
export type MediaType = "movie" | "tv";

export const MEDIA_TYPES: readonly MediaType[] = ["movie", "tv"] as const;

export function isMediaType(value: unknown): value is MediaType {
  return value === "movie" || value === "tv";
}

/** UI-Texte pro Modus – an einer Stelle gepflegt statt in jeder Komponente. */
export const MEDIA_LABELS: Record<
  MediaType,
  { singular: string; plural: string; discoverTitle: string; tagline: string }
> = {
  movie: {
    singular: "Film",
    plural: "Filme",
    discoverTitle: "Filme entdecken",
    tagline: "Blockbuster, Klassiker und Geheimtipps für deinen Filmabend.",
  },
  tv: {
    singular: "Serie",
    plural: "Serien",
    discoverTitle: "Serien entdecken",
    tagline: "Die nächste Serie zum Durchbingen – Staffel für Staffel.",
  },
};

/** Land, für das Streaming-Verfügbarkeiten abgefragt werden. */
export const WATCH_REGION = "CH";

export type Genre = {
  id: number;
  name: string;
};

/** Ein einzelner TMDB-Anbietereintrag (z. B. "Netflix" oder "Netflix Standard with Ads"). */
export type StreamingProvider = {
  id: number;
  name: string;
  /** TMDB-Bildpfad, z. B. "/abc.jpg" – mit `tmdbImage()` zu einer URL machen. */
  logoPath: string | null;
};

export type ProviderKey = "netflix" | "disney" | "prime" | "apple" | "hbo";

/**
 * Ein in der UI wählbarer Streaming-Dienst. Ein Dienst kann bei TMDB mehrere
 * Einträge haben (z. B. Abo mit und ohne Werbung); diese werden gebündelt
 * und beim Filtern per ODER kombiniert.
 */
export type ProviderOption = {
  key: ProviderKey;
  name: string;
  /** 1 = Hauptanbieter (prominent), 2 = Alternative. Reine UX-Priorisierung. */
  priority: 1 | 2;
  /** Alle TMDB-Provider-IDs, die zu diesem Dienst gehören (aus der Live-API). */
  providerIds: number[];
  logoPath: string | null;
  /** false, wenn TMDB den Dienst für die Region aktuell nicht führt. */
  available: boolean;
};

/** Ein Film oder eine Serie, normalisiert für Swipe-Karten und Matches. */
export type MediaItem = {
  /** Eindeutig über beide Modi hinweg, z. B. "movie-27205". */
  key: string;
  id: number;
  mediaType: MediaType;
  title: string;
  year: number | null;
  overview: string;
  posterPath: string | null;
  backdropPath: string | null;
  /** Durchschnittliche TMDB-Bewertung (0–10). */
  rating: number;
  voteCount: number;
  genres: string[];
  /** Anbieter, bei denen der Titel in der Region im regulären Abo (flatrate) läuft. */
  providers: StreamingProvider[];
  /** TMDB-Seite mit Streaming-Optionen (Daten von JustWatch). */
  watchLink: string | null;
};

export type DiscoverFilters = {
  genreIds: number[];
  /** TMDB-Provider-IDs (bereits aus den gewählten Diensten aufgelöst). */
  providerIds: number[];
};

export type DiscoverResponse = {
  items: MediaItem[];
  page: number;
  totalPages: number;
  totalResults: number;
};

export type FilterOptionsResponse = {
  genres: Genre[];
  providers: ProviderOption[];
};

export type ApiErrorCode =
  | "missing_api_key"
  | "invalid_api_key"
  | "bad_request"
  | "tmdb_unavailable"
  | "unknown";

export type ApiErrorBody = {
  error: { code: ApiErrorCode; message: string };
};

export type AvailabilityResponse = {
  results: Record<string, { providers: StreamingProvider[]; watchLink: string | null }>;
};
