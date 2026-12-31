/**
 * Offizielle TMDB-Bildpfade. Client-sicher (enthält keine Zugangsdaten).
 * Größen siehe https://developer.themoviedb.org/docs/image-basics
 */
const IMAGE_BASE = "https://image.tmdb.org/t/p";

export type PosterSize = "w185" | "w342" | "w500" | "w780";
export type LogoSize = "w45" | "w92" | "w154";

export function tmdbImage(
  path: string | null | undefined,
  size: PosterSize | LogoSize | "original" = "w500",
): string | null {
  return path ? `${IMAGE_BASE}/${size}${path}` : null;
}
