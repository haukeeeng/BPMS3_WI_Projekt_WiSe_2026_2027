export const CBS_THEME_KEY = "cbs-theme"

export type ThemePreference = "system" | "light" | "dark"
export type ResolvedTheme = "light" | "dark"

export interface ThemeSnapshot {
  preference: ThemePreference
  resolvedTheme: ResolvedTheme
}

export const SERVER_THEME_SNAPSHOT: ThemeSnapshot = {
  preference: "system",
  resolvedTheme: "light",
}

/**
 * Inline-Skript fuer <head>: setzt data-theme vor dem ersten Paint,
 * damit im Dunkel- oder System-Modus kein heller Blitz entsteht.
 */
export const THEME_INIT_SCRIPT = `(function(){try{var k='${CBS_THEME_KEY}';var p=localStorage.getItem(k);var d=p==='dark'||(p!=='light'&&window.matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.dataset.theme=d?'dark':'light';}catch(e){}})();`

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
    if (raw === "light" || raw === "dark" || raw === "system") {
      return raw
    }
  } catch {
    // Ignorieren, falls Storage blockiert ist
  }
  return "system"
}

function resolvePreference(preference: ThemePreference): ResolvedTheme {
  if (preference === "light" || preference === "dark") {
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
  applyTheme(resolvedTheme === "dark" ? "light" : "dark")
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
