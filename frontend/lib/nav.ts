export type NavIconName = "home" | "file-plus" | "activity" | "mail"

export interface NavEntry {
  href: string | null
  label: string
  shortLabel: string
  icon: NavIconName
  disabled?: boolean
  badge?: string
  description?: string
}

export interface NavSection {
  id: string
  title: string
  items: readonly NavEntry[]
}

export const NAV_SECTIONS: readonly NavSection[] = [
  {
    id: "portal",
    title: "Kundenportal",
    items: [
      {
        href: "/",
        label: "Start",
        shortLabel: "Start",
        icon: "home",
      },
      {
        href: "/antrag",
        label: "Antrag starten",
        shortLabel: "Antrag",
        icon: "file-plus",
      },
      {
        href: "/status",
        label: "Live-Status",
        shortLabel: "Status",
        icon: "activity",
      },
    ],
  },
  {
    id: "kundenbereich",
    title: "Kundenbereich",
    items: [
      {
        href: "/postfach",
        label: "Postfach",
        shortLabel: "Postfach",
        icon: "mail",
        description: "Verträge und Dokumente",
      },
    ],
  },
] as const

export const NAV_ITEMS = [
  { href: "/", label: "Start" },
  { href: "/antrag", label: "Antrag starten" },
  { href: "/status", label: "Live-Status" },
] as const

export function isActivePath(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href)
}

export function getPageLabel(pathname: string): string {
  if (pathname === "/") return "Start"
  if (pathname.startsWith("/antrag")) return "Gesundheitstarif beantragen"
  if (pathname.startsWith("/status")) return "Live-Status"
  if (pathname.startsWith("/postfach")) return "Digitales Postfach"
  if (pathname.startsWith("/dashboard")) return "Dashboard"
  return "Kundenportal"
}
