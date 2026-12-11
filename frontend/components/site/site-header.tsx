"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Suspense, useEffect, useState, useSyncExternalStore } from "react"
import { MailIcon, MenuIcon } from "lucide-react"

import { Logo } from "@/components/brand/logo"
import { CustomerAuthControls } from "@/components/site/customer-auth-controls"
import { ThemeToggle } from "@/components/site/theme-toggle"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import {
  getPostfachCountSnapshot,
  savePostfachCount,
  subscribeActiveAntrag,
} from "@/lib/active-antrag-storage"
import { BACKEND_SLOTS } from "@/lib/backend-slots"
import { NAV_ITEMS, isActivePath } from "@/lib/nav"
import { cn } from "@/lib/utils"

export function SiteHeader() {
  const pathname = usePathname()
  const [menuOpen, setMenuOpen] = useState(false)
  const postfachCount = useSyncExternalStore(
    subscribeActiveAntrag,
    getPostfachCountSnapshot,
    () => null
  )

  useEffect(() => {
    if (postfachCount !== null) return
    let ignore = false
    void fetch(`${BACKEND_SLOTS.baseUrl}${BACKEND_SLOTS.contractsPath}`, {
      cache: "no-store",
    })
      .then((res) => (res.ok ? (res.json() as Promise<unknown>) : null))
      .then((data) => {
        if (ignore || !Array.isArray(data)) return
        savePostfachCount(data.length)
      })
      .catch(() => {
        // Stille Degradierung, falls Backend lokal noch nicht läuft
      })
    return () => {
      ignore = true
    }
  }, [postfachCount])

  const postfachActive = isActivePath(pathname, "/postfach")
  const postfachLabel =
    postfachCount !== null && postfachCount > 0
      ? `Digitales Postfach (${postfachCount} Verträge)`
      : "Digitales Postfach"

  return (
    <header className="sticky top-0 z-40 bg-paper/95 text-ink backdrop-blur-sm">
      <a
        href="#inhalt"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:border focus:border-line-strong focus:bg-surface focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-ink"
      >
        Zum Inhalt springen
      </a>

      <div className="border-b border-line">
        <div className="wrap grid h-16 grid-cols-[auto_1fr_auto] items-center gap-4">
          <Link
            href="/"
            aria-label="Secure4You AG, Startseite"
            className="rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Logo tone="dark" />
          </Link>

          <nav
            aria-label="Hauptnavigation"
            className="hidden h-full justify-center md:flex"
          >
            <ul className="flex h-full items-stretch gap-1">
              {NAV_ITEMS.map((item) => {
                const active = isActivePath(pathname, item.href)
                return (
                  <li key={item.href} className="flex">
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "relative flex items-center px-4 text-sm transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        "after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:rounded-full after:bg-emerald after:transition-transform after:duration-200 after:ease-out-strong",
                        active
                          ? "font-semibold text-ink after:scale-x-100"
                          : "font-medium text-slate after:scale-x-0 hover:text-ink"
                      )}
                    >
                      {item.label}
                    </Link>
                  </li>
                )
              })}
            </ul>
          </nav>

          <div className="col-start-3 flex items-center justify-end gap-2">
            <Link
              href="/postfach"
              aria-label={postfachLabel}
              title={postfachLabel}
              aria-current={postfachActive ? "page" : undefined}
              className={cn(
                "relative inline-grid size-11 place-items-center rounded-full border transition-[background-color,border-color,transform] duration-150 ease-out-strong outline-none focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.97] lg:size-10",
                postfachActive
                  ? "border-emerald bg-emerald-tint/65 text-ink dark:bg-emerald-tint dark:text-emerald-tint-fg"
                  : "border-line-strong bg-surface text-ink hover:bg-tint"
              )}
            >
              <MailIcon className="size-4" aria-hidden="true" />
              {postfachCount !== null && postfachCount > 0 && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-1 -right-1 min-w-4 rounded-full bg-primary px-1 py-0.5 text-center font-mono text-[0.625rem] leading-none font-semibold tabular text-primary-foreground"
                >
                  {postfachCount > 99 ? "99+" : postfachCount}
                </span>
              )}
            </Link>

            <ThemeToggle surface="bar" />

            <div className="hidden md:block">
              <Suspense
                fallback={
                  <div
                    className="h-8 w-28 animate-pulse rounded-full bg-tint"
                    aria-hidden="true"
                  />
                }
              >
                <CustomerAuthControls surface="bar" />
              </Suspense>
            </div>

            <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
              <SheetTrigger
                className="grid size-11 cursor-pointer place-items-center rounded-full border border-line-strong bg-surface text-ink transition-colors hover:bg-tint focus-visible:ring-2 focus-visible:ring-ring md:hidden"
                aria-label={menuOpen ? "Menü schließen" : "Menü öffnen"}
                aria-expanded={menuOpen}
              >
                <MenuIcon className="size-5" aria-hidden="true" />
              </SheetTrigger>
              <SheetContent
                side="right"
                className="w-full max-w-none gap-0 bg-paper sm:max-w-sm"
              >
                <div
                  className="brand-bar h-[3px] w-full shrink-0"
                  aria-hidden="true"
                />
                <SheetHeader className="h-16 justify-center border-b border-line px-5">
                  <SheetTitle className="sr-only">Navigation</SheetTitle>
                  <SheetDescription className="sr-only">
                    Bereiche des Secure4You-Kundenportals
                  </SheetDescription>
                  <Logo tone="dark" />
                </SheetHeader>

                <nav aria-label="Mobile Navigation" className="px-3 py-4">
                  <ul className="flex flex-col gap-1">
                    {NAV_ITEMS.map((item) => {
                      const active = isActivePath(pathname, item.href)
                      return (
                        <li key={item.href}>
                          <Link
                            href={item.href}
                            onClick={() => setMenuOpen(false)}
                            aria-current={active ? "page" : undefined}
                            className={cn(
                              "flex min-h-12 items-center justify-between rounded-lg px-3 text-base font-medium transition-colors",
                              active
                                ? "bg-emerald-tint/65 font-semibold text-ink dark:bg-emerald-tint dark:text-emerald-tint-fg"
                                : "text-slate hover:bg-tint hover:text-ink"
                            )}
                          >
                            <span>{item.label}</span>
                            {active && (
                              <span
                                className="size-2 rounded-full bg-emerald"
                                aria-hidden="true"
                              />
                            )}
                          </Link>
                        </li>
                      )
                    })}

                    <li>
                      <Link
                        href="/postfach"
                        onClick={() => setMenuOpen(false)}
                        aria-current={postfachActive ? "page" : undefined}
                        className={cn(
                          "flex min-h-12 items-center justify-between rounded-lg px-3 text-base font-medium transition-colors",
                          postfachActive
                            ? "bg-emerald-tint/65 font-semibold text-ink dark:bg-emerald-tint dark:text-emerald-tint-fg"
                            : "text-slate hover:bg-tint hover:text-ink"
                        )}
                      >
                        <span className="inline-flex items-center gap-2.5">
                          <MailIcon className="size-4" aria-hidden="true" />
                          <span>Postfach</span>
                        </span>
                        {postfachCount !== null && postfachCount > 0 ? (
                          <span className="rounded-full bg-primary px-2 py-0.5 font-mono text-xs font-semibold tabular text-primary-foreground">
                            {postfachCount}
                          </span>
                        ) : (
                          postfachActive && (
                            <span
                              className="size-2 rounded-full bg-emerald"
                              aria-hidden="true"
                            />
                          )
                        )}
                      </Link>
                    </li>
                  </ul>
                </nav>

                <div className="mt-auto border-t border-line p-4">
                  <Suspense
                    fallback={
                      <div
                        className="h-11 w-full animate-pulse rounded-full bg-tint"
                        aria-hidden="true"
                      />
                    }
                  >
                    <CustomerAuthControls
                      surface="sheet"
                      onAction={() => setMenuOpen(false)}
                    />
                  </Suspense>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </div>

      <div className="brand-bar h-[3px] w-full" aria-hidden="true" />
    </header>
  )
}
