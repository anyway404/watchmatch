"use client";

import { Check } from "lucide-react";
import type { ProviderKey, ProviderOption } from "@/types/media";
import { ProviderLogo } from "./ProviderLogo";

type ProviderSelectorProps = {
  providers: ProviderOption[];
  selected: ProviderKey[];
  onToggle: (key: ProviderKey) => void;
};

/**
 * Auswahl der Streaming-Dienste. Hauptanbieter (Priorität 1) erscheinen als große
 * Kacheln, Alternativen (Priorität 2) darunter etwas kompakter. Die Priorität
 * betrifft nur die Darstellung, nicht Filter oder Sortierung.
 */
export function ProviderSelector({ providers, selected, onToggle }: ProviderSelectorProps) {
  const main = providers.filter((p) => p.priority === 1);
  const alternatives = providers.filter((p) => p.priority === 2);

  return (
    <div className="space-y-4">
      <ul className="grid grid-cols-3 gap-2 sm:gap-3">
        {main.map((p) => (
          <li key={p.key}>
            <ProviderTile provider={p} active={selected.includes(p.key)} onToggle={onToggle} large />
          </li>
        ))}
      </ul>

      {alternatives.length > 0 && (
        <div>
          <p className="mb-2 text-xs text-subtle">Weitere Dienste</p>
          <ul className="grid grid-cols-2 gap-2 sm:gap-3">
            {alternatives.map((p) => (
              <li key={p.key}>
                <ProviderTile provider={p} active={selected.includes(p.key)} onToggle={onToggle} />
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function ProviderTile({
  provider,
  active,
  onToggle,
  large = false,
}: {
  provider: ProviderOption;
  active: boolean;
  onToggle: (key: ProviderKey) => void;
  large?: boolean;
}) {
  const disabled = !provider.available;

  return (
    <button
      type="button"
      aria-pressed={active}
      disabled={disabled}
      onClick={() => onToggle(provider.key)}
      title={disabled ? `${provider.name} ist in der Schweiz derzeit nicht über TMDB verfügbar` : undefined}
      className={`relative flex w-full items-center rounded-2xl border text-left transition duration-200 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40 disabled:active:scale-100 ${
        large ? "flex-col gap-2.5 px-2 py-4 sm:flex-row sm:gap-3 sm:px-4" : "gap-3 px-3 py-2.5"
      } ${
        active
          ? "border-brand bg-brand-soft shadow-[0_0_0_1px_var(--color-brand)]"
          : "border-white/8 bg-surface-2 hover:border-white/20 hover:bg-surface-3"
      }`}
    >
      <ProviderLogo
        name={provider.name}
        logoPath={provider.logoPath}
        size={large ? 40 : 30}
        className={active ? "" : "opacity-90"}
      />
      <span className="min-w-0">
        <span
          className={`block truncate font-semibold ${large ? "text-center text-xs sm:text-left sm:text-sm" : "text-sm"}`}
        >
          {provider.name}
        </span>
        {disabled && <span className="block text-[0.7rem] text-subtle">In CH nicht verfügbar</span>}
      </span>
      {active && (
        <span className="absolute top-2 right-2 flex h-5 w-5 items-center justify-center rounded-full bg-brand">
          <Check className="h-3 w-3" strokeWidth={3.5} aria-hidden />
        </span>
      )}
    </button>
  );
}
