"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Heart, House, type LucideIcon } from "lucide-react";
import { useMatches } from "@/hooks/useMatches";
import { Logo } from "./Logo";

type NavItem = {
  href: "/" | "/matches";
  label: string;
  icon: LucideIcon;
  /** Welche Pfade diesen Eintrag als aktiv markieren. */
  isActive: (pathname: string) => boolean;
};

const NAV_ITEMS: NavItem[] = [
  {
    href: "/",
    label: "Home",
    icon: House,
    isActive: (p) => p === "/" || p.startsWith("/discover"),
  },
  {
    href: "/matches",
    label: "Meine Matches",
    icon: Heart,
    isActive: (p) => p.startsWith("/matches"),
  },
];

export function Navbar() {
  const pathname = usePathname();
  const matchCount = useMatches()?.length ?? 0;

  return (
    <header className="sticky top-0 z-40 border-b border-white/5 bg-ink/75 backdrop-blur-xl">
      <nav
        aria-label="Hauptnavigation"
        className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6"
      >
        <Logo />

        <ul className="flex items-center gap-1">
          {NAV_ITEMS.map(({ href, label, icon: Icon, isActive }) => {
            const active = isActive(pathname);
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center gap-2 rounded-full px-3.5 py-2 text-sm font-medium transition-colors sm:px-4 ${
                    active
                      ? "bg-surface-2 text-fg"
                      : "text-muted hover:bg-surface hover:text-fg"
                  }`}
                >
                  <span className={`relative ${href === "/matches" && matchCount > 0 ? "mr-1.5" : ""}`}>
                    <Icon
                      className={`h-4 w-4 ${active && href === "/matches" ? "fill-brand text-brand" : ""}`}
                      aria-hidden
                    />
                    {href === "/matches" && matchCount > 0 && (
                      <span className="absolute -top-2 -right-2.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand px-1 text-[0.6rem] leading-none font-bold text-white">
                        {matchCount > 99 ? "99+" : matchCount}
                        <span className="sr-only"> gespeicherte Matches</span>
                      </span>
                    )}
                  </span>
                  {/* Auf sehr kleinen Screens nur Icon + Kurzlabel */}
                  <span className="hidden min-[400px]:inline">{label}</span>
                  <span className="sr-only min-[400px]:hidden">{label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </header>
  );
}
