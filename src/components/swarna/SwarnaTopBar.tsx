"use client";

import Link from "next/link";
import type { DockRoute } from "./types";

interface SwarnaTopBarProps {
  activeRoute: DockRoute;
  muted?: boolean;
  onToggleSound?: () => void;
  onFestivalFinale?: () => void;
  onToggleSettings?: () => void;
  settingsOpen?: boolean;
  onBrandClick?: () => void;
}

export function SwarnaTopBar({
  activeRoute,
  muted = true,
  onToggleSound,
  onFestivalFinale,
  onToggleSettings,
  settingsOpen = false,
  onBrandClick,
}: SwarnaTopBarProps) {
  const isRootExperience =
    activeRoute === "palace" ||
    activeRoute === "rangoli" ||
    activeRoute === "arcade" ||
    activeRoute === "greetings";

  const brandContent = (
    <>
      <div className="w-8 h-8 rounded-full border border-gold/50 bg-royal-surface/80 flex items-center justify-center shadow-[0_0_14px_rgba(219,180,100,0.2)] group-hover:border-gold transition-colors shrink-0">
        <svg
          aria-hidden="true"
          className="w-3.5 h-3.5 text-gold"
          fill="currentColor"
          viewBox="0 0 24 24"
        >
          <path d="M12 2L14.4 9.6L22 12L14.4 14.4L12 22L9.6 14.4L2 12L9.6 9.6L12 2Z" />
        </svg>
      </div>
      <span className="text-[10px] sm:text-[11px] tracking-[0.16em] sm:tracking-[0.22em] uppercase text-gold-light/90 font-medium whitespace-nowrap">
        SWARNA DEEPOTSAV
        <span className="hidden sm:inline">
          <span className="text-gold/50 mx-1">/</span> AETHON LABS
        </span>
      </span>
    </>
  );

  return (
    <header className="relative z-30 w-full max-w-[1280px] mx-auto px-4 sm:px-8 pt-5 sm:pt-6 pb-2 flex items-center justify-between gap-4">
      {isRootExperience && onBrandClick ? (
        <button
          type="button"
          onClick={onBrandClick}
          className="flex items-center gap-3 group text-left rounded-full pr-2"
          aria-label="Swarna Deepotsav — Return to Palace"
        >
          {brandContent}
        </button>
      ) : (
        <Link
          href="/"
          className="flex items-center gap-3 group rounded-full pr-2"
          aria-label="Swarna Deepotsav — Return to Palace"
        >
          {brandContent}
        </Link>
      )}

      <div className="flex items-center gap-3 sm:gap-6">
        <nav
          aria-label="Secondary Navigation"
          className="hidden md:flex items-center gap-6 mr-1"
        >
          <Link
            href="/learn"
            className={`text-[12px] tracking-[0.06em] transition-colors ${
              activeRoute === "learn"
                ? "text-gold-light font-medium"
                : "text-stone-300/80 hover:text-gold-light"
            }`}
          >
            Learn Hub
          </Link>
          <Link
            href="/dashboard/memes"
            className={`text-[12px] tracking-[0.06em] transition-colors ${
              activeRoute === "memes"
                ? "text-gold-light font-medium"
                : "text-stone-300/80 hover:text-gold-light"
            }`}
          >
            Meme Studio
          </Link>
        </nav>

        {isRootExperience ? (
          <div className="flex items-center gap-2 sm:gap-2.5">
            {onFestivalFinale && (
              <button
                type="button"
                onClick={onFestivalFinale}
                aria-label="Start the festival finale"
                className="hidden sm:inline-flex px-3.5 sm:px-4 py-1.5 rounded-full border border-white/15 bg-white/[0.03] hover:bg-white/[0.08] hover:border-gold/40 text-[11px] tracking-[0.04em] text-stone-200 transition-colors"
              >
                Festival finale
              </button>
            )}
            {onToggleSound && (
              <button
                type="button"
                onClick={onToggleSound}
                aria-label="Toggle sound"
                aria-pressed={!muted}
                className="px-3 sm:px-4 py-1.5 rounded-full border border-white/15 bg-white/[0.03] hover:bg-white/[0.08] hover:border-gold/40 text-[11px] tracking-[0.04em] text-stone-200 transition-colors"
              >
                {muted ? "Sound off" : "Sound on"}
              </button>
            )}
            {onToggleSettings && (
              <button
                type="button"
                onClick={onToggleSettings}
                aria-label="Experience settings"
                aria-expanded={settingsOpen}
                className="px-3 sm:px-4 py-1.5 rounded-full border border-gold/45 bg-gold/[0.08] hover:bg-gold/[0.16] text-[11px] tracking-[0.04em] text-gold-light shadow-[0_0_16px_rgba(219,180,100,0.18)] transition-colors"
              >
                Settings
              </button>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-2.5">
            <Link
              href="/?module=greetings"
              className="hidden sm:inline-flex px-4 py-1.5 rounded-full border border-white/15 bg-white/[0.03] hover:bg-white/[0.08] hover:border-gold/40 text-[11px] tracking-[0.04em] text-stone-200 transition-colors"
            >
              Royal Greetings
            </Link>
            <Link
              href="/"
              className="px-4 py-1.5 rounded-full border border-gold/45 bg-gold/[0.08] hover:bg-gold/[0.16] text-[11px] tracking-[0.04em] text-gold-light shadow-[0_0_16px_rgba(219,180,100,0.18)] transition-colors"
            >
              Enter Palace
            </Link>
          </div>
        )}
      </div>
    </header>
  );
}
