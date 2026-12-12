"use client";

import Link from "next/link";
import type { DockRoute, SwarnaModule } from "./types";

interface FloatingDockProps {
  activeRoute: DockRoute;
  onSelectModule?: (module: SwarnaModule) => void;
}

interface DockItemConfig {
  id: DockRoute;
  label: string;
  href: string;
  isSpaModule: boolean;
  icon: React.ReactNode;
}

const DOCK_ITEMS: DockItemConfig[] = [
  {
    id: "palace",
    label: "PALACE",
    href: "/",
    isSpaModule: true,
    icon: (
      <svg
        aria-hidden="true"
        className="w-4 h-4 mb-1"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.6"
        viewBox="0 0 24 24"
      >
        <path d="M3 10.5L12 3l9 7.5" />
        <path d="M5 9.5V20h14V9.5" />
        <path d="M10 20v-6h4v6" />
      </svg>
    ),
  },
  {
    id: "rangoli",
    label: "RANGOLI",
    href: "/?module=rangoli",
    isSpaModule: true,
    icon: (
      <svg
        aria-hidden="true"
        className="w-4 h-4 mb-1"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.6"
        viewBox="0 0 24 24"
      >
        <circle cx="12" cy="12" r="3" />
        <path d="M12 2v4M12 18v4M2 12h4M18 12h4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
      </svg>
    ),
  },
  {
    id: "arcade",
    label: "ARCADE",
    href: "/?module=arcade",
    isSpaModule: true,
    icon: (
      <svg
        aria-hidden="true"
        className="w-4 h-4 mb-1"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.6"
        viewBox="0 0 24 24"
      >
        <path d="M12 3l7 9-7 9-7-9 7-9z" />
      </svg>
    ),
  },
  {
    id: "greetings",
    label: "GREETINGS",
    href: "/?module=greetings",
    isSpaModule: true,
    icon: (
      <svg
        aria-hidden="true"
        className="w-4 h-4 mb-1"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.6"
        viewBox="0 0 24 24"
      >
        <path d="M12 3l2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2L12 3z" />
      </svg>
    ),
  },
  {
    id: "learn",
    label: "LEARN",
    href: "/learn",
    isSpaModule: false,
    icon: (
      <svg
        aria-hidden="true"
        className="w-4 h-4 mb-1"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.6"
        viewBox="0 0 24 24"
      >
        <path d="M2 6.5A2.5 2.5 0 0 1 4.5 4H12v16H4.5A2.5 2.5 0 0 0 2 22V6.5z" />
        <path d="M22 6.5A2.5 2.5 0 0 0 19.5 4H12v16h7.5a2.5 2.5 0 0 1 2.5 2V6.5z" />
      </svg>
    ),
  },
  {
    id: "memes",
    label: "MEMES",
    href: "/dashboard/memes",
    isSpaModule: false,
    icon: (
      <svg
        aria-hidden="true"
        className="w-4 h-4 mb-1"
        fill="none"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="1.6"
        viewBox="0 0 24 24"
      >
        <rect height="14" rx="2" width="18" x="3" y="5" />
        <circle cx="8.5" cy="10.5" r="1.5" />
        <path d="M21 15l-5-5L5 19" />
      </svg>
    ),
  },
];

export function FloatingDock({ activeRoute, onSelectModule }: FloatingDockProps) {
  return (
    <div className="fixed bottom-3 sm:bottom-5 left-1/2 -translate-x-1/2 z-40 w-[calc(100vw-16px)] sm:w-auto max-w-[700px] flex justify-center pointer-events-none">
      <nav
        aria-label="Primary Palace Navigation"
        className="pointer-events-auto glass-dock rounded-full border border-gold/25 px-1.5 sm:px-3 py-1.5 sm:py-2 flex items-center justify-between sm:justify-center gap-0.5 sm:gap-2 w-full sm:w-auto"
      >
        {DOCK_ITEMS.map((item) => {
          const isActive = activeRoute === item.id;
          const classes = `flex flex-col items-center justify-center flex-1 sm:flex-none px-1.5 sm:px-4 md:px-5 py-1.5 sm:py-2 rounded-full border transition-all ${
            isActive
              ? "border-gold/75 bg-gold/[0.12] text-gold-light shadow-[0_0_16px_rgba(219,180,100,0.16)]"
              : "border-transparent hover:border-gold/30 hover:bg-white/[0.04] text-stone-300/85 hover:text-gold-light"
          }`;

          const iconClasses = isActive ? "text-gold" : "text-gold/80";

          if (item.isSpaModule && onSelectModule) {
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectModule(item.id as SwarnaModule)}
                aria-current={isActive ? "page" : undefined}
                className={classes}
              >
                <span className={iconClasses}>{item.icon}</span>
                <span className="text-[8px] sm:text-[10px] tracking-[0.08em] sm:tracking-[0.14em] uppercase font-medium">
                  {item.label}
                </span>
              </button>
            );
          }

          return (
            <Link
              key={item.id}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className={classes}
            >
              <span className={iconClasses}>{item.icon}</span>
              <span className="text-[8px] sm:text-[10px] tracking-[0.08em] sm:tracking-[0.14em] uppercase font-medium">
                {item.label}
              </span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
