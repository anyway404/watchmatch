"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Clapperboard, HeartCrack, RotateCcw, Tv } from "lucide-react";
import { useMatches } from "@/hooks/useMatches";
import { fetchAvailability } from "@/lib/api-client";
import {
  removeMatch,
  restoreMatch,
  updateMatchProviders,
  type StoredMatch,
} from "@/lib/storage";
import type { MediaType } from "@/types/media";
import { EmptyState } from "./EmptyState";
import { MatchGridSkeleton } from "./LoadingState";
import { MatchCard } from "./MatchCard";

type Tab = "all" | MediaType;
const TABS: { value: Tab; label: string }[] = [
  { value: "all", label: "Alle" },
  { value: "movie", label: "Filme" },
  { value: "tv", label: "Serien" },
];

const UNDO_MS = 6000;
const AVAILABILITY_BATCH = 60;

type RefreshState = "pending" | "done" | "failed";

/** Persönliche Matches aus dem localStorage – mit Filter, Entfernen und Rückgängig. */
export function MatchesView() {
  const matches = useMatches();
  const [tab, setTab] = useState<Tab>("all");
  const [removed, setRemoved] = useState<StoredMatch | null>(null);
  const refresh = useAvailabilityRefresh(matches);

  // "Rückgängig"-Hinweis nach einiger Zeit ausblenden
  useEffect(() => {
    if (!removed) return;
    const timer = window.setTimeout(() => setRemoved(null), UNDO_MS);
    return () => window.clearTimeout(timer);
  }, [removed]);

  if (matches === null) return <MatchGridSkeleton />;

  if (matches.length === 0) {
    return (
      <>
        <EmptyState
          icon={HeartCrack}
          title="Noch keine Matches"
          description="Swipe ein paar Titel nach rechts – sie erscheinen dann automatisch hier."
          actions={
            <>
              <Link
                href="/discover/movie"
                className="inline-flex items-center gap-2 rounded-full bg-brand px-5 py-2.5 text-sm font-semibold transition-colors hover:bg-brand-hover"
              >
                <Clapperboard className="h-4 w-4" aria-hidden />
                Filme entdecken
              </Link>
              <Link
                href="/discover/tv"
                className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-surface-2 px-5 py-2.5 text-sm font-semibold transition-colors hover:bg-surface-3"
              >
                <Tv className="h-4 w-4" aria-hidden />
                Serien entdecken
              </Link>
            </>
          }
        />
        <UndoToast removed={removed} onUndo={() => undo(removed, setRemoved)} />
      </>
    );
  }

  const counts = {
    all: matches.length,
    movie: matches.filter((m) => m.mediaType === "movie").length,
    tv: matches.filter((m) => m.mediaType === "tv").length,
  };
  const visible = tab === "all" ? matches : matches.filter((m) => m.mediaType === tab);

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label="Nach Typ filtern" className="flex gap-2">
          {TABS.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              aria-pressed={tab === value}
              onClick={() => setTab(value)}
              className={`rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                tab === value
                  ? "bg-fg text-ink"
                  : "bg-surface-2 text-muted hover:bg-surface-3 hover:text-fg"
              }`}
            >
              {label} <span className="opacity-60">{counts[value]}</span>
            </button>
          ))}
        </div>
        <p className="text-xs text-subtle" aria-live="polite">
          {refresh === "pending" && "Streaming-Verfügbarkeit (CH) wird aktualisiert …"}
          {refresh === "done" && "Streaming-Verfügbarkeit (CH): aktuell"}
          {refresh === "failed" && "Verfügbarkeit konnte nicht aktualisiert werden – letzter bekannter Stand"}
        </p>
      </div>

      {visible.length > 0 ? (
        <ul className="mt-6 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {visible.map((match) => (
            <li key={match.key}>
              <MatchCard
                match={match}
                onRemove={(m) => {
                  removeMatch(m.key);
                  setRemoved(m);
                }}
              />
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          icon={tab === "movie" ? Clapperboard : Tv}
          title={`Noch keine ${tab === "movie" ? "Filme" : "Serien"} gematcht`}
          description="Wechsle den Filter oder entdecke neue Titel."
          actions={
            <Link
              href={`/discover/${tab}`}
              className="rounded-full bg-brand px-5 py-2.5 text-sm font-semibold transition-colors hover:bg-brand-hover"
            >
              {tab === "movie" ? "Filme" : "Serien"} entdecken
            </Link>
          }
        />
      )}

      <UndoToast removed={removed} onUndo={() => undo(removed, setRemoved)} />
    </>
  );
}

function undo(removed: StoredMatch | null, setRemoved: (m: StoredMatch | null) => void) {
  if (removed) restoreMatch(removed);
  setRemoved(null);
}

function UndoToast({ removed, onUndo }: { removed: StoredMatch | null; onUndo: () => void }) {
  if (!removed) return null;
  return (
    <div
      role="status"
      className="fixed inset-x-4 bottom-5 z-50 mx-auto flex max-w-md items-center gap-3 rounded-2xl border border-white/10 bg-surface-2/95 py-3 pr-3 pl-5 shadow-card backdrop-blur-xl animate-fade-up"
    >
      <p className="min-w-0 flex-1 truncate text-sm">
        <span className="font-semibold">{removed.title}</span>
        <span className="text-muted"> entfernt</span>
      </p>
      <button
        type="button"
        onClick={onUndo}
        className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-fg px-4 py-2 text-sm font-semibold text-ink transition-transform active:scale-95"
      >
        <RotateCcw className="h-3.5 w-3.5" aria-hidden />
        Rückgängig
      </button>
    </div>
  );
}

/**
 * Frischt beim Öffnen der Seite einmalig die Abo-Verfügbarkeit aller Matches auf –
 * Streaming-Angebote ändern sich, gespeichert ist nur der Stand zum Like-Zeitpunkt.
 */
function useAvailabilityRefresh(matches: StoredMatch[] | null): RefreshState | null {
  const [state, setState] = useState<RefreshState | null>(null);
  const started = useRef(false);
  const hasMatches = !!matches && matches.length > 0;

  useEffect(() => {
    if (!hasMatches || started.current || !matches) return;
    started.current = true;
    const controller = new AbortController();
    const keys = matches.map((m) => m.key);
    const batches: string[][] = [];
    for (let i = 0; i < keys.length; i += AVAILABILITY_BATCH) {
      batches.push(keys.slice(i, i + AVAILABILITY_BATCH));
    }

    let finished = false;

    Promise.all(batches.map((batch) => fetchAvailability(batch, controller.signal)))
      .then((responses) => {
        finished = true;
        updateMatchProviders(Object.assign({}, ...responses.map((r) => r.results)));
        setState("done");
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        finished = true;
        setState("failed");
      });

    return () => {
      if (finished) return;
      // Abgebrochen (Strict Mode, Navigation, Liste geändert) → beim nächsten Lauf neu starten
      started.current = false;
      controller.abort();
    };
  }, [hasMatches, matches]);

  if (!hasMatches) return null;
  return state ?? "pending";
}
