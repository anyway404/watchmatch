-- =====================================================================
-- WatchMatch – Team-Modus
--
-- Einmalig im Supabase-Dashboard unter "SQL Editor" ausführen.
-- Das Skript ist idempotent formuliert, wo es möglich ist, sollte aber nur
-- auf einem frischen Projekt laufen.
--
-- Modell:
--   team_sessions      eine Gruppe mit festen Filtern (vom Ersteller gewählt)
--   team_participants  wer mitmacht (anonyme Supabase-Nutzer + Anzeigename)
--   team_swipes        Like/Nope pro Teilnehmer und Titel
--
-- Ein gemeinsames Match = ein Titel, den ALLE aktuellen Teilnehmer geliked haben.
--
-- Sicherheit:
--   * RLS auf allen Tabellen: Man sieht nur Sessions, in denen man selbst Teilnehmer ist.
--   * Sessions erstellen/beitreten nur über die Funktionen unten (geprüft, security definer).
--   * Swipes schreiben nur für sich selbst und nur in eigenen Sessions.
-- =====================================================================

create schema if not exists private;

-- ---------------------------------------------------------------------
-- Tabellen
-- ---------------------------------------------------------------------

create table if not exists public.team_sessions (
  id              uuid primary key default gen_random_uuid(),
  code            text not null unique check (code ~ '^[A-HJ-NP-Z2-9]{8}$'),
  media_type      text not null check (media_type in ('movie', 'tv')),
  genre_ids       int[] not null default '{}' check (cardinality(genre_ids) <= 20),
  provider_ids    int[] not null default '{}' check (cardinality(provider_ids) <= 20),
  -- Anzeigenamen der Filter, damit Eingeladene sehen, worauf sie sich einlassen
  genre_names     text[] not null default '{}' check (cardinality(genre_names) <= 20),
  provider_names  text[] not null default '{}' check (cardinality(provider_names) <= 10),
  created_by      uuid not null references auth.users (id) on delete cascade,
  created_at      timestamptz not null default now()
);

create table if not exists public.team_participants (
  session_id    uuid not null references public.team_sessions (id) on delete cascade,
  user_id       uuid not null references auth.users (id) on delete cascade,
  display_name  text not null check (char_length(btrim(display_name)) between 1 and 30),
  joined_at     timestamptz not null default now(),
  primary key (session_id, user_id)
);

create table if not exists public.team_swipes (
  session_id  uuid not null,
  user_id     uuid not null default auth.uid(),
  media_key   text not null check (media_key ~ '^(movie|tv)-[0-9]{1,10}$'),
  liked       boolean not null,
  -- Momentaufnahme des Titels (Poster, Titel, …) für die Match-Anzeige; nur bei Likes
  media       jsonb check (media is null or pg_column_size(media) < 16000),
  created_at  timestamptz not null default now(),
  primary key (session_id, user_id, media_key),
  -- Wer die Session verlässt, nimmt seine Swipes mit
  foreign key (session_id, user_id)
    references public.team_participants (session_id, user_id) on delete cascade
);

create index if not exists team_swipes_likes_idx
  on public.team_swipes (session_id, media_key) where liked;

-- ---------------------------------------------------------------------
-- Hilfsfunktion für RLS (security definer verhindert rekursive Policies)
-- ---------------------------------------------------------------------

create or replace function private.is_session_member(p_session_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.team_participants p
    where p.session_id = p_session_id
      and p.user_id = (select auth.uid())
  );
$$;

grant usage on schema private to authenticated;
grant execute on function private.is_session_member(uuid) to authenticated;

-- ---------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------

alter table public.team_sessions     enable row level security;
alter table public.team_participants enable row level security;
alter table public.team_swipes       enable row level security;

-- Ohne Anmeldung (Rolle anon) gibt es keinen Zugriff
revoke all on public.team_sessions, public.team_participants, public.team_swipes from anon;
grant select on public.team_sessions to authenticated;
grant select, update (display_name), delete on public.team_participants to authenticated;
grant select, insert, update (liked, media, created_at) on public.team_swipes to authenticated;

drop policy if exists "Mitglieder lesen ihre Session" on public.team_sessions;
create policy "Mitglieder lesen ihre Session" on public.team_sessions
  for select to authenticated
  using ((select private.is_session_member(id)));

drop policy if exists "Mitglieder lesen Teilnehmer" on public.team_participants;
create policy "Mitglieder lesen Teilnehmer" on public.team_participants
  for select to authenticated
  using ((select private.is_session_member(session_id)));

drop policy if exists "Eigenen Namen ändern" on public.team_participants;
create policy "Eigenen Namen ändern" on public.team_participants
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists "Session verlassen" on public.team_participants;
create policy "Session verlassen" on public.team_participants
  for delete to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "Mitglieder lesen Swipes" on public.team_swipes;
create policy "Mitglieder lesen Swipes" on public.team_swipes
  for select to authenticated
  using ((select private.is_session_member(session_id)));

drop policy if exists "Eigene Swipes anlegen" on public.team_swipes;
create policy "Eigene Swipes anlegen" on public.team_swipes
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and (select private.is_session_member(session_id))
  );

drop policy if exists "Eigene Swipes ändern" on public.team_swipes;
create policy "Eigene Swipes ändern" on public.team_swipes
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------
-- Funktionen (RPC): Session erstellen, Vorschau, beitreten
-- ---------------------------------------------------------------------

create or replace function public.create_team_session(
  p_display_name   text,
  p_media_type     text,
  p_genre_ids      int[] default '{}',
  p_provider_ids   int[] default '{}',
  p_genre_names    text[] default '{}',
  p_provider_names text[] default '{}'
)
returns public.team_sessions
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user     uuid := (select auth.uid());
  v_alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; -- ohne 0/O/1/I
  v_code     text;
  v_session  public.team_sessions;
begin
  if v_user is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;

  -- Eindeutigen Einladungscode erzeugen (bei Kollision erneut versuchen).
  -- Zufall aus gen_random_uuid() ist kryptografisch sicher; 256 % 32 = 0 → keine Verzerrung.
  loop
    select string_agg(substr(v_alphabet, 1 + (get_byte(b.bytes, i) % 32), 1), '' order by i)
      into v_code
      from (select uuid_send(gen_random_uuid()) as bytes) b, generate_series(0, 7) as i;
    begin
      insert into public.team_sessions
        (code, media_type, genre_ids, provider_ids, genre_names, provider_names, created_by)
      values
        (v_code, p_media_type, coalesce(p_genre_ids, '{}'), coalesce(p_provider_ids, '{}'),
         coalesce(p_genre_names, '{}'), coalesce(p_provider_names, '{}'), v_user)
      returning * into v_session;
      exit;
    exception when unique_violation then
      -- nächster Versuch
    end;
  end loop;

  insert into public.team_participants (session_id, user_id, display_name)
  values (v_session.id, v_user, btrim(p_display_name));

  return v_session;
end;
$$;

-- Vorschau für die Beitrittsseite: was erwartet mich, wer ist schon dabei?
-- Gibt keine Teilnehmernamen preis, nur die Anzahl und den Namen des Erstellers.
create or replace function public.get_team_session_preview(p_code text)
returns table (
  media_type       text,
  genre_names      text[],
  provider_names   text[],
  host_name        text,
  participant_count int
)
language sql
stable
security definer
set search_path = ''
as $$
  select s.media_type, s.genre_names, s.provider_names,
         (select p.display_name from public.team_participants p
           where p.session_id = s.id and p.user_id = s.created_by),
         (select count(*)::int from public.team_participants p where p.session_id = s.id)
  from public.team_sessions s
  where s.code = upper(btrim(p_code))
    and (select auth.uid()) is not null;
$$;

create or replace function public.join_team_session(p_code text, p_display_name text)
returns public.team_sessions
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user    uuid := (select auth.uid());
  v_session public.team_sessions;
  v_count   int;
begin
  if v_user is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;

  select * into v_session from public.team_sessions where code = upper(btrim(p_code));
  if not found then
    raise exception 'session_not_found' using errcode = 'P0002';
  end if;

  select count(*) into v_count from public.team_participants
   where session_id = v_session.id and user_id <> v_user;
  if v_count >= 12 then
    raise exception 'session_full' using errcode = 'P0001';
  end if;

  insert into public.team_participants (session_id, user_id, display_name)
  values (v_session.id, v_user, btrim(p_display_name))
  on conflict (session_id, user_id) do update set display_name = excluded.display_name;

  return v_session;
end;
$$;

revoke execute on function public.create_team_session(text, text, int[], int[], text[], text[]) from public, anon;
revoke execute on function public.get_team_session_preview(text) from public, anon;
revoke execute on function public.join_team_session(text, text) from public, anon;
grant execute on function public.create_team_session(text, text, int[], int[], text[], text[]) to authenticated;
grant execute on function public.get_team_session_preview(text) to authenticated;
grant execute on function public.join_team_session(text, text) to authenticated;

-- ---------------------------------------------------------------------
-- Realtime: Teilnehmer und Swipes live an alle Mitglieder verteilen
-- (RLS gilt auch für Realtime: man erhält nur Zeilen der eigenen Sessions)
-- ---------------------------------------------------------------------

alter table public.team_participants replica identity full;
alter table public.team_swipes       replica identity full;

do $$
begin
  if not exists (select 1 from pg_publication_tables
                 where pubname = 'supabase_realtime' and tablename = 'team_participants') then
    alter publication supabase_realtime add table public.team_participants;
  end if;
  if not exists (select 1 from pg_publication_tables
                 where pubname = 'supabase_realtime' and tablename = 'team_swipes') then
    alter publication supabase_realtime add table public.team_swipes;
  end if;
end $$;

-- ---------------------------------------------------------------------
-- Optional: Aufräumen (z. B. als wöchentlicher Cron-Job unter Database → Cron)
-- Supabase löscht anonyme Nutzer nicht automatisch.
-- ---------------------------------------------------------------------
-- delete from auth.users where is_anonymous is true and created_at < now() - interval '30 days';
-- delete from public.team_sessions where created_at < now() - interval '30 days';
