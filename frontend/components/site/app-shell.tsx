"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Suspense, useState, useSyncExternalStore } from "react"
import {
  ActivityIcon,
  FilePlus2Icon,
  HomeIcon,
  MailIcon,
  MenuIcon,
  PanelLeftCloseIcon,
  PanelLeftOpenIcon,
} from "lucide-react"

import { Logo, LogoMark } from "@/components/brand/logo"
import { CustomerAuthControls } from "@/components/site/customer-auth-controls"
import { SiteFooter } from "@/components/site/site-footer"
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
  NAV_SECTIONS,
  getPageLabel,
  isActivePath,
  type NavEntry,
  type NavIconName,
} from "@/lib/nav"
import { cn } from "@/lib/utils"

const SIDEBAR_STORAGE_KEY = "s4y-sidebar-collapsed"
const sidebarListeners = new Set<() => void>()

function subscribeSidebar(listener: () => void) {
  sidebarListeners.add(listener)
  if (typeof window === "undefined") {
    return () => {
      sidebarListeners.delete(listener)
    }
  }
  const onStorage = (event: StorageEvent) => {
    if (event.key === SIDEBAR_STORAGE_KEY || event.key === null) {
      listener()
    }
  }
  window.addEventListener("storage", onStorage)
  return () => {
    sidebarListeners.delete(listener)
    window.removeEventListener("storage", onStorage)
  }
}

function getSidebarSnapshot(): boolean {
  if (typeof window === "undefined") return false
  try {
    return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === "true"
  } catch {
    return false
  }
}

function setSidebarCollapsed(next: boolean) {
  try {
    window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next))
  } catch {
    // Ignorieren, falls Storage blockiert ist
  }
  for (const listener of sidebarListeners) {
    listener()
  }
}

function NavIcon({
  name,
  className,
}: {
  name: NavIconName
  className?: string
}) {
  switch (name) {
    case "home":
      return <HomeIcon className={className} aria-hidden="true" />
    case "file-plus":
      return <FilePlus2Icon className={className} aria-hidden="true" />
    case "activity":
      return <ActivityIcon className={className} aria-hidden="true" />
    case "mail":
      return <MailIcon className={className} aria-hidden="true" />
  }
}

function SidebarSectionList({
  pathname,
  collapsed,
  onNavigate,
}: {
  pathname: string
  collapsed: boolean
  onNavigate?: () => void
}) {
  return (
    <div className="flex flex-col gap-5">
      {NAV_SECTIONS.map((section, sectionIndex) => (
        <div
          key={section.id}
          className={cn(
            "flex flex-col gap-1",
            collapsed && sectionIndex > 0 && "border-t border-line pt-3"
          )}
        >
          <p
            className={cn(
              collapsed
                ? "sr-only"
                : "px-3 py-1 text-[0.6875rem] font-semibold tracking-wider text-slate uppercase"
            )}
          >
            {section.title}
          </p>
          <ul className="flex flex-col gap-1">
            {section.items.map((item) => (
              <SidebarNavRow
                key={item.label}
                item={item}
                pathname={pathname}
                collapsed={collapsed}
                onNavigate={onNavigate}
              />
            ))}
          </ul>
        </div>
      ))}
    </div>
  )
}

function SidebarNavRow({
  item,
  pathname,
  collapsed,
  onNavigate,
}: {
  item: NavEntry
  pathname: string
  collapsed: boolean
  onNavigate?: () => void
}) {
  if (item.disabled || !item.href) {
    return (
      <li>
        <button
          type="button"
          aria-disabled="true"
          title={
            collapsed
              ? `${item.label} (${item.badge ?? "Bald verfügbar"})`
              : item.description
                ? `${item.label}: ${item.description} (folgt im nächsten Schritt)`
                : undefined
          }
          onClick={(event) => event.preventDefault()}
          className={cn(
            "flex min-h-11 w-full cursor-not-allowed items-center gap-3 rounded-md px-3 py-2 text-left text-sm text-slate/80 opacity-85",
            collapsed && "justify-center px-0"
          )}
        >
          <NavIcon name={item.icon} className="size-4 shrink-0" />
          <span className={collapsed ? "sr-only" : "flex-1 truncate"}>
            {item.label}
          </span>
          {!collapsed && item.badge && (
            <span className="rounded-full border border-line-strong bg-paper px-2 py-0.5 text-[0.6875rem] font-medium text-slate">
              {item.badge}
            </span>
          )}
        </button>
      </li>
    )
  }

  const active = isActivePath(pathname, item.href)

  return (
    <li>
      <Link
        href={item.href}
        onClick={onNavigate}
        aria-current={active ? "page" : undefined}
        title={collapsed ? item.label : undefined}
        className={cn(
          "relative flex min-h-11 items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors duration-150 outline-none focus-visible:ring-2 focus-visible:ring-ring",
          collapsed && "justify-center px-0",
          active
            ? "bg-emerald-tint/65 font-semibold text-ink before:absolute before:inset-y-1.5 before:left-0 before:w-[3px] before:rounded-r-full before:bg-emerald dark:bg-emerald-tint dark:text-emerald-tint-fg"
            : "text-slate hover:bg-tint hover:text-ink"
        )}
      >
        <NavIcon
          name={item.icon}
          className={cn(
            "size-4 shrink-0",
            active ? "text-emerald dark:text-emerald-tint-fg" : "text-current"
          )}
        />
        <span className={collapsed ? "sr-only" : "flex-1 truncate"}>
          {item.label}
        </span>
      </Link>
    </li>
  )
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const collapsed = useSyncExternalStore(
    subscribeSidebar,
    getSidebarSnapshot,
    () => false
  )

  const pageLabel = getPageLabel(pathname)
  const phoneItems = NAV_SECTIONS[0].items.filter(
    (entry): entry is NavEntry & { href: string } => Boolean(entry.href)
  )

  return (
    <div className="flex min-h-dvh w-full bg-paper text-ink">
      <a
        href="#inhalt"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:border focus:border-line-strong focus:bg-surface focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-ink"
      >
        Zum Inhalt springen
      </a>

      {/* Desktop-Seitenleiste (CBS SidebarNav-Muster, einklappbar auf Rail) */}
      <aside
        className={cn(
          "sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-line bg-surface transition-[width] duration-200 ease-out-strong lg:flex",
          collapsed ? "w-16" : "w-64"
        )}
      >
        <div className="brand-bar h-[3px] w-full shrink-0" aria-hidden="true" />
        <div
          className={cn(
            "flex h-16 shrink-0 items-center border-b border-line",
            collapsed ? "justify-center px-2" : "px-4"
          )}
        >
          <Link
            href="/"
            aria-label="Secure4You AG, Startseite"
            className="rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {collapsed ? <LogoMark /> : <Logo tone="dark" />}
          </Link>
        </div>

        <nav
          aria-label="Hauptnavigation"
          className="flex-1 overflow-y-auto px-2.5 py-4"
        >
          <SidebarSectionList pathname={pathname} collapsed={collapsed} />
        </nav>

        <div className="shrink-0 border-t border-line p-2">
          <button
            type="button"
            onClick={() => setSidebarCollapsed(!collapsed)}
            aria-label={
              collapsed ? "Navigation ausklappen" : "Navigation einklappen"
            }
            title={collapsed ? "Navigation ausklappen" : "Einklappen"}
            className={cn(
              "flex min-h-10 w-full cursor-pointer items-center gap-2 rounded-md px-3 text-xs font-medium text-slate transition-colors hover:bg-tint hover:text-ink focus-visible:ring-2 focus-visible:ring-ring",
              collapsed ? "justify-center px-0" : "justify-between"
            )}
          >
            {!collapsed && <span>Einklappen</span>}
            {collapsed ? (
              <PanelLeftOpenIcon className="size-4 shrink-0" aria-hidden="true" />
            ) : (
              <PanelLeftCloseIcon className="size-4 shrink-0" aria-hidden="true" />
            )}
          </button>
        </div>
      </aside>

      {/* Hauptspalte: Sticky Top-Leiste, Inhalt und Footer */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 border-b border-line bg-paper/95 backdrop-blur-sm">
          <div className="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-2.5 lg:hidden">
              <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
                <SheetTrigger
                  className="grid size-11 cursor-pointer place-items-center rounded-md border border-line-strong bg-surface text-ink transition-colors hover:bg-tint focus-visible:ring-2 focus-visible:ring-ring"
                  aria-label={
                    drawerOpen ? "Navigation schließen" : "Navigation öffnen"
                  }
                  aria-expanded={drawerOpen}
                >
                  <MenuIcon className="size-5" aria-hidden="true" />
                </SheetTrigger>
                <SheetContent
                  side="left"
                  className="w-72 max-w-[85vw] gap-0 bg-surface p-0"
                >
                  <div
                    className="brand-bar h-[3px] w-full shrink-0"
                    aria-hidden="true"
                  />
                  <SheetHeader className="h-16 justify-center border-b border-line px-4">
                    <SheetTitle className="sr-only">Menü</SheetTitle>
                    <SheetDescription className="sr-only">
                      Navigation im Secure4You-Kundenportal
                    </SheetDescription>
                    <Link
                      href="/"
                      onClick={() => setDrawerOpen(false)}
                      aria-label="Secure4You AG, Startseite"
                    >
                      <Logo tone="dark" />
                    </Link>
                  </SheetHeader>
                  <nav
                    aria-label="Mobile Hauptnavigation"
                    className="flex-1 overflow-y-auto px-3 py-4"
                  >
                    <SidebarSectionList
                      pathname={pathname}
                      collapsed={false}
                      onNavigate={() => setDrawerOpen(false)}
                    />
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
                        onAction={() => setDrawerOpen(false)}
                      />
                    </Suspense>
                  </div>
                </SheetContent>
              </Sheet>

              <Link
                href="/"
                aria-label="Secure4You AG, Startseite"
                className="rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <LogoMark />
              </Link>
            </div>

            <div className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold text-ink">
                {pageLabel}
              </span>
            </div>

            <div className="flex shrink-0 items-center gap-2">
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
              <ThemeToggle surface="bar" />
            </div>
          </div>
        </header>

        <main id="inhalt" className="flex-1 pb-20 md:pb-0">
          {children}
        </main>

        <SiteFooter />
      </div>

      {/* Telefon-Schnellnavigation am unteren Rand (unter 48em / md) */}
      <nav
        aria-label="Schnellnavigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 backdrop-blur-sm md:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
      >
        <ul className="grid grid-cols-3">
          {phoneItems.map((item) => {
            const active = isActivePath(pathname, item.href)
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-14 flex-col items-center justify-center gap-1 px-2 text-xs font-medium transition-colors",
                    active ? "text-emerald" : "text-slate hover:text-ink"
                  )}
                >
                  <NavIcon name={item.icon} className="size-4" />
                  <span>{item.shortLabel}</span>
                </Link>
              </li>
            )
          })}
        </ul>
      </nav>
    </div>
  )
}
