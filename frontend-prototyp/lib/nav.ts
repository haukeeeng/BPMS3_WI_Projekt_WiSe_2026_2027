export type NavIconName = "home" | "file-plus" | "activity" | "shield" | "mail"

export interface NavEntry {
  href: string
  label: string
  shortLabel: string
  icon: NavIconName
  description?: string
}

export const NAV_ITEMS: readonly NavEntry[] = [
  { href: "/", label: "Start", shortLabel: "Start", icon: "home" },
  { href: "/antrag", label: "Antrag (5 Sparten)", shortLabel: "Antrag", icon: "file-plus" },
  { href: "/status", label: "Live-BPMN-Status", shortLabel: "Status", icon: "activity" },
  { href: "/dashboard", label: "Sachbearbeitung", shortLabel: "Prüfung", icon: "shield" },
  { href: "/postfach", label: "Postfach & Mails", shortLabel: "Postfach", icon: "mail" },
] as const

export function isActivePath(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href)
}

export function getPageLabel(pathname: string): string {
  if (pathname === "/") return "Start"
  if (pathname.startsWith("/antrag")) return "Antrag erfassen (alle 5 Sparten)"
  if (pathname.startsWith("/status")) return "Live-BPMN-Tracker"
  if (pathname.startsWith("/dashboard")) return "Sachbearbeitung & User-Tasks"
  if (pathname.startsWith("/postfach")) return "Digitales Postfach & E-Mails"
  return "BPMS 3 Prototyp"
}
