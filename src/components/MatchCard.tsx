"use client";

import Image from "next/image";
import { Clapperboard, ExternalLink, Star, X } from "lucide-react";
import { tmdbImage } from "@/lib/images";
import type { StoredMatch } from "@/lib/storage";
import { MEDIA_LABELS } from "@/types/media";
import { ProviderLogo } from "./ProviderLogo";

const MAX_LOGOS = 4;

type MatchCardProps = {
  match: StoredMatch;
  onRemove: (match: StoredMatch) => void;
};

/** Kachel auf der Matches-Seite: Poster, Eckdaten, Anbieter und Entfernen-Button. */
export function MatchCard({ match, onRemove }: MatchCardProps) {
  const poster = tmdbImage(match.posterPath, "w342");
  const label = MEDIA_LABELS[match.mediaType].singular;
  // TMDB-Seite mit Streaming-Optionen (Daten von JustWatch), sonst die Titelseite
  const href = match.watchLink ?? `https://www.themoviedb.org/${match.mediaType}/${match.id}`;
  const extra = match.providers.length - MAX_LOGOS;

  return (
    <article className="group flex flex-col animate-fade-up">
      <div className="relative aspect-[2/3] overflow-hidden rounded-2xl border border-white/8 bg-surface-2 shadow-card">
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${match.title}: Streaming-Optionen bei TMDB ansehen`}
          className="absolute inset-0"
        >
          {poster ? (
            <Image
              src={poster}
              alt=""
              fill
              sizes="(max-width: 640px) 46vw, (max-width: 1024px) 30vw, 230px"
              className="object-cover transition duration-500 group-hover:scale-105"
            />
          ) : (
            <span className="flex h-full items-center justify-center">
              <Clapperboard className="h-10 w-10 text-subtle" aria-hidden />
            </span>
          )}
          <span className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-1.5 bg-gradient-to-t from-black/90 to-transparent pt-10 pb-3 text-xs font-medium text-white/90 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
            Wo streamen? <ExternalLink className="h-3 w-3" aria-hidden />
          </span>
        </a>

        <span className="pointer-events-none absolute top-2.5 left-2.5 rounded-full bg-black/60 px-2 py-0.5 text-[0.65rem] font-semibold tracking-wider uppercase backdrop-blur-md">
          {label}
        </span>

        <button
          type="button"
          onClick={() => onRemove(match)}
          aria-label={`${match.title} aus Matches entfernen`}
          title="Aus Matches entfernen"
          className="absolute top-2 right-2 flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-white/90 backdrop-blur-md transition hover:scale-110 hover:bg-brand active:scale-95 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
        >
          <X className="h-4 w-4" strokeWidth={2.5} aria-hidden />
        </button>
      </div>

      <div className="mt-3 px-0.5">
        <h3 className="line-clamp-2 leading-snug font-semibold" title={match.title}>
          {match.title}
        </h3>
        <p className="mt-1 flex items-center gap-2 text-sm text-muted">
          {match.year && <span>{match.year}</span>}
          {match.voteCount > 0 && (
            <span className="flex items-center gap-1">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden />
              {match.rating.toFixed(1)}
            </span>
          )}
        </p>
        <div className="mt-2.5 flex min-h-6 items-center gap-1.5">
          {match.providers.length > 0 ? (
            <>
              <span className="sr-only">Im Abo bei:</span>
              {match.providers.slice(0, MAX_LOGOS).map((p) => (
                <ProviderLogo key={p.id} name={p.name} logoPath={p.logoPath} size={24} />
              ))}
              {extra > 0 && <span className="text-xs text-subtle">+{extra}</span>}
            </>
          ) : (
            <span className="text-xs text-subtle">Derzeit in keinem Abo (CH)</span>
          )}
        </div>
      </div>
    </article>
  );
}
