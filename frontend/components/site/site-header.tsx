"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Suspense, useState } from "react"
import { MenuIcon } from "lucide-react"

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
import { NAV_ITEMS, isActivePath as isActive } from "@/lib/nav"
import { cn } from "@/lib/utils"

export function SiteHeader() {
  const pathname = usePathname()
  const [menuOpen, setMenuOpen] = useState(false)

  return (
    <header className="sticky top-0 z-40 bg-navy text-white">
      <a
        href="#inhalt"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-surface focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-ink"
      >
        Zum Inhalt springen
      </a>
      <div className="wrap flex h-16 items-center gap-6">
        <Link
          href="/"
          className="rounded-md outline-none focus-visible:ring-3 focus-visible:ring-emerald-bright/50"
          aria-label="Secure4You AG, Startseite"
        >
          <Logo />
        </Link>

        <nav aria-label="Hauptnavigation" className="hidden h-full md:block">
          <ul className="flex h-full items-stretch gap-1">
            {NAV_ITEMS.map((item) => {
              const active = isActive(pathname, item.href)
              return (
                <li key={item.href} className="flex">
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "relative flex items-center px-3 text-sm font-medium transition-colors duration-150 outline-none",
                      "after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:rounded-full after:bg-emerald-bright after:transition-transform after:duration-200 after:ease-out-strong",
                      "focus-visible:after:scale-x-100 focus-visible:text-white",
                      active
                        ? "text-white after:scale-x-100"
                        : "text-slate-on-navy after:scale-x-0 hover:text-white"
                    )}
                  >
                    {item.label}
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <Suspense
            fallback={
              <div
                className="h-8 w-28 rounded-full bg-navy-raised/70"
                aria-hidden="true"
              />
            }
          >
            <CustomerAuthControls surface="header" />
          </Suspense>

          <ThemeToggle surface="header" />

          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger
              className="grid size-11 cursor-pointer place-items-center rounded-full border border-white/20 text-white transition-[background-color,transform] duration-150 ease-out-strong outline-none hover:bg-white/10 focus-visible:ring-3 focus-visible:ring-emerald-bright/50 active:scale-[0.97] md:hidden"
              aria-label={menuOpen ? "Menü schließen" : "Menü öffnen"}
              aria-expanded={menuOpen}
            >
              <MenuIcon className="size-5" />
            </SheetTrigger>
            <SheetContent side="right" className="w-full max-w-none gap-0 bg-paper sm:max-w-sm">
              <SheetHeader className="h-16 justify-center border-b border-line px-5">
                <SheetTitle className="sr-only">Navigation</SheetTitle>
                <SheetDescription className="sr-only">
                  Bereiche des Secure4You-Portals
                </SheetDescription>
                <Logo tone="dark" />
              </SheetHeader>
              <nav aria-label="Mobile Navigation" className="px-3 py-4">
                <ul className="flex flex-col">
                  {NAV_ITEMS.map((item) => {
                    const active = isActive(pathname, item.href)
                    return (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          onClick={() => setMenuOpen(false)}
                          aria-current={active ? "page" : undefined}
                          className={cn(
                            "flex h-14 items-center justify-between rounded-lg px-3 font-display text-2xl transition-colors",
                            active
                              ? "text-ink"
                              : "text-slate hover:bg-tint hover:text-ink"
                          )}
                        >
                          {item.label}
                          {active && (
                            <span className="size-2 rounded-full bg-emerald" aria-hidden />
                          )}
                        </Link>
                      </li>
                    )
                  })}
                </ul>
              </nav>
              <div className="mt-auto border-t border-line p-4">
                <Suspense
                  fallback={
                    <div
                      className="h-11 w-full rounded-full bg-tint"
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
      <div className="brand-bar h-[3px] w-full" aria-hidden="true" />
    </header>
  )
}
