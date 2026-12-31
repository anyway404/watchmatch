"use client";

import { Check } from "lucide-react";
import type { Genre } from "@/types/media";

type GenreSelectorProps = {
  genres: Genre[];
  selected: number[];
  onToggle: (id: number) => void;
};

/** Mehrfachauswahl als Chips. Keine Auswahl = alle Genres. */
export function GenreSelector({ genres, selected, onToggle }: GenreSelectorProps) {
  return (
    <ul className="flex flex-wrap gap-2">
      {genres.map((genre) => {
        const active = selected.includes(genre.id);
        return (
          <li key={genre.id}>
            <button
              type="button"
              aria-pressed={active}
              onClick={() => onToggle(genre.id)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-medium transition duration-200 active:scale-95 ${
                active
                  ? "border-brand bg-brand text-white shadow-[0_6px_20px_-6px_rgb(229_9_20/0.7)]"
                  : "border-white/10 bg-surface-2 text-muted hover:border-white/25 hover:text-fg"
              }`}
            >
              {active && <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden />}
              {genre.name}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
