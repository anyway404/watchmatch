"use client";

import { useMemo, useState } from "react";
import { Play, RotateCcw } from "lucide-react";
import { useFilterOptions } from "@/hooks/useFilterOptions";
import { loadFilterPrefs, saveFilterPrefs } from "@/lib/storage";
import type { DiscoverFilters, MediaType, ProviderKey, ProviderOption } from "@/types/media";
import { ApiErrorState } from "./ApiErrorState";
import { DiscoverSession } from "./DiscoverSession";
import { GenreSelector } from "./GenreSelector";
import { ChipRowSkeleton } from "./LoadingState";
import { ProviderSelector } from "./ProviderSelector";

function toggle<T>(list: T[], value: T): T[] {
  return list.includes(value) ? list.filter((v) => v !== value) : [...list, value];
}

/** Löst gewählte Dienste in die TMDB-Provider-IDs auf (alle Varianten je Dienst). */
function resolveProviderIds(options: ProviderOption[], keys: ProviderKey[]): number[] {
  return options.filter((o) => keys.includes(o.key)).flatMap((o) => o.providerIds);
}

/**
 * Ablauf eines Modus: 1. Filter wählen → 2. Swipe-Session.
 * Wird für Filme und Serien identisch verwendet.
 */
export function DiscoverExperience({ mediaType }: { mediaType: MediaType }) {
  const { state, retry } = useFilterOptions(mediaType);
  // Zuletzt gewählte Filter vorbelegen (die Auswahl wird erst nach dem Laden der Optionen sichtbar)
  const [genreIds, setGenreIds] = useState<number[]>(() => loadFilterPrefs(mediaType).genreIds);
  const [providerKeys, setProviderKeys] = useState<ProviderKey[]>(
    () => loadFilterPrefs(mediaType).providerKeys,
  );
  const [session, setSession] = useState<{ id: number; filters: DiscoverFilters } | null>(null);

  const options = state.status === "ready" ? state.data : null;
  const providerNames = useMemo(
    () =>
      options?.providers.filter((p) => providerKeys.includes(p.key)).map((p) => p.name) ?? [],
    [options, providerKeys],
  );
  const genreNames = useMemo(
    () => options?.genres.filter((g) => genreIds.includes(g.id)).map((g) => g.name) ?? [],
    [options, genreIds],
  );

  if (state.status === "loading") return <FilterSkeleton />;
  if (state.status === "error") return <ApiErrorState error={state.error} onRetry={retry} />;
  const { genres, providers } = state.data;

  if (session) {
    return (
      <DiscoverSession
        key={session.id}
        mediaType={mediaType}
        filters={session.filters}
        genreNames={genreNames}
        providerNames={providerNames}
        onEditFilters={() => setSession(null)}
      />
    );
  }

  const hasSelection = genreIds.length > 0 || providerKeys.length > 0;
  const start = () => {
    // Nur Werte verwenden, die es laut aktueller TMDB-Liste (noch) gibt
    const validGenres = genreIds.filter((id) => genres.some((g) => g.id === id));
    const validProviders = providerKeys.filter((key) =>
      providers.some((p) => p.key === key && p.available),
    );
    saveFilterPrefs(mediaType, { genreIds: validGenres, providerKeys: validProviders });
    setSession({
      id: Date.now(),
      filters: {
        genreIds: [...validGenres].sort((a, b) => a - b),
        providerIds: resolveProviderIds(providers, validProviders).sort((a, b) => a - b),
      },
    });
  };

  return (
    <div className="mx-auto max-w-3xl pb-28 sm:pb-0">
      <section aria-labelledby="providers-heading" className="animate-fade-up">
        <SectionHeading
          id="providers-heading"
          title="Deine Streaming-Dienste"
          hint="Nur Titel im regulären Abo in der Schweiz. Keine Auswahl = alle Titel."
        />
        <ProviderSelector
          providers={providers}
          selected={providerKeys}
          onToggle={(key) => setProviderKeys((list) => toggle(list, key))}
        />
      </section>

      <section aria-labelledby="genres-heading" className="mt-10 animate-fade-up [animation-delay:80ms]">
        <SectionHeading
          id="genres-heading"
          title="Genres"
          hint="Mehrere wählbar. Keine Auswahl = alle Genres."
        />
        {genres.length > 0 ? (
          <GenreSelector
            genres={genres}
            selected={genreIds}
            onToggle={(id) => setGenreIds((list) => toggle(list, id))}
          />
        ) : (
          <p className="text-sm text-subtle">Keine Genres verfügbar – es werden alle Titel gezeigt.</p>
        )}
      </section>

      {/* Aktionsleiste: auf Mobile fix am unteren Rand, auf Desktop im Fluss */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t border-white/5 bg-ink/90 px-4 py-3 backdrop-blur-xl sm:static sm:mt-10 sm:border-0 sm:bg-transparent sm:p-0 sm:backdrop-blur-none">
        <div className="mx-auto flex max-w-3xl items-center gap-3">
          {hasSelection && (
            <button
              type="button"
              onClick={() => {
                setGenreIds([]);
                setProviderKeys([]);
              }}
              className="inline-flex items-center gap-2 rounded-full px-4 py-3.5 text-sm font-medium text-muted transition-colors hover:text-fg"
            >
              <RotateCcw className="h-4 w-4" aria-hidden />
              <span className="hidden sm:inline">Zurücksetzen</span>
              <span className="sr-only sm:hidden">Auswahl zurücksetzen</span>
            </button>
          )}
          <button
            type="button"
            onClick={start}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-brand px-6 py-3.5 text-base font-semibold shadow-glow transition duration-200 hover:bg-brand-hover active:scale-[0.98] sm:flex-none sm:px-10"
          >
            <Play className="h-4 w-4 fill-white" aria-hidden />
            {genreIds.length === 0 ? "Ohne Genre-Filter starten" : "Los geht's"}
          </button>
        </div>
      </div>
    </div>
  );
}

function SectionHeading({ id, title, hint }: { id: string; title: string; hint: string }) {
  return (
    <div className="mb-4">
      <h2 id={id} className="text-lg font-semibold">
        {title}
      </h2>
      <p className="mt-0.5 text-sm text-subtle">{hint}</p>
    </div>
  );
}

function FilterSkeleton() {
  return (
    <div className="mx-auto max-w-3xl space-y-10" aria-busy>
      <div className="space-y-4">
        <div className="h-6 w-48 rounded-md skeleton" />
        <div className="grid grid-cols-3 gap-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-20 rounded-2xl skeleton" />
          ))}
        </div>
      </div>
      <div className="space-y-4">
        <div className="h-6 w-24 rounded-md skeleton" />
        <ChipRowSkeleton count={12} />
      </div>
    </div>
  );
}
