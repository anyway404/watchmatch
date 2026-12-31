import type { MediaItem, MediaType } from "./media";

/** Zeilen der Supabase-Tabellen (siehe supabase/migrations/…_team_mode.sql). */
export type TeamSession = {
  id: string;
  code: string;
  media_type: MediaType;
  genre_ids: number[];
  provider_ids: number[];
  genre_names: string[];
  provider_names: string[];
  created_by: string;
  created_at: string;
};

export type TeamParticipant = {
  session_id: string;
  user_id: string;
  display_name: string;
  joined_at: string;
};

export type TeamSwipe = {
  session_id: string;
  user_id: string;
  media_key: string;
  liked: boolean;
  /** Momentaufnahme des Titels, nur bei Likes gespeichert. */
  media: MediaItem | null;
  created_at: string;
};

export type TeamSessionPreview = {
  media_type: MediaType;
  genre_names: string[];
  provider_names: string[];
  host_name: string | null;
  participant_count: number;
};

/** Länge und Alphabet der Einladungscodes (ohne 0/O/1/I) – identisch zur Datenbank. */
export const INVITE_CODE_PATTERN = /^[A-HJ-NP-Z2-9]{8}$/;
