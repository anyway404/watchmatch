"use client";

import { Heart, X } from "lucide-react";

type SwipeButtonsProps = {
  onDislike: () => void;
  onLike: () => void;
  disabled?: boolean;
};

/** Like/Dislike-Buttons unter der Karte – Alternative zur Geste und zu den Pfeiltasten. */
export function SwipeButtons({ onDislike, onLike, disabled = false }: SwipeButtonsProps) {
  return (
    <div className="flex items-center justify-center gap-6">
      <button
        type="button"
        onClick={onDislike}
        disabled={disabled}
        aria-label="Nope – nicht interessiert"
        title="Nope (←)"
        className="group flex h-16 w-16 items-center justify-center rounded-full border border-white/10 bg-surface-2 shadow-card transition duration-200 hover:scale-105 hover:border-dislike/60 hover:bg-dislike/10 active:scale-90 disabled:pointer-events-none disabled:opacity-40"
      >
        <X className="h-7 w-7 text-dislike transition-transform group-hover:rotate-90" strokeWidth={2.75} />
      </button>

      <span className="hidden text-xs text-subtle select-none sm:block" aria-hidden>
        ← / →
      </span>

      <button
        type="button"
        onClick={onLike}
        disabled={disabled}
        aria-label="Like – zu meinen Matches"
        title="Like (→)"
        className="group flex h-16 w-16 items-center justify-center rounded-full bg-brand shadow-glow transition duration-200 hover:scale-105 hover:bg-brand-hover active:scale-90 disabled:pointer-events-none disabled:opacity-40"
      >
        <Heart className="h-7 w-7 fill-white text-white transition-transform group-hover:scale-110" />
      </button>
    </div>
  );
}
