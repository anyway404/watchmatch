"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, CircleDashed, LoaderCircle, RotateCw, XCircle } from "lucide-react";
import { ensureAnonymousUser, getSupabase, isSupabaseConfigured } from "@/lib/supabase/client";

type StepId = "env" | "auth" | "schema" | "realtime";
type StepStatus = "pending" | "running" | "ok" | "error";
type Step = { id: StepId; label: string; status: StepStatus; hint?: string };

const LABELS: Record<StepId, string> = {
  env: "Supabase-Zugangsdaten in .env.local",
  auth: "Anonyme Anmeldung",
  schema: "Datenbank-Schema (SQL-Skript)",
  realtime: "Realtime-Verbindung",
};

const ORDER: StepId[] = ["env", "auth", "schema", "realtime"];
const REALTIME_TIMEOUT_MS = 10_000;

function initialSteps(): Step[] {
  return ORDER.map((id) => ({ id, label: LABELS[id], status: "pending" }));
}

/**
 * Prüft Schritt für Schritt, ob das Supabase-Projekt für den Team-Modus bereit ist,
 * und nennt bei Problemen den konkreten nächsten Schritt.
 */
export function TeamSetupCheck() {
  const [steps, setSteps] = useState<Step[]>(initialSteps);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    let cleanupChannel: (() => void) | undefined;

    const set = (id: StepId, status: StepStatus, hint?: string) => {
      if (!cancelled) setSteps((s) => s.map((step) => (step.id === id ? { ...step, status, hint } : step)));
    };

    (async () => {
      // 1) Umgebungsvariablen
      if (!isSupabaseConfigured) {
        set("env", "error", "NEXT_PUBLIC_SUPABASE_URL und NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in .env.local eintragen und den Dev-Server neu starten.");
        return;
      }
      set("env", "ok");
      const supabase = getSupabase()!;

      // 2) Anonyme Anmeldung
      set("auth", "running");
      try {
        await ensureAnonymousUser(supabase);
        set("auth", "ok");
      } catch (err) {
        const message = (err as Error).message ?? "";
        set(
          "auth",
          "error",
          /anonymous/i.test(message)
            ? "Anonyme Anmeldung ist deaktiviert: Supabase-Dashboard → Authentication → Sign In / Providers → „Allow anonymous sign-ins“ aktivieren."
            : /fetch|network/i.test(message)
              ? "Supabase nicht erreichbar. Stimmt NEXT_PUBLIC_SUPABASE_URL (https://<projekt>.supabase.co)?"
              : `Anmeldung fehlgeschlagen: ${message}. Prüfe den Publishable Key.`,
        );
        return;
      }

      // 3) Schema: Vorschau-Funktion mit einem garantiert unbekannten Code aufrufen
      set("schema", "running");
      const { error: rpcError } = await supabase.rpc("get_team_session_preview", { p_code: "ZZZZZZZZ" });
      if (rpcError) {
        set(
          "schema",
          "error",
          rpcError.code === "PGRST202" || /function|schema cache/i.test(rpcError.message)
            ? "Schema fehlt: Inhalt von supabase/migrations/20261231000000_team_mode.sql im Supabase SQL Editor ausführen."
            : `Datenbankfehler: ${rpcError.message}`,
        );
        return;
      }
      set("schema", "ok");

      // 4) Realtime: Kanal auf team_swipes abonnieren
      set("realtime", "running");
      const channel = supabase
        .channel(`setup-check-${Date.now()}`)
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "team_swipes",
            filter: "session_id=eq.00000000-0000-0000-0000-000000000000",
          },
          () => {},
        );
      cleanupChannel = () => void supabase.removeChannel(channel);
      const timeout = window.setTimeout(
        () => set("realtime", "error", "Realtime antwortet nicht. Ist das SQL-Skript vollständig gelaufen (Abschnitt „Realtime“)?"),
        REALTIME_TIMEOUT_MS,
      );
      channel.subscribe((status, err) => {
        if (status === "SUBSCRIBED") {
          window.clearTimeout(timeout);
          set("realtime", "ok");
        } else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          window.clearTimeout(timeout);
          set("realtime", "error", `Realtime-Fehler: ${err?.message ?? status}. Ist das SQL-Skript vollständig gelaufen?`);
        }
      });
    })();

    return () => {
      cancelled = true;
      cleanupChannel?.();
    };
  }, [attempt]);

  const allOk = steps.every((s) => s.status === "ok");
  const hasError = steps.some((s) => s.status === "error");

  return (
    <section className="mx-auto max-w-xl rounded-card border border-white/8 bg-surface p-6 sm:p-8">
      <h2 className="text-lg font-semibold">Einrichtung prüfen</h2>
      <p className="mt-1 text-sm text-muted">
        Der Team-Modus braucht ein Supabase-Projekt. Diese Prüfung läuft live gegen deine Konfiguration.
      </p>

      <ol className="mt-6 space-y-4">
        {steps.map((step) => (
          <li key={step.id} className="flex gap-3">
            <StepIcon status={step.status} />
            <div className="min-w-0">
              <p className={`text-sm font-medium ${step.status === "pending" ? "text-subtle" : ""}`}>{step.label}</p>
              {step.hint && <p className="mt-1 text-sm leading-relaxed text-muted">{step.hint}</p>}
            </div>
          </li>
        ))}
      </ol>

      {allOk && (
        <p className="mt-6 rounded-2xl border border-like/30 bg-like/10 p-4 text-sm text-fg">
          Alles bereit. Supabase ist korrekt eingerichtet – Sessions erstellen und beitreten folgt im nächsten Schritt.
        </p>
      )}
      {hasError && (
        <button
          type="button"
          onClick={() => {
            setSteps(initialSteps());
            setAttempt((n) => n + 1);
          }}
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-surface-2 px-5 py-2.5 text-sm font-semibold transition-colors hover:bg-surface-3"
        >
          <RotateCw className="h-4 w-4" aria-hidden />
          Erneut prüfen
        </button>
      )}
    </section>
  );
}

function StepIcon({ status }: { status: StepStatus }) {
  const cls = "mt-0.5 h-5 w-5 shrink-0";
  if (status === "ok") return <CheckCircle2 className={`${cls} text-like`} aria-label="OK" />;
  if (status === "error") return <XCircle className={`${cls} text-brand`} aria-label="Fehler" />;
  if (status === "running") return <LoaderCircle className={`${cls} animate-spin text-muted`} aria-label="Läuft" />;
  return <CircleDashed className={`${cls} text-subtle`} aria-label="Ausstehend" />;
}
