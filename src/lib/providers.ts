import type { ProviderKey, ProviderOption } from "@/types/media";

/**
 * Die fünf von WatchMatch unterstützten Streaming-Dienste.
 *
 * `knownIds` sind die offiziellen TMDB-Provider-IDs dieser Dienste und dienen nur als
 * Erkennungshilfe. Ob ein Dienst wählbar ist, welche IDs gefiltert werden und welches
 * Logo angezeigt wird, entscheidet ausschließlich die Live-Antwort von
 * `/watch/providers/{type}?watch_region=CH`. Zusätzlich werden per Namensmuster
 * Varianten wie "Netflix Standard with Ads" erkannt, die TMDB als eigene Einträge führt.
 *
 * `priority` ist eine reine UX-Vorgabe (prominente Darstellung) und beeinflusst
 * weder Filter noch Sortierung.
 */
type ProviderDefinition = {
  key: ProviderKey;
  name: string;
  priority: 1 | 2;
  knownIds: number[];
  namePattern: RegExp;
};

export const PROVIDER_DEFINITIONS: ProviderDefinition[] = [
  {
    key: "netflix",
    name: "Netflix",
    priority: 1,
    knownIds: [8],
    // "Netflix", "Netflix Standard with Ads", "Netflix basic with Ads" – aber nicht "Netflix Kids"
    namePattern: /^netflix(\s+(standard|basic)\s+with\s+ads)?$/i,
  },
  {
    key: "disney",
    name: "Disney+",
    priority: 1,
    knownIds: [337],
    namePattern: /^disney\s*(\+|plus)$/i,
  },
  {
    key: "prime",
    name: "Prime Video",
    priority: 1,
    knownIds: [119, 9],
    // Bewusst NICHT "Amazon Video" – das ist der Leih-/Kauf-Store.
    namePattern: /^amazon\s+prime\s+video(\s+with\s+ads)?$/i,
  },
  {
    key: "apple",
    name: "Apple TV+",
    priority: 2,
    knownIds: [350],
    // Bewusst NICHT "Apple TV" (ID 2) – das ist der Leih-/Kauf-Store.
    namePattern: /^apple\s+tv\s*(\+|plus)$/i,
  },
  {
    key: "hbo",
    name: "HBO Max",
    priority: 2,
    knownIds: [1899],
    namePattern: /^(hbo\s+max|max)$/i,
  },
];

export type RawProvider = {
  provider_id: number;
  provider_name: string;
  logo_path: string | null;
  display_priority?: number;
};

/** Bündelt die Live-Providerliste einer Region zu den fünf WatchMatch-Diensten. */
export function buildProviderOptions(raw: RawProvider[]): ProviderOption[] {
  return PROVIDER_DEFINITIONS.map((def) => {
    const matches = raw.filter(
      (p) => def.knownIds.includes(p.provider_id) || def.namePattern.test(p.provider_name.trim()),
    );
    // Hauptlogo: bevorzugt der bekannte Haupteintrag, sonst der mit der höchsten TMDB-Priorität
    const primary =
      matches.find((p) => p.provider_id === def.knownIds[0]) ??
      [...matches].sort(
        (a, b) => (a.display_priority ?? 999) - (b.display_priority ?? 999),
      )[0];

    return {
      key: def.key,
      name: def.name,
      priority: def.priority,
      providerIds: [...new Set(matches.map((p) => p.provider_id))],
      logoPath: primary?.logo_path ?? null,
      available: matches.length > 0,
    };
  });
}
