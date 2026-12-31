/** Skeleton einer Swipe-Karte – füllt den Kartenrahmen (2:3-Poster) vollständig aus. */
export function SwipeCardSkeleton() {
  return (
    <div
      role="status"
      aria-label="Titel werden geladen"
      className="relative h-full w-full overflow-hidden rounded-card border border-white/5 skeleton"
    >
      <div className="absolute inset-x-0 bottom-0 space-y-3 p-6">
        <div className="h-7 w-2/3 rounded-md bg-white/10" />
        <div className="flex gap-2">
          <div className="h-5 w-14 rounded-full bg-white/10" />
          <div className="h-5 w-16 rounded-full bg-white/10" />
        </div>
        <div className="h-3 w-full rounded bg-white/10" />
        <div className="h-3 w-5/6 rounded bg-white/10" />
      </div>
    </div>
  );
}

/** Skeleton für eine Reihe Chips (Genres / Anbieter). */
export function ChipRowSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="flex flex-wrap gap-2" role="status" aria-label="Wird geladen">
      {Array.from({ length: count }, (_, i) => (
        <div
          key={i}
          className="h-9 rounded-full skeleton"
          style={{ width: `${70 + ((i * 37) % 60)}px` }}
        />
      ))}
    </div>
  );
}

/** Skeleton-Raster für die Matches-Seite. */
export function MatchGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div
      role="status"
      aria-label="Matches werden geladen"
      className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4"
    >
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="aspect-[2/3] rounded-2xl skeleton" />
      ))}
    </div>
  );
}
