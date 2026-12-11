export const CBS_THEME_KEY = "cbs-theme"

export type ThemePreference =
  | "system"
  | "light"
  | "dark"
  | "tanne"
  | "mitternacht"
  | "creme"

export type ResolvedTheme =
  | "light"
  | "dark"
  | "tanne"
  | "mitternacht"
  | "creme"

export interface ThemeOption {
  value: ThemePreference
  label: string
  hint: string
  swatchBg: string
  swatchAccent: string
}

export const THEME_OPTIONS: readonly ThemeOption[] = [
  {
    value: "system",
    label: "System",
    hint: "Geräteeinstellung",
    swatchBg: "#FFFFFF",
    swatchAccent: "#000000",
  },
  {
    value: "light",
    label: "Hell",
    hint: "Klassisches CBS-Hell",
    swatchBg: "#FFFFFF",
    swatchAccent: "#014D50",
  },
  {
    value: "dark",
    label: "Dunkel",
    hint: "Reines Schwarz",
    swatchBg: "#000000",
    swatchAccent: "#50C8B4",
  },
  {
    value: "tanne",
    label: "Tanne",
    hint: "Deep Pine Brand",
    swatchBg: "#041A1C",
    swatchAccent: "#50C8B4",
  },
  {
    value: "mitternacht",
    label: "Mitternacht",
    hint: "Policen-Navy",
    swatchBg: "#060E1C",
    swatchAccent: "#E6FF00",
  },
  {
    value: "creme",
    label: "Creme",
    hint: "Editorial-Hell",
    swatchBg: "#FEFCEB",
    swatchAccent: "#1E32FA",
  },
] as const

export interface ThemeSnapshot {
  preference: ThemePreference
  resolvedTheme: ResolvedTheme
}

export const SERVER_THEME_SNAPSHOT: ThemeSnapshot = {
  preference: "system",
  resolvedTheme: "light",
}

export function isThemePreference(
  value: string | null
): value is ThemePreference {
  return (
    value === "system" ||
    value === "light" ||
    value === "dark" ||
    value === "tanne" ||
    value === "mitternacht" ||
    value === "creme"
  )
}

export function isDarkTheme(theme: ResolvedTheme): boolean {
  return theme === "dark" || theme === "tanne" || theme === "mitternacht"
}

/**
 * Inline-Skript fuer <head>: setzt data-theme vor dem ersten Paint,
 * damit im Dunkel- oder System-Modus kein heller Blitz entsteht.
 */
export const THEME_INIT_SCRIPT = `(function(){try{var k='${CBS_THEME_KEY}';var p=localStorage.getItem(k);var t=(p==='light'||p==='dark'||p==='tanne'||p==='mitternacht'||p==='creme')?p:(window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');document.documentElement.dataset.theme=t;}catch(e){}})();`

const DARK_MEDIA_QUERY = "(prefers-color-scheme: dark)"
const snapshotCache = new Map<string, ThemeSnapshot>()
const listeners = new Set<() => void>()

function getCachedSnapshot(
  preference: ThemePreference,
  resolvedTheme: ResolvedTheme
): ThemeSnapshot {
  const key = `${preference}:${resolvedTheme}`
  const existing = snapshotCache.get(key)
  if (existing) {
    return existing
  }
  const next: ThemeSnapshot = { preference, resolvedTheme }
  snapshotCache.set(key, next)
  return next
}

function readStoredPreference(): ThemePreference {
  try {
    const raw = window.localStorage.getItem(CBS_THEME_KEY)
    if (isThemePreference(raw)) {
      return raw
    }
  } catch {
    // Ignorieren, falls Storage blockiert ist
  }
  return "system"
}

function resolvePreference(preference: ThemePreference): ResolvedTheme {
  if (preference !== "system") {
    return preference
  }
  return window.matchMedia(DARK_MEDIA_QUERY).matches ? "dark" : "light"
}

function notifyListeners() {
  for (const listener of listeners) {
    listener()
  }
}

export function getThemeSnapshot(): ThemeSnapshot {
  if (typeof window === "undefined") {
    return SERVER_THEME_SNAPSHOT
  }
  const preference = readStoredPreference()
  const resolvedTheme = resolvePreference(preference)
  return getCachedSnapshot(preference, resolvedTheme)
}

export function applyTheme(preference: ThemePreference) {
  if (typeof window === "undefined") {
    return
  }
  try {
    window.localStorage.setItem(CBS_THEME_KEY, preference)
  } catch {
    // Ignorieren, falls Storage blockiert ist
  }
  document.documentElement.dataset.theme = resolvePreference(preference)
  notifyListeners()
}

export function toggleTheme() {
  const { resolvedTheme } = getThemeSnapshot()
  applyTheme(isDarkTheme(resolvedTheme) ? "light" : "dark")
}

export function subscribeTheme(listener: () => void): () => void {
  listeners.add(listener)

  if (typeof window === "undefined") {
    return () => {
      listeners.delete(listener)
    }
  }

  const mediaQuery = window.matchMedia(DARK_MEDIA_QUERY)
  const handleMediaChange = () => {
    const preference = readStoredPreference()
    if (preference === "system") {
      document.documentElement.dataset.theme = resolvePreference("system")
      notifyListeners()
    }
  }
  const handleStorageChange = (event: StorageEvent) => {
    if (event.key === CBS_THEME_KEY || event.key === null) {
      document.documentElement.dataset.theme = resolvePreference(
        readStoredPreference()
      )
      notifyListeners()
    }
  }

  mediaQuery.addEventListener("change", handleMediaChange)
  window.addEventListener("storage", handleStorageChange)

  return () => {
    listeners.delete(listener)
    mediaQuery.removeEventListener("change", handleMediaChange)
    window.removeEventListener("storage", handleStorageChange)
  }
}
