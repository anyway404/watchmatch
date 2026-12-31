# WatchMatch

**YOUR NEXT WATCH IS A MATCH.**

WatchMatch funktioniert wie Tinder, nur für Filme und Serien. Du wählst deine Streaming-Dienste und Genres, swipest durch passende Titel und sammelst Likes für den nächsten Filmabend. Angezeigt werden nur Titel, die in der Schweiz im regulären Abo bei einem deiner Dienste laufen.

## Schnellstart

Voraussetzung: Node.js 20.9 oder neuer.

```bash
npm install
cp .env.example .env.local   # danach den TMDB-Schlüssel eintragen
npm run dev                  # http://localhost:3000
```

### TMDB-Zugang

1. Ein Konto auf [themoviedb.org](https://www.themoviedb.org/) anlegen und unter **Einstellungen → API** einen Zugang beantragen.
2. In `.env.local` eintragen. Empfohlen ist der **API-Lesezugriffstoken** (lang, beginnt mit `eyJ…`). Der kurze **API-Schlüssel** funktioniert auch:
   ```env
   TMDB_API_KEY=eyJ...
   ```
3. Den Dev-Server neu starten.

Der Schlüssel wird nur auf dem Server gelesen und nie an den Browser ausgeliefert. Ohne Schlüssel zeigt die App eine Einrichtungshilfe statt abzustürzen. `.env.local` wird nicht eingecheckt. In `.env.example` gehört **kein** echter Schlüssel.

### Auf dem Handy testen

`npm run dev` gibt eine Network-Adresse aus. Wähle die WLAN-Adresse, zum Beispiel `http://192.168.1.124:3000`, nicht die eines virtuellen Adapters wie `172.x`. Den Zugriff aus privaten Netzen erlaubt `allowedDevOrigins` in `next.config.ts`.

## Skripte

| Befehl | Zweck |
| --- | --- |
| `npm run dev` | Entwicklungsserver |
| `npm run build` | Produktionsbuild (inklusive TypeScript-Prüfung) |
| `npm start` | Produktionsbuild starten |
| `npm run lint` | ESLint |

## Funktionen

- **Filme- und Serienmodus** (`/discover/movie`, `/discover/tv`) mit derselben Oberfläche
- **Genres** live von TMDB, getrennt für Filme und Serien, mehrere wählbar (ODER-Verknüpfung)
- **Streaming-Dienste** für die Schweiz: Netflix, Disney+ und Prime Video als Hauptanbieter, Apple TV+ und HBO Max als Alternativen. Mehrere Dienste werden per ODER verknüpft. Es zählen nur reguläre Abos (`flatrate`), Miete und Kauf nicht.
- **Swipen** per Touch, Maus, Buttons oder Pfeiltasten (← / →). Weitere Titel werden automatisch nachgeladen, Duplikate pro Session herausgefiltert.
- **Matches** (`/matches`) im localStorage, mit Filter nach Typ, Entfernen und Rückgängig. Die Verfügbarkeit wird beim Öffnen aufgefrischt.
- Die zuletzt gewählten Filter werden pro Modus gemerkt.

## Architektur

```
src/
├── app/
│   ├── page.tsx                    Startseite
│   ├── discover/{movie,tv}/        Swipe-Modi (dünne Seiten → DiscoverView)
│   ├── matches/                    Persönliche Matches
│   ├── api/tmdb/
│   │   ├── [type]/filters/         GET Genres + Streaming-Dienste (CH)
│   │   ├── [type]/discover/        GET Titel inklusive geprüfter Verfügbarkeit
│   │   └── availability/           GET aktuelle Verfügbarkeit gespeicherter Matches
│   ├── error.tsx, not-found.tsx    Fehlerseiten
│   └── icon.svg                    Favicon
├── components/                     UI (SwipeCard, SwipeDeck, MovieCard, ProviderSelector, …)
├── hooks/                          useFilterOptions, useDiscoverQueue, useMatches
├── lib/
│   ├── tmdb.ts                     TMDB-Anbindung (nur Server, gecacht)
│   ├── providers.ts                Zuordnung der fünf Dienste zur Live-Providerliste
│   ├── storage.ts                  localStorage-Store (Matches, Filter)
│   ├── api-client.ts               Typisierte Aufrufe der eigenen API-Routen
│   ├── images.ts                   TMDB-Bild-URLs
│   └── tmdb-image-loader.ts        next/image lädt direkt passende Größen vom TMDB-CDN
└── types/media.ts                  Gemeinsame Typen
```

### Wie die Streaming-Verfügbarkeit ermittelt wird

1. `GET /watch/providers/{type}?watch_region=CH` liefert die Anbieter, die es in der Schweiz gibt. Die fünf Dienste werden über ihre offiziellen TMDB-IDs und eine Namensregel erkannt. Auch Varianten wie „Netflix Standard with Ads“ zählen dazu. Ausgeschlossen sind Stores (z. B. „Apple TV Store“, „Amazon Video“), Channels und Gratis-Angebote. Ein Dienst, den TMDB in der Schweiz nicht führt, wird als „nicht verfügbar“ angezeigt.
2. `GET /discover/{type}` filtert mit `with_watch_providers` (IDs per `|` = ODER), `watch_region=CH` und `with_watch_monetization_types=flatrate` vor.
3. Danach wird jeder Treffer einzeln über `GET /{type}/{id}/watch/providers` geprüft. Angezeigt wird ein Titel nur, wenn er unter `results.CH.flatrate` bei mindestens einem gewählten Dienst steht. Discover und Watch-Providers sind getrennte Datenquellen, deshalb diese doppelte Prüfung.

Zwischengespeichert wird mit `"use cache"` und `cacheLife`: Genres wochenweise, Anbieterlisten täglich, Discover-Seiten und Verfügbarkeiten stündlich. Gecachte Funktionen geben Fehler als Wert (`{ ok: false, code }`) zurück und werfen sie nicht, weil Next.js geworfene Fehler im Produktionsbuild hinter einer Cache-Grenze unkenntlich macht. Fehlerergebnisse werden nur sekundenkurz gecacht.

## Rechtliches

- Film- und Seriendaten: [TMDB](https://www.themoviedb.org/). Im Footer stehen das offizielle Logo und der Hinweis, dass die App nicht von TMDB unterstützt wird.
- Streaming-Verfügbarkeiten: JustWatch (über TMDB), im Footer genannt. Die Daten stammen immer live aus der API und können sich jederzeit ändern.
- Logos von Streaming-Diensten erscheinen nur als Kennzeichnung der Verfügbarkeit, nie als Teil der WatchMatch-Marke.

## Team-Modus (Supabase) – in Arbeit

Gemeinsam swipen: Wer eine Session erstellt, legt Modus und Filter fest und teilt einen Einladungslink. Ein Titel ist ein **gemeinsames Match**, wenn **alle** Teilnehmer ihn geliked haben. Teilnehmer melden sich anonym an (Supabase Anonymous Sign-in) und geben nur einen Anzeigenamen ein.

### Einrichtung

1. Auf [supabase.com](https://supabase.com/) ein kostenloses Projekt anlegen (Region z. B. Central EU / Frankfurt).
2. **Authentication → Sign In / Providers**: „Allow anonymous sign-ins“ aktivieren.
3. **SQL Editor**: Inhalt von `supabase/migrations/20261231000000_team_mode.sql` einfügen und ausführen.
4. **Project Settings → API Keys**: Project URL und **Publishable Key** (`sb_publishable_…`) in `.env.local` eintragen:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://<projekt>.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
   ```
   Niemals den Secret Key (`sb_secret_…`) verwenden.
5. Dev-Server neu starten und `/team` öffnen. Die Einrichtungsprüfung testet Zugangsdaten, anonyme Anmeldung, Schema und Realtime live und nennt bei Problemen den nächsten Schritt.

### Datenmodell und Sicherheit

| Tabelle | Inhalt |
| --- | --- |
| `team_sessions` | Einladungscode (8 Zeichen), Modus, Filter-IDs und -Namen, Ersteller |
| `team_participants` | Teilnehmer (anonyme User-ID + Anzeigename), max. 12 pro Session |
| `team_swipes` | Like/Nope pro Teilnehmer und Titel, bei Likes mit Titel-Momentaufnahme |

- Row Level Security auf allen Tabellen: Man liest nur Sessions, in denen man Teilnehmer ist, und schreibt nur eigene Swipes.
- Erstellen, Vorschau und Beitreten laufen über geprüfte Datenbankfunktionen (`create_team_session`, `get_team_session_preview`, `join_team_session`).
- Teilnehmer und Swipes werden über Supabase Realtime live verteilt. RLS gilt auch für Realtime.
- Optionale Aufräum-Abfragen für alte anonyme Nutzer und Sessions stehen am Ende des SQL-Skripts.
