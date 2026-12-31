import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

type EmptyStateProps = {
  icon: LucideIcon;
  title: string;
  description: ReactNode;
  /** Optionale Aktionen, z. B. Links oder Buttons zum Anpassen der Filter. */
  actions?: ReactNode;
  tone?: "neutral" | "error";
};

/** Einheitlicher Leer-/Fehlerzustand für alle Seiten. */
export function EmptyState({
  icon: Icon,
  title,
  description,
  actions,
  tone = "neutral",
}: EmptyStateProps) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-4 py-14 text-center animate-fade-up">
      <span
        className={`flex h-16 w-16 items-center justify-center rounded-2xl ${
          tone === "error" ? "bg-brand-soft text-brand" : "bg-surface-2 text-muted"
        }`}
      >
        <Icon className="h-7 w-7" aria-hidden />
      </span>
      <h2 className="mt-5 text-xl font-semibold">{title}</h2>
      <div className="mt-2 text-sm leading-relaxed text-muted">{description}</div>
      {actions && <div className="mt-6 flex flex-wrap justify-center gap-3">{actions}</div>}
    </div>
  );
}
