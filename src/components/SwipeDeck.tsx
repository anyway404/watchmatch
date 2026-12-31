"use client";

import { useEffect, type RefObject } from "react";
import type { MediaItem } from "@/types/media";
import { SwipeCard, type SwipeCardHandle, type SwipeDirection } from "./SwipeCard";

/**
 * Kartenhöhe passt sich dem Viewport an, damit Karte + Buttons auch auf kleinen
 * Handys ohne Scrollen sichtbar sind. Die Breite ergibt sich aus dem 2:3-Format.
 */
export const CARD_FRAME_STYLE = { height: "clamp(18rem, calc(100svh - 19.5rem), 40rem)" } as const;

/** Darstellung der Karten unterhalb der aktiven Karte (Tiefeneffekt). */
const STACK_STYLES = [
  "scale-100 translate-y-0 opacity-100",
  "scale-[0.94] translate-y-4 opacity-70",
  "scale-[0.88] translate-y-8 opacity-0",
];

type SwipeDeckProps = {
  /** [aktive Karte, ...nächste Karten] */
  items: MediaItem[];
  topCardRef: RefObject<SwipeCardHandle | null>;
  onSwiped: (item: MediaItem, direction: SwipeDirection) => void;
  preferredProviderIds?: number[];
};

/**
 * Kartenstapel: genau eine aktive Karte im Mittelpunkt, darunter die nächsten
 * Titel (bereits gerendert, damit ihre Poster vorgeladen sind).
 * Pfeiltasten ← / → lösen auf dem Desktop Dislike bzw. Like aus.
 */
export function SwipeDeck({ items, topCardRef, onSwiped, preferredProviderIds }: SwipeDeckProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable='true']")) return;
      if (e.key === "ArrowRight") topCardRef.current?.swipe("right");
      else if (e.key === "ArrowLeft") topCardRef.current?.swipe("left");
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [topCardRef]);

  const visible = items.slice(0, STACK_STYLES.length);

  return (
    <div
      className="relative mx-auto aspect-[2/3] max-w-full"
      style={CARD_FRAME_STYLE}
      aria-roledescription="Kartenstapel"
    >
      {/* Umgekehrt rendern, damit die aktive Karte oben liegt */}
      {visible
        .map((item, index) => (
          <div
            key={item.key}
            aria-hidden={index > 0}
            className={`absolute inset-0 origin-bottom transition-[scale,translate,opacity] duration-300 ease-out ${STACK_STYLES[index]}`}
          >
            <SwipeCard
              ref={index === 0 ? topCardRef : undefined}
              item={item}
              active={index === 0}
              onSwiped={onSwiped}
              preferredProviderIds={preferredProviderIds}
            />
          </div>
        ))
        .reverse()}
    </div>
  );
}
