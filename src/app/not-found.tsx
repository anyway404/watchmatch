import Link from "next/link";
import { Popcorn } from "lucide-react";
import { EmptyState } from "@/components/EmptyState";

export default function NotFound() {
  return (
    <EmptyState
      icon={Popcorn}
      title="Diese Seite läuft hier nicht"
      description="Die angeforderte Seite existiert nicht. Zurück zur Startseite und weiter swipen?"
      actions={
        <Link
          href="/"
          className="rounded-full bg-brand px-5 py-2.5 text-sm font-semibold transition-colors hover:bg-brand-hover"
        >
          Zur Startseite
        </Link>
      }
    />
  );
}
