"use client";

import { useCallback, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { Heart, SearchX, SlidersHorizontal } from "lucide-react";
import { useDiscoverQueue } from "@/hooks/useDiscoverQueue";
import { addMatch, getMatchKeys } from "@/lib/storage";
import { MEDIA_LABELS, type DiscoverFilters, type MediaItem, type MediaType } from "@/types/media";
import { ApiErrorState } from "./ApiErrorState";
import { EmptyState } from "./EmptyState";
import { SwipeCardSkeleton } from "./LoadingState";
import { SwipeButtons } from "./SwipeButtons";
import type { SwipeCardHandle, SwipeDirection } from "./SwipeCard";
import { CARD_FRAME_STYLE, SwipeDeck } from "./SwipeDeck";

type DiscoverSessionProps = {
  mediaType: MediaType;
  filters: DiscoverFilters;
  genreNames: string[];
  providerNames: string[];
  onEditFilters: () => void;
};

/** Eine Swipe-Session mit festen Filtern. Neue Filter = neue Session (neuer `key`). */
export function DiscoverSession({
  mediaType,
  filters,
  genreNames,
  providerNames,
  onEditFilters,
}: DiscoverSessionProps) {
  // Bereits gespeicherte Matches erscheinen in neuen Sessions nicht noch einmal
  const [alreadyMatched] = useState(getMatchKeys);
  const queue = useDiscoverQueue(mediaType, filters, alreadyMatched);
  const { advance } = queue;
  const topCard = useRef<SwipeCardHandle>(null);
  const [likes, setLikes] = useState(0);
  const [announcement, setAnnouncement] = useState("");
  const labels = MEDIA_LABELS[mediaType];

  const handleSwiped = useCallback(
    (item: MediaItem, direction: SwipeDirection) => {
      if (direction === "right") {
        setLikes((n) => n + 1);
        addMatch(item);
      }
      setAnnouncement(`${direction === "right" ? "Like" : "Nope"}: ${item.title}`);
      advance();
    },
    [advance],
  );

  const deckItems = queue.current ? [queue.current, ...queue.upcoming] : [];

  let content: ReactNode;
  if (queue.error && !queue.current) {
    content = <ApiErrorState error={queue.error} onRetry={queue.retry} />;
  } else if (queue.isInitialLoading) {
    content = (
      <div className="mx-auto aspect-[2/3] max-w-full" style={CARD_FRAME_STYLE}>
        <SwipeCardSkeleton />
      </div>
    );
  } else if (queue.isEmpty) {
    content = (
      <EmptyState
        icon={SearchX}
        title={likes > 0 ? "Das war's fürs Erste" : `Keine ${labels.plural} gefunden`}
        description={
          providerNames.length > 0
            ? `Mit dieser Kombination gibt es bei ${providerNames.join(" oder ")} in der Schweiz gerade keine (weiteren) Treffer im Abo. Wähle weitere Dienste oder andere Genres.`
            : "Für diese Genre-Auswahl gibt es gerade keine (weiteren) Treffer. Probiere eine andere Kombination."
        }
        actions={
          <button
            type="button"
            onClick={onEditFilters}
            className="inline-flex items-center gap-2 rounded-full bg-brand px-5 py-2.5 text-sm font-semibold transition-colors hover:bg-brand-hover"
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden />
            Filter anpassen
          </button>
        }
      />
    );
  } else {
    content = (
      <>
        <SwipeDeck
          items={deckItems}
          topCardRef={topCard}
          onSwiped={handleSwiped}
          preferredProviderIds={filters.providerIds}
        />
        <div className="mt-4 sm:mt-6">
          <SwipeButtons
            onDislike={() => topCard.current?.swipe("left")}
            onLike={() => topCard.current?.swipe("right")}
            disabled={!queue.current}
          />
        </div>
      </>
    );
  }

  return (
    <div className="mx-auto w-full max-w-md">
      <FilterSummary
        genreNames={genreNames}
        providerNames={providerNames}
        likes={likes}
        onEdit={onEditFilters}
      />
      <div className="mt-3 sm:mt-5">{content}</div>
      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>
    </div>
  );
}

function FilterSummary({
  genreNames,
  providerNames,
  likes,
  onEdit,
}: {
  genreNames: string[];
  providerNames: string[];
  likes: number;
  onEdit: () => void;
}) {
  const summary = [
    providerNames.length ? providerNames.join(", ") : "Alle Dienste",
    genreNames.length ? genreNames.join(", ") : "Alle Genres",
  ].join(" · ");

  return (
    <div className="flex items-center gap-3 rounded-2xl border border-white/8 bg-surface px-4 py-2.5">
      <p className="min-w-0 flex-1 truncate text-sm text-muted" title={summary}>
        {summary}
      </p>
      {likes > 0 && (
        <Link
          href="/matches"
          className="inline-flex shrink-0 items-center gap-1 rounded-full px-1.5 py-1 text-sm font-semibold text-brand transition-colors hover:bg-brand-soft"
          title="Likes in dieser Session"
          aria-label={`${likes} Likes in dieser Session – zu meinen Matches`}
        >
          <Heart className="h-3.5 w-3.5 fill-brand" aria-hidden />
          {likes}
        </Link>
      )}
      <button
        type="button"
        onClick={onEdit}
        className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-surface-2 px-3 py-1.5 text-xs font-semibold transition-colors hover:bg-surface-3"
      >
        <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden />
        Filter
      </button>
    </div>
  );
}
