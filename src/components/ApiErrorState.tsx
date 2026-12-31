"use client";

import { KeyRound, RotateCw, WifiOff } from "lucide-react";
import type { ApiClientError } from "@/lib/api-client";
import { EmptyState } from "./EmptyState";

/** Fehleranzeige für API-Fehler – mit Einrichtungshilfe, wenn der TMDB-Schlüssel fehlt. */
export function ApiErrorState({ error, onRetry }: { error: ApiClientError; onRetry?: () => void }) {
  const isConfig = error.code === "missing_api_key" || error.code === "invalid_api_key";

  return (
    <EmptyState
      tone="error"
      icon={isConfig ? KeyRound : WifiOff}
      title={
        error.code === "missing_api_key"
          ? "TMDB ist noch nicht eingerichtet"
          : error.code === "invalid_api_key"
            ? "TMDB-Schlüssel ungültig"
            : "Daten konnten nicht geladen werden"
      }
      description={
        <>
          <p>{error.message}</p>
          {isConfig && (
            <pre className="mt-4 rounded-xl border border-white/10 bg-surface px-4 py-3 text-left font-mono text-xs text-fg">
              <span className="text-subtle"># .env.local</span>
              {"\n"}TMDB_API_KEY=dein_token
            </pre>
          )}
        </>
      }
      actions={
        onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-2 rounded-full bg-surface-2 px-5 py-2.5 text-sm font-semibold transition-colors hover:bg-surface-3"
          >
            <RotateCw className="h-4 w-4" aria-hidden />
            Erneut versuchen
          </button>
        )
      }
    />
  );
}
