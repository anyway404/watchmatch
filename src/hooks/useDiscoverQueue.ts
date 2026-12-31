"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ApiClientError, fetchDiscoverPage } from "@/lib/api-client";
import type { DiscoverFilters, MediaItem, MediaType } from "@/types/media";

/** Ab so wenigen Karten in der Warteschlange wird die nächste Seite geladen. */
const PREFETCH_AT = 6;
/** Liefert eine Seite nach der Duplikatfilterung nichts Neues, werden bis zu so viele Seiten am Stück probiert. */
const MAX_PAGES_PER_LOAD = 3;

type QueueState = {
  items: MediaItem[];
  nextPage: number;
  totalPages: number | null;
  totalResults: number | null;
  exhausted: boolean;
  error: ApiClientError | null;
};

const INITIAL: QueueState = {
  items: [],
  nextPage: 1,
  totalPages: null,
  totalResults: null,
  exhausted: false,
  error: null,
};

/**
 * Warteschlange für eine Swipe-Session.
 *
 * - lädt Discover-Seiten automatisch nach, sobald die Warteschlange kurz wird
 * - verhindert doppelte Titel innerhalb der Session (auch über Seiten hinweg)
 * - `excludeKeys`: Titel, die nie erscheinen sollen (z. B. bereits gematchte)
 *
 * Für neue Filter wird die Komponente mit neuem `key` neu gemountet – dadurch
 * startet eine frische Session ohne Reset-Logik.
 */
export function useDiscoverQueue(
  mediaType: MediaType,
  filters: DiscoverFilters,
  excludeKeys?: ReadonlySet<string>,
) {
  const [state, setState] = useState<QueueState>(INITIAL);
  const seen = useRef(new Set<string>(excludeKeys));

  const needsMore = !state.error && !state.exhausted && state.items.length < PREFETCH_AT;
  const { nextPage, totalPages } = state;

  /*
   * Jeder Effektlauf besitzt seine eigene Anfrage und bricht sie im Cleanup ab.
   * Wichtig für React Strict Mode (Dev), Activity/Navigation und Filterwechsel:
   * Der Effekt wird dann erneut ausgeführt und startet die Anfrage sauber neu –
   * es gibt keine "läuft gerade"-Sperre, die hängen bleiben könnte.
   * Während eine Anfrage läuft, ändern sich die Abhängigkeiten nicht (Swipen verkürzt
   * nur die Warteschlange, `needsMore` bleibt true), daher kein unnötiger Abbruch.
   */
  useEffect(() => {
    if (!needsMore) return;
    const controller = new AbortController();

    (async () => {
      let page = nextPage;
      let pages = totalPages;
      let results: number | null = null;
      const fresh: MediaItem[] = [];
      const freshKeys = new Set<string>();

      try {
        for (
          let i = 0;
          i < MAX_PAGES_PER_LOAD && fresh.length === 0 && (pages === null || page <= pages);
          i++
        ) {
          const res = await fetchDiscoverPage(mediaType, filters, page, controller.signal);
          pages = res.totalPages;
          results = res.totalResults;
          page += 1;
          for (const item of res.items) {
            if (seen.current.has(item.key) || freshKeys.has(item.key)) continue;
            freshKeys.add(item.key);
            fresh.push(item);
          }
        }

        if (controller.signal.aborted) return;
        // Erst nach erfolgreichem Laden als "gesehen" markieren – abgebrochene
        // Anfragen dürfen keine Titel verschlucken.
        freshKeys.forEach((key) => seen.current.add(key));
        setState((s) => ({
          ...s,
          items: [...s.items, ...fresh],
          nextPage: page,
          totalPages: pages,
          totalResults: results ?? s.totalResults,
          // Keine neuen Titel mehr gefunden oder letzte Seite erreicht → nichts mehr nachladen
          exhausted: fresh.length === 0 || (pages !== null && page > pages),
        }));
      } catch (err) {
        if (controller.signal.aborted) return;
        setState((s) => ({
          ...s,
          error:
            err instanceof ApiClientError
              ? err
              : new ApiClientError("unknown", "Unerwarteter Fehler beim Laden der Titel."),
        }));
      }
    })();

    return () => controller.abort();
  }, [needsMore, nextPage, totalPages, mediaType, filters]);

  /** Entfernt die oberste Karte (nach Like/Dislike) und liefert sie zurück. */
  const advance = useCallback(() => {
    setState((s) => ({ ...s, items: s.items.slice(1) }));
  }, []);

  const retry = useCallback(() => setState((s) => ({ ...s, error: null })), []);

  return {
    current: state.items[0] ?? null,
    upcoming: state.items.slice(1, 3),
    queueLength: state.items.length,
    totalResults: state.totalResults,
    isInitialLoading: state.items.length === 0 && !state.error && !state.exhausted,
    isEmpty: state.items.length === 0 && state.exhausted,
    error: state.error,
    advance,
    retry,
  };
}
