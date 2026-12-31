import Link from "next/link";

type LogoProps = {
  className?: string;
  /** Größe der Wortmarke; die Bildmarke skaliert mit. */
  size?: "sm" | "lg";
};

/**
 * Eigene WatchMatch-Wortmarke: zwei überlappende Karten (Swipe-Metapher)
 * plus Schriftzug. Bewusst ohne Anlehnung an Logos von Streaming-Diensten.
 */
export function Logo({ className = "", size = "sm" }: LogoProps) {
  const text = size === "lg" ? "text-5xl sm:text-6xl" : "text-[1.7rem]";
  const mark = size === "lg" ? "h-11 w-11" : "h-7 w-7";

  return (
    <Link
      href="/"
      aria-label="WatchMatch – zur Startseite"
      className={`group inline-flex items-center gap-2.5 ${className}`}
    >
      <span className={`relative ${mark} shrink-0`} aria-hidden>
        <span className="absolute inset-0 -rotate-12 rounded-[30%] bg-surface-3 transition-transform duration-300 group-hover:-rotate-[18deg]" />
        <span className="absolute inset-0 rotate-6 rounded-[30%] bg-brand shadow-glow transition-transform duration-300 group-hover:rotate-12" />
        <svg
          viewBox="0 0 24 24"
          className="absolute inset-0 m-auto h-1/2 w-1/2 rotate-6 fill-white transition-transform duration-300 group-hover:rotate-12"
        >
          <path d="M12 20.5s-7.5-4.6-7.5-10A4.5 4.5 0 0 1 12 7.6a4.5 4.5 0 0 1 7.5 2.9c0 5.4-7.5 10-7.5 10Z" />
        </svg>
      </span>
      <span className={`font-display leading-none tracking-wide ${text}`}>
        WATCH<span className="text-brand">MATCH</span>
      </span>
    </Link>
  );
}
