"use client";

import { useEffect } from "react";
import Link from "next/link";
import { RotateCw, TriangleAlert } from "lucide-react";
import { EmptyState } from "@/components/EmptyState";

/** Fallback bei unerwarteten Laufzeitfehlern – statt einer weißen Seite. */
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <EmptyState
      tone="error"
      icon={TriangleAlert}
      title="Hier ist etwas schiefgelaufen"
      description="Ein unerwarteter Fehler ist aufgetreten. Versuche es erneut oder gehe zurück zur Startseite."
      actions={
        <>
          <button
            type="button"
            onClick={() => retry()}
            className="inline-flex items-center gap-2 rounded-full bg-brand px-5 py-2.5 text-sm font-semibold transition-colors hover:bg-brand-hover"
          >
            <RotateCw className="h-4 w-4" aria-hidden />
            Erneut versuchen
          </button>
          <Link
            href="/"
            className="rounded-full bg-surface-2 px-5 py-2.5 text-sm font-semibold transition-colors hover:bg-surface-3"
          >
            Zur Startseite
          </Link>
        </>
      }
    />
  );
}
