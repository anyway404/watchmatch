import Link from "next/link";
import { ArrowRight, Clapperboard, Tv } from "lucide-react";
import { MEDIA_LABELS, type MediaType } from "@/types/media";

const VISUALS: Record<
  MediaType,
  { icon: typeof Clapperboard; gradient: string; chips: string[] }
> = {
  movie: {
    icon: Clapperboard,
    gradient: "from-[#3a0306] via-[#160203] to-surface",
    chips: ["Action", "Thriller", "Sci-Fi"],
  },
  tv: {
    icon: Tv,
    gradient: "from-[#1d1d2b] via-[#0f0f16] to-surface",
    chips: ["Drama", "Crime", "Mystery"],
  },
};

/** Große Auswahlkarte auf der Startseite, führt direkt in den jeweiligen Swipe-Modus. */
export function ModeCard({ mediaType }: { mediaType: MediaType }) {
  const { icon: Icon, gradient, chips } = VISUALS[mediaType];
  const labels = MEDIA_LABELS[mediaType];

  return (
    <Link
      href={`/discover/${mediaType}`}
      className={`group relative isolate flex min-h-64 flex-col justify-between overflow-hidden rounded-card border border-white/8 bg-gradient-to-br ${gradient} p-6 shadow-card transition duration-300 hover:-translate-y-1 hover:border-brand/50 hover:shadow-glow sm:min-h-80 sm:p-8`}
    >
      {/* Großes, angeschnittenes Icon als Bildelement */}
      <Icon
        aria-hidden
        strokeWidth={1}
        className="pointer-events-none absolute -right-8 -bottom-10 -z-10 h-64 w-64 text-white/[0.06] transition duration-500 group-hover:scale-110 group-hover:-rotate-6 group-hover:text-brand/15"
      />

      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10 backdrop-blur transition-colors group-hover:bg-brand">
          <Icon className="h-5 w-5" aria-hidden />
        </span>
        <span className="text-xs font-semibold tracking-[0.2em] text-muted uppercase">
          {labels.plural}
        </span>
      </div>

      <div>
        <h2 className="font-display text-5xl leading-none tracking-wide sm:text-6xl">
          {labels.discoverTitle}
        </h2>
        <p className="mt-3 max-w-sm text-sm text-muted sm:text-base">{labels.tagline}</p>

        <div className="mt-6 flex items-center justify-between gap-4">
          <ul className="flex flex-wrap gap-2" aria-hidden>
            {chips.map((chip) => (
              <li
                key={chip}
                className="rounded-full border border-white/10 bg-black/30 px-3 py-1 text-xs text-muted"
              >
                {chip}
              </li>
            ))}
          </ul>
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand transition-transform duration-300 group-hover:translate-x-1">
            <ArrowRight className="h-5 w-5" aria-hidden />
            <span className="sr-only">Los geht&apos;s</span>
          </span>
        </div>
      </div>
    </Link>
  );
}
