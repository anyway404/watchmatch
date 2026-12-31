"use client";

/**
 * Bild-Loader für next/image: Statt Poster über den eigenen Server zu optimieren,
 * wird direkt die passende Größe vom TMDB-CDN geladen (schneller, keine Serverlast).
 * Für jede von next/image angefragte Breite wird die kleinste ausreichende TMDB-Größe gewählt.
 */
const POSTER_WIDTHS = [92, 154, 185, 342, 500, 780] as const;
const TMDB_PATTERN = /^(https:\/\/image\.tmdb\.org\/t\/p\/)[^/]+(\/.+)$/;

export default function tmdbImageLoader({ src, width }: { src: string; width: number }) {
  const match = src.match(TMDB_PATTERN);
  if (!match) return src;
  const size = POSTER_WIDTHS.find((w) => w >= width);
  return `${match[1]}${size ? `w${size}` : "original"}${match[2]}`;
}
