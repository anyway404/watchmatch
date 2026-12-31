import Link from "next/link";
import { Clapperboard, Tv } from "lucide-react";
import { MEDIA_LABELS, MEDIA_TYPES, type MediaType } from "@/types/media";
import { DiscoverExperience } from "./DiscoverExperience";

const MODE_ICONS = { movie: Clapperboard, tv: Tv } as const;

/**
 * Gemeinsame Seite für /discover/movie und /discover/tv.
 * Kopfbereich und Modus-Umschalter werden statisch gerendert, der
 * interaktive Teil (Filter + Swipe) läuft im Client.
 */
export function DiscoverView({ mediaType }: { mediaType: MediaType }) {
  const labels = MEDIA_LABELS[mediaType];

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pt-4 sm:px-6 sm:pt-10">
      <header className="mx-auto mb-4 flex max-w-3xl items-center justify-between gap-4 sm:mb-8 sm:items-end">
        <div>
          <h1 className="font-display text-[2rem] leading-none tracking-wide whitespace-nowrap sm:text-6xl">
            {labels.discoverTitle}
          </h1>
          <p className="mt-2 hidden text-muted sm:block">{labels.tagline}</p>
        </div>

        <nav
          aria-label="Modus"
          className="inline-flex shrink-0 rounded-full border border-white/8 bg-surface p-1"
        >
          {MEDIA_TYPES.map((type) => {
            const Icon = MODE_ICONS[type];
            const active = type === mediaType;
            return (
              <Link
                key={type}
                href={`/discover/${type}`}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-2 rounded-full px-3 py-2 text-sm font-medium transition-colors sm:px-4 ${
                  active ? "bg-brand text-white" : "text-muted hover:text-fg"
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden />
                <span className="hidden min-[420px]:inline">{MEDIA_LABELS[type].plural}</span>
                <span className="sr-only min-[420px]:hidden">{MEDIA_LABELS[type].plural}</span>
              </Link>
            );
          })}
        </nav>
      </header>

      <DiscoverExperience mediaType={mediaType} />
    </div>
  );
}
