"use client"

import { useCallback, useEffect, useId, useRef, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Menu, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export interface NavLinkItem {
  label: string
  href: string
}

export interface HeaderAction {
  label: string
  href?: string
  variant?: "outline" | "ghost" | "primary"
}

export interface SiteHeaderProps {
  variant?: "landing" | "app"
  brandHref?: string
  navLinks: NavLinkItem[]
  secondaryLink?: NavLinkItem
  primaryAction?: HeaderAction
}

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'

const FOCUS_RING_HEADER =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-diwali-antique-gold focus-visible:ring-offset-2 focus-visible:ring-offset-background rounded-sm"

const FOCUS_RING_DRAWER =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-diwali-antique-gold focus-visible:ring-offset-2 focus-visible:ring-offset-[#0d0c0a] rounded-sm"

export function SiteHeader({
  variant = "app",
  brandHref = "/",
  navLinks,
  secondaryLink,
  primaryAction,
}: SiteHeaderProps) {
  const [isOpen, setIsOpen] = useState(false)
  const pathname = usePathname()
  const drawerId = useId()
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const drawerRef = useRef<HTMLElement>(null)
  const firstLinkRef = useRef<HTMLAnchorElement>(null)
  const closeButtonRef = useRef<HTMLButtonElement>(null)

  const closeDrawer = useCallback((restoreFocus = true) => {
    setIsOpen(false)
    if (restoreFocus) {
      requestAnimationFrame(() => {
        menuButtonRef.current?.focus()
      })
    }
  }, [])

  // Close drawer when resizing to desktop breakpoint
  useEffect(() => {
    if (!isOpen) return

    const handleResize = () => {
      if (window.innerWidth >= 768) {
        setIsOpen(false)
      }
    }

    window.addEventListener("resize", handleResize)
    return () => window.removeEventListener("resize", handleResize)
  }, [isOpen])

  // Lock body scroll and manage focus trap + Escape key while drawer is open
  useEffect(() => {
    if (!isOpen) return

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"

    // Focus the first navigation link (or close button as fallback) when opening
    requestAnimationFrame(() => {
      if (firstLinkRef.current) {
        firstLinkRef.current.focus()
      } else {
        closeButtonRef.current?.focus()
      }
    })

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault()
        closeDrawer(true)
        return
      }

      if (event.key === "Tab" && drawerRef.current) {
        const focusableElements = Array.from(
          drawerRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
        ).filter((el) => el.offsetParent !== null)

        if (focusableElements.length === 0) return

        const firstEl = focusableElements[0]
        const lastEl = focusableElements[focusableElements.length - 1]
        const activeEl = document.activeElement as HTMLElement | null

        if (event.shiftKey) {
          if (!activeEl || activeEl === firstEl || !drawerRef.current.contains(activeEl)) {
            event.preventDefault()
            lastEl.focus()
          }
        } else {
          if (!activeEl || activeEl === lastEl || !drawerRef.current.contains(activeEl)) {
            event.preventDefault()
            firstEl.focus()
          }
        }
      }
    }

    document.addEventListener("keydown", handleKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener("keydown", handleKeyDown)
    }
  }, [isOpen, closeDrawer])

  const isLanding = variant === "landing"
  const drawerLinks: NavLinkItem[] = secondaryLink
    ? [...navLinks, secondaryLink]
    : navLinks

  const isLinkActive = (href: string) => {
    if (href.startsWith("#")) return false
    return pathname === href
  }

  return (
    <>
      <header
        className={cn(
          "w-full z-40 transition-all duration-300",
          isLanding
            ? "fixed top-0 glass-panel border-b-0 py-3 md:py-4 px-4 sm:px-6 md:px-12"
            : "sticky top-0 border-b border-white/5 bg-background/50 backdrop-blur-md"
        )}
      >
        <div
          className={cn(
            "flex items-center justify-between gap-3",
            isLanding ? "w-full" : "max-w-7xl mx-auto px-4 sm:px-6 h-16"
          )}
        >
          <Link
            href={brandHref}
            className={cn(
              "inline-flex min-h-[44px] items-center font-serif tracking-wide text-diwali-ivory hover:opacity-80 transition-opacity shrink-0",
              isLanding ? "text-xl md:text-2xl" : "text-xl",
              FOCUS_RING_HEADER
            )}
          >
            DiwaliVerse
            <span className="text-diwali-antique-gold text-xs md:text-sm font-sans tracking-normal ml-1">
              AI
            </span>
          </Link>

          <div
            className={cn(
              "flex items-center",
              isLanding ? "flex-1 justify-end md:justify-between md:ml-8" : "gap-3 md:gap-4"
            )}
          >
            <nav
              aria-label="Primary"
              className={cn(
                "hidden md:flex items-center text-sm font-light text-muted-foreground",
                isLanding ? "gap-8 mx-auto" : "gap-6 mr-4"
              )}
            >
              {navLinks.map((item) => {
                const active = isLinkActive(item.href)
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "transition-colors py-1",
                      active
                        ? "text-diwali-ivory border-b border-diwali-antique-gold/50"
                        : "hover:text-diwali-ivory",
                      FOCUS_RING_HEADER
                    )}
                  >
                    {item.label}
                  </Link>
                )
              })}
            </nav>

            <div className="flex items-center gap-2 sm:gap-4">
              {secondaryLink && (
                <Link
                  href={secondaryLink.href}
                  className={cn(
                    "hidden md:inline-flex items-center text-sm font-light text-diwali-ivory hover:text-diwali-antique-gold transition-colors py-1",
                    FOCUS_RING_HEADER
                  )}
                >
                  {secondaryLink.label}
                </Link>
              )}

              {primaryAction && (
                primaryAction.href ? (
                  <Button
                    variant={primaryAction.variant === "ghost" ? "ghost" : "outline"}
                    size={isLanding ? "default" : "sm"}
                    className={cn(
                      "min-h-[44px] md:min-h-0 px-3 sm:px-4 text-xs sm:text-sm",
                      primaryAction.variant === "ghost"
                        ? "text-muted-foreground hover:text-diwali-ivory"
                        : "border-diwali-antique-gold/30 text-diwali-antique-gold hover:bg-diwali-antique-gold/10",
                      FOCUS_RING_HEADER
                    )}
                    asChild
                  >
                    <Link href={primaryAction.href}>{primaryAction.label}</Link>
                  </Button>
                ) : (
                  <Button
                    type="button"
                    variant={primaryAction.variant === "ghost" ? "ghost" : "outline"}
                    size="sm"
                    className={cn(
                      "min-h-[44px] md:min-h-0 px-3 sm:px-4",
                      primaryAction.variant === "ghost"
                        ? "text-muted-foreground hover:text-diwali-ivory"
                        : "border-diwali-antique-gold/30 text-diwali-antique-gold hover:bg-diwali-antique-gold/10",
                      FOCUS_RING_HEADER
                    )}
                  >
                    {primaryAction.label}
                  </Button>
                )
              )}

              <button
                ref={menuButtonRef}
                type="button"
                aria-label="Open navigation menu"
                aria-expanded={isOpen}
                aria-controls={drawerId}
                onClick={() => setIsOpen((prev) => !prev)}
                className={cn(
                  "md:hidden inline-flex h-11 w-11 min-h-[44px] min-w-[44px] items-center justify-center text-diwali-ivory hover:bg-white/10 transition-colors",
                  FOCUS_RING_HEADER
                )}
              >
                <Menu className="h-6 w-6" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {isOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div
            aria-hidden="true"
            onClick={() => closeDrawer(true)}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
          />

          <aside
            ref={drawerRef}
            id={drawerId}
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
            className="fixed top-0 right-0 bottom-0 w-3/4 max-w-xs bg-[#0d0c0a] border-l border-diwali-antique-gold/30 shadow-2xl flex flex-col justify-between"
          >
            <div className="flex flex-col">
              <div className="px-5 py-3 flex items-center justify-between border-b border-white/10">
                <span className="font-serif text-xl tracking-wide text-diwali-ivory">
                  DiwaliVerse
                  <span className="text-diwali-antique-gold text-xs font-sans tracking-normal ml-1">
                    AI
                  </span>
                </span>
                <button
                  ref={closeButtonRef}
                  type="button"
                  aria-label="Close navigation menu"
                  onClick={() => closeDrawer(true)}
                  className={cn(
                    "inline-flex h-11 w-11 min-h-[44px] min-w-[44px] -mr-2 items-center justify-center text-diwali-ivory hover:bg-white/10 transition-colors",
                    FOCUS_RING_DRAWER
                  )}
                >
                  <X className="h-6 w-6" aria-hidden="true" />
                </button>
              </div>

              <nav
                aria-label="Mobile navigation"
                className="px-5 py-6 flex flex-col gap-2"
              >
                {drawerLinks.map((item, index) => {
                  const active = isLinkActive(item.href)
                  return (
                    <Link
                      key={item.href}
                      ref={index === 0 ? firstLinkRef : undefined}
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      onClick={() => closeDrawer(false)}
                      className={cn(
                        "flex min-h-[44px] items-center px-3 py-2.5 text-base font-medium transition-colors",
                        active
                          ? "text-diwali-antique-gold bg-diwali-antique-gold/10"
                          : "text-diwali-ivory hover:bg-white/5 hover:text-diwali-antique-gold",
                        FOCUS_RING_DRAWER
                      )}
                    >
                      {item.label}
                    </Link>
                  )
                })}
              </nav>
            </div>

            {primaryAction && (
              <div className="p-5 border-t border-white/10">
                {primaryAction.href ? (
                  <Link
                    href={primaryAction.href}
                    onClick={() => closeDrawer(false)}
                    className={cn(
                      "flex min-h-[44px] w-full items-center justify-center bg-diwali-antique-gold text-background font-medium text-sm py-3 px-4 shadow-sm hover:bg-diwali-gold transition-colors",
                      FOCUS_RING_DRAWER
                    )}
                  >
                    {primaryAction.label}
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => closeDrawer(true)}
                    className={cn(
                      "flex min-h-[44px] w-full items-center justify-center border border-diwali-antique-gold/40 text-diwali-antique-gold font-medium text-sm py-3 px-4 hover:bg-diwali-antique-gold/10 transition-colors",
                      FOCUS_RING_DRAWER
                    )}
                  >
                    {primaryAction.label}
                  </button>
                )}
              </div>
            )}
          </aside>
        </div>
      )}
    </>
  )
}
