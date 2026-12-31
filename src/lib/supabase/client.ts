"use client";

import { createClient, type SupabaseClient, type User } from "@supabase/supabase-js";

/**
 * Supabase-Client für den Browser (nur Team-Modus).
 *
 * Verwendet den Publishable Key (`sb_publishable_…`). Er ist laut Supabase dafür
 * gedacht, im Browser ausgeliefert zu werden; der Schutz der Daten erfolgt über
 * Row Level Security in der Datenbank (siehe supabase/migrations).
 *
 * Die TMDB-Anbindung bleibt davon unberührt und läuft weiterhin nur auf dem Server.
 */

// Wichtig: direkte Zugriffe auf process.env.NEXT_PUBLIC_*, damit Next.js die Werte beim Build einsetzt
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ?? "";

export const isSupabaseConfigured = SUPABASE_URL !== "" && SUPABASE_KEY !== "";

let client: SupabaseClient | null = null;

/** Liefert den Client oder `null`, wenn Supabase (noch) nicht konfiguriert ist. */
export function getSupabase(): SupabaseClient | null {
  if (!isSupabaseConfigured) return null;
  client ??= createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
  });
  return client;
}

/**
 * Stellt sicher, dass das Gerät angemeldet ist – bei Bedarf anonym.
 * Die anonyme Identität bleibt im Browser gespeichert, damit man nach einem
 * Reload weiterhin derselbe Teilnehmer ist.
 */
export async function ensureAnonymousUser(supabase: SupabaseClient): Promise<User> {
  const { data } = await supabase.auth.getSession();
  if (data.session?.user) return data.session.user;

  const { data: signIn, error } = await supabase.auth.signInAnonymously();
  if (error || !signIn.user) throw error ?? new Error("Anonyme Anmeldung fehlgeschlagen");
  return signIn.user;
}
