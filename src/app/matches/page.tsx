import type { Metadata } from "next";
import { MatchesView } from "@/components/MatchesView";

export const metadata: Metadata = { title: "Meine Matches" };

/** Kopfbereich statisch, die Matches selbst kommen clientseitig aus dem localStorage. */
export default function MatchesPage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 pt-6 sm:px-6 sm:pt-10">
      <header className="mb-6">
        <h1 className="font-display text-5xl leading-none tracking-wide sm:text-6xl">
          Meine <span className="text-brand">Matches</span>
        </h1>
        <p className="mt-2 text-sm text-muted sm:text-base">
          Alles, was du nach rechts geswipt hast – bereit für den nächsten Filmabend.
        </p>
      </header>

      <MatchesView />
    </div>
  );
}
