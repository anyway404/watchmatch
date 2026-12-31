import type { Metadata } from "next";
import { TeamSetupCheck } from "@/components/team/TeamSetupCheck";

export const metadata: Metadata = { title: "Team-Modus" };

export default function TeamPage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 pt-6 sm:px-6 sm:pt-10">
      <header className="mx-auto mb-8 max-w-xl">
        <h1 className="font-display text-5xl leading-none tracking-wide sm:text-6xl">
          Team-<span className="text-brand">Modus</span>
        </h1>
        <p className="mt-2 text-sm text-muted sm:text-base">
          Gemeinsam swipen: Ein Titel ist ein Match, wenn alle in der Gruppe ihn geliked haben.
        </p>
      </header>
      <TeamSetupCheck />
    </div>
  );
}
