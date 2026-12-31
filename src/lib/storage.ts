import {
  isMediaType,
  type MediaItem,
  type MediaType,
  type ProviderKey,
  type StreamingProvider,
} from "@/types/media";

/**
 * Persistente Matches im localStorage.
 *
 * Kleiner externer Store für `useSyncExternalStore`: eine gecachte, referenzstabile
 * Liste, Benachrichtigung aller Abonnenten bei Änderungen und Synchronisation
 * zwischen Browser-Tabs über das `storage`-Event.
 *
 * Später (Team-Modus) kann diese Schicht durch Supabase ersetzt oder ergänzt
 * werden, ohne dass Komponenten sich ändern müssen.
 */

export type StoredMatch = MediaItem & {
  /** ISO-Zeitpunkt des Likes. */
  likedAt: string;
};

const STORAGE_KEY = "watchmatch:matches:v1";
const EMPTY: StoredMatch[] = [];

let cache: StoredMatch[] | null = null;
const listeners = new Set<() => void>();

function isStoredMatch(value: unknown): value is StoredMatch {
  if (!value || typeof value !== "object") return false;
  const v = value as Partial<StoredMatch>;
  return (
    typeof v.key === "string" &&
    typeof v.id === "number" &&
    isMediaType(v.mediaType) &&
    typeof v.title === "string" &&
    typeof v.likedAt === "string" &&
    Array.isArray(v.providers) &&
    Array.isArray(v.genres)
  );
}

function read(): StoredMatch[] {
  if (cache) return cache;
  if (typeof window === "undefined") return EMPTY;
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "[]");
    // Beschädigte oder veraltete Einträge verwerfen statt abzustürzen; Duplikate entfernen
    const seen = new Set<string>();
    cache = (Array.isArray(parsed) ? parsed : [])
      .filter(isStoredMatch)
      .filter((m) => !seen.has(m.key) && seen.add(m.key));
  } catch {
    cache = [];
  }
  return cache;
}

function write(next: StoredMatch[]) {
  cache = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch (err) {
    // z. B. privater Modus oder Speicher voll – die Sitzung funktioniert trotzdem weiter
    console.warn("[watchmatch] Matches konnten nicht gespeichert werden:", err);
  }
  listeners.forEach((listener) => listener());
}

function onStorage(e: StorageEvent) {
  if (e.key !== STORAGE_KEY && e.key !== null) return;
  cache = null; // in einem anderen Tab geändert → neu einlesen
  listeners.forEach((listener) => listener());
}

/* ---------- API für useSyncExternalStore ---------- */

export function subscribeMatches(listener: () => void): () => void {
  if (listeners.size === 0) window.addEventListener("storage", onStorage);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener("storage", onStorage);
  };
}

export const getMatchesSnapshot = read;

/** Auf dem Server (und beim Hydrieren) gibt es noch keine Matches → `null` = "lädt". */
export function getServerMatchesSnapshot(): StoredMatch[] | null {
  return null;
}

/* ---------- Mutationen ---------- */

/** Speichert einen Like. Bereits vorhandene Titel werden nicht doppelt gespeichert. */
export function addMatch(item: MediaItem, likedAt = new Date().toISOString()) {
  const current = read();
  if (current.some((m) => m.key === item.key)) return;
  write([{ ...item, likedAt }, ...current]);
}

/** Stellt einen entfernten Match an seiner ursprünglichen Position (nach Like-Zeit) wieder her. */
export function restoreMatch(match: StoredMatch) {
  const current = read();
  if (current.some((m) => m.key === match.key)) return;
  write([...current, match].sort((a, b) => b.likedAt.localeCompare(a.likedAt)));
}

export function removeMatch(key: string) {
  const current = read();
  if (!current.some((m) => m.key === key)) return;
  write(current.filter((m) => m.key !== key));
}

/** Aktualisiert die Streaming-Anbieter gespeicherter Matches mit frischen API-Daten. */
export function updateMatchProviders(
  updates: Record<string, { providers: StreamingProvider[]; watchLink: string | null }>,
) {
  let changed = false;
  const next = read().map((m) => {
    const update = updates[m.key];
    if (!update) return m;
    const same =
      m.watchLink === update.watchLink &&
      m.providers.map((p) => p.id).join() === update.providers.map((p) => p.id).join();
    if (same) return m;
    changed = true;
    return { ...m, providers: update.providers, watchLink: update.watchLink };
  });
  if (changed) write(next);
}

/** Schlüssel aller gespeicherten Matches (z. B. um sie beim Swipen auszublenden). */
export function getMatchKeys(): Set<string> {
  return new Set(read().map((m) => m.key));
}

/* ---------- Zuletzt gewählte Filter (pro Modus) ---------- */

export type FilterPrefs = { genreIds: number[]; providerKeys: ProviderKey[] };

const PROVIDER_KEYS: readonly ProviderKey[] = ["netflix", "disney", "prime", "apple", "hbo"];
const filterKey = (mediaType: MediaType) => `watchmatch:filters:v1:${mediaType}`;

/** Liest die zuletzt verwendeten Filter. Ungültige Werte werden verworfen. */
export function loadFilterPrefs(mediaType: MediaType): FilterPrefs {
  const empty: FilterPrefs = { genreIds: [], providerKeys: [] };
  if (typeof window === "undefined") return empty;
  try {
    const raw = JSON.parse(window.localStorage.getItem(filterKey(mediaType)) ?? "null") as
      | Partial<FilterPrefs>
      | null;
    if (!raw || typeof raw !== "object") return empty;
    return {
      genreIds: Array.isArray(raw.genreIds)
        ? raw.genreIds.filter((id): id is number => Number.isInteger(id))
        : [],
      providerKeys: Array.isArray(raw.providerKeys)
        ? raw.providerKeys.filter((k): k is ProviderKey => PROVIDER_KEYS.includes(k))
        : [],
    };
  } catch {
    return empty;
  }
}

export function saveFilterPrefs(mediaType: MediaType, prefs: FilterPrefs) {
  try {
    window.localStorage.setItem(filterKey(mediaType), JSON.stringify(prefs));
  } catch {
    /* nicht kritisch */
  }
}
