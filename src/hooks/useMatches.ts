"use client";

import { useSyncExternalStore } from "react";
import {
  getMatchesSnapshot,
  getServerMatchesSnapshot,
  subscribeMatches,
  type StoredMatch,
} from "@/lib/storage";

/**
 * Gespeicherte Matches, live synchron über alle Komponenten und Tabs.
 * `null` bedeutet: noch nicht aus dem localStorage gelesen (Server-Render / Hydrierung).
 */
export function useMatches(): StoredMatch[] | null {
  return useSyncExternalStore(subscribeMatches, getMatchesSnapshot, getServerMatchesSnapshot);
}
