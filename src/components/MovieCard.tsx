import Image from "next/image";
import { Clapperboard, Star } from "lucide-react";
import { tmdbImage } from "@/lib/images";
import { MEDIA_LABELS, type MediaItem } from "@/types/media";
import { ProviderLogo } from "./ProviderLogo";

const MAX_LOGOS = 4;

type MovieCardProps = {
  item: MediaItem;
  /** Provider-IDs, die zuerst angezeigt werden (z. B. die vom Nutzer gewählten Dienste). */
  preferredProviderIds?: number[];
  /** Poster sofort laden (oberste Karte). */
  priority?: boolean;
};

/**
 * Darstellung eines Titels als hochformatige Karte (Poster + Infos).
 * Rein präsentational – Gesten und Swipe-Logik liegen in `SwipeCard`.
 */
export function MovieCard({ item, preferredProviderIds = [], priority = false }: MovieCardProps) {
  const poster = tmdbImage(item.posterPath, "w780");
  const preferred = new Set(preferredProviderIds);
  const providers = [...item.providers].sort(
    (a, b) => Number(preferred.has(b.id)) - Number(preferred.has(a.id)),
  );
  const extraProviders = providers.length - MAX_LOGOS;

  return (
    <article className="relative h-full w-full overflow-hidden rounded-card border border-white/10 bg-surface shadow-card select-none">
      {poster ? (
        <Image
          src={poster}
          alt={`Poster: ${item.title}`}
          fill
          priority={priority}
          draggable={false}
          sizes="(max-width: 640px) 92vw, 384px"
          className="pointer-events-none object-cover"
        />
      ) : (
        <div className="absolute inset-0 flex items-center justify-center bg-surface-2">
          <Clapperboard className="h-16 w-16 text-subtle" aria-hidden />
        </div>
      )}

      {/* Oben: Typ + Bewertung */}
      <div className="absolute inset-x-0 top-0 flex items-start justify-between bg-gradient-to-b from-black/60 to-transparent p-4">
        <span className="rounded-full bg-black/50 px-2.5 py-1 text-[0.7rem] font-semibold tracking-wider text-white/90 uppercase backdrop-blur-md">
          {MEDIA_LABELS[item.mediaType].singular}
        </span>
        {item.voteCount > 0 && (
          <span
            className="flex items-center gap-1 rounded-full bg-black/50 px-2.5 py-1 text-sm font-semibold backdrop-blur-md"
            title={`TMDB-Bewertung aus ${item.voteCount.toLocaleString("de-CH")} Stimmen`}
          >
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden />
            {item.rating.toFixed(1)}
          </span>
        )}
      </div>

      {/* Unten: Titel, Genres, Beschreibung, Anbieter */}
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black via-black/85 to-transparent px-5 pt-24 pb-5">
        <h2 className="text-2xl leading-tight font-bold text-balance sm:text-[1.7rem]">
          {item.title}
          {item.year && <span className="ml-2 text-lg font-normal text-white/60">{item.year}</span>}
        </h2>

        {item.genres.length > 0 && (
          <ul className="mt-2.5 flex flex-wrap gap-1.5">
            {item.genres.slice(0, 3).map((g) => (
              <li
                key={g}
                className="rounded-full border border-white/15 bg-white/10 px-2.5 py-0.5 text-xs text-white/85"
              >
                {g}
              </li>
            ))}
          </ul>
        )}

        <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-white/70">
          {item.overview || "Für diesen Titel ist noch keine Beschreibung verfügbar."}
        </p>

        <div className="mt-4 flex min-h-7 items-center gap-2">
          {providers.length > 0 ? (
            <>
              <span className="sr-only">Im Abo verfügbar bei:</span>
              {providers.slice(0, MAX_LOGOS).map((p) => (
                <ProviderLogo
                  key={p.id}
                  name={p.name}
                  logoPath={p.logoPath}
                  size={28}
                  className="ring-1 ring-white/15"
                />
              ))}
              {extraProviders > 0 && (
                <span className="text-xs font-medium text-white/60">+{extraProviders}</span>
              )}
            </>
          ) : (
            <span className="text-xs text-white/50">In der Schweiz derzeit in keinem Abo</span>
          )}
        </div>
      </div>
    </article>
  );
}
