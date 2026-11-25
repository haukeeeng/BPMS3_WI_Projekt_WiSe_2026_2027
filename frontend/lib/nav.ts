export const NAV_ITEMS = [
  { href: "/", label: "Start" },
  { href: "/antrag", label: "Antrag starten" },
  { href: "/status", label: "Live-Status" },
] as const

export function isActivePath(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href)
}
