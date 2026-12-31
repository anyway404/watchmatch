import { Heart, SlidersHorizontal, Sparkles, X } from "lucide-react";
import { ModeCard } from "@/components/ModeCard";

const STEPS = [
  {
    icon: SlidersHorizontal,
    title: "Filter setzen",
    text: "Genres und deine Streaming-Dienste wählen – Netflix, Disney+, Prime Video und mehr.",
  },
  {
    icon: Sparkles,
    title: "Swipen",
    text: "Rechts für Like, links für Nope. Eine Karte, eine Entscheidung, kein Scroll-Marathon.",
  },
  {
    icon: Heart,
    title: "Matchen",
    text: "Alle Likes landen in deinen Matches – bereit für den nächsten Filmabend.",
  },
];

export default function HomePage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
      {/* Hero */}
      <section className="grid items-center gap-10 pt-10 pb-12 sm:pt-16 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16 lg:pt-24 lg:pb-20">
        <div className="animate-fade-up">
          <p className="inline-flex items-center gap-2 rounded-full border border-brand/30 bg-brand-soft px-3 py-1 text-xs font-semibold tracking-wider text-brand uppercase">
            <span className="h-1.5 w-1.5 rounded-full bg-brand" aria-hidden />
            Filme &amp; Serien · Schweiz
          </p>
          <h1 className="mt-5 font-display text-[3.6rem] leading-[0.9] tracking-wide sm:text-7xl lg:text-8xl">
            Your next watch
            <br />
            is a <span className="text-brand">match.</span>
          </h1>
          <p className="mt-6 max-w-lg text-base leading-relaxed text-muted sm:text-lg">
            Schluss mit endlosem Scrollen. WatchMatch zeigt dir Titel, die bei deinen
            Streaming-Diensten laufen – du swipest, wir merken uns deine Favoriten.
          </p>
        </div>

        <HeroCardStack />
      </section>

      {/* Modus-Auswahl */}
      <section aria-labelledby="mode-heading" className="pb-16">
        <h2 id="mode-heading" className="sr-only">
          Modus wählen
        </h2>
        <div className="grid gap-4 sm:gap-6 md:grid-cols-2">
          <ModeCard mediaType="movie" />
          <ModeCard mediaType="tv" />
        </div>
      </section>

      {/* So funktioniert's */}
      <section aria-labelledby="how-heading" className="pb-8">
        <h2
          id="how-heading"
          className="text-xs font-semibold tracking-[0.2em] text-subtle uppercase"
        >
          So funktioniert&apos;s
        </h2>
        <ol className="mt-6 grid gap-4 sm:grid-cols-3">
          {STEPS.map(({ icon: Icon, title, text }, i) => (
            <li
              key={title}
              className="rounded-card border border-white/5 bg-surface p-6 transition-colors hover:border-white/10"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-surface-2 text-brand">
                  <Icon className="h-5 w-5" aria-hidden />
                </span>
                <span className="font-display text-2xl tracking-wide text-subtle">
                  0{i + 1}
                </span>
              </div>
              <h3 className="mt-4 text-lg font-semibold">{title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted">{text}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

/** Dekorativer Kartenstapel im Hero – visualisiert das Swipe-Prinzip ohne echte Daten. */
function HeroCardStack() {
  return (
    <div
      aria-hidden
      className="relative mx-auto hidden h-[26rem] w-full max-w-sm animate-fade-up [animation-delay:150ms] sm:block"
    >
      <div className="absolute inset-x-10 top-6 bottom-10 -rotate-[9deg] rounded-card bg-gradient-to-br from-[#1f2a44] to-[#0b0f1a] opacity-70 shadow-card" />
      <div className="absolute inset-x-10 top-6 bottom-10 rotate-[7deg] rounded-card bg-gradient-to-br from-[#2d1b3d] to-[#100a16] opacity-80 shadow-card" />

      <div className="absolute inset-x-6 top-0 bottom-14 animate-float overflow-hidden rounded-card border border-white/10 bg-gradient-to-b from-[#5a0a0f] via-[#1a0507] to-surface shadow-card">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgb(255_255_255/0.18),transparent_45%)]" />
        <div className="absolute top-5 right-5 rotate-12 rounded-lg border-2 border-like px-3 py-1 font-display text-2xl tracking-widest text-like">
          LIKE
        </div>
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black via-black/70 to-transparent p-6 pt-20">
          <div className="h-6 w-3/4 rounded-md bg-white/90" />
          <div className="mt-3 flex gap-2">
            <div className="h-5 w-14 rounded-full bg-white/15" />
            <div className="h-5 w-16 rounded-full bg-white/15" />
            <div className="h-5 w-10 rounded-full bg-brand/70" />
          </div>
          <div className="mt-4 space-y-2">
            <div className="h-2.5 w-full rounded bg-white/15" />
            <div className="h-2.5 w-5/6 rounded bg-white/15" />
          </div>
        </div>
      </div>

      <div className="absolute inset-x-0 bottom-0 flex justify-center gap-5">
        <span className="flex h-14 w-14 items-center justify-center rounded-full border border-white/10 bg-surface-2 shadow-card">
          <X className="h-6 w-6 text-brand" strokeWidth={2.5} />
        </span>
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-brand shadow-glow">
          <Heart className="h-6 w-6 fill-white" />
        </span>
      </div>
    </div>
  );
}
