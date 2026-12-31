import Image from "next/image";

/**
 * Footer mit den erforderlichen Datenquellen-Hinweisen:
 * - TMDB: offizielles Logo (bewusst kleiner als die eigene Marke) + Pflichthinweis,
 *   dass die App die TMDB-API nutzt, aber nicht von TMDB unterstützt wird.
 * - Streaming-Verfügbarkeiten liefert TMDB in Kooperation mit JustWatch; das muss genannt werden.
 */
export function Footer() {
  return (
    <footer className="mt-16 border-t border-white/5">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-xs leading-relaxed text-subtle sm:px-6">
        <a
          href="https://www.themoviedb.org/"
          target="_blank"
          rel="noopener noreferrer"
          className="w-fit opacity-80 transition-opacity hover:opacity-100"
        >
          <Image
            src="/tmdb-logo.svg"
            alt="The Movie Database (TMDB)"
            width={123}
            height={16}
            unoptimized
          />
        </a>
        <p>
          Film- und Seriendaten von TMDB. Dieses Produkt verwendet die TMDB-API, wird aber nicht
          von TMDB unterstützt oder zertifiziert.
        </p>
        <p>
          Streaming-Verfügbarkeiten bereitgestellt von{" "}
          <a
            href="https://www.justwatch.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-muted underline-offset-2 hover:text-fg hover:underline"
          >
            JustWatch
          </a>
          . Angebote können sich jederzeit ändern. Alle Marken und Logos gehören ihren jeweiligen
          Inhabern.
        </p>
        <p className="text-subtle/70">WatchMatch · Your next watch is a match.</p>
      </div>
    </footer>
  );
}
