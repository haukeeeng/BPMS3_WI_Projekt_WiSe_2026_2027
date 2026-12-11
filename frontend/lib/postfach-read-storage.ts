export const POSTFACH_READ_IDS_STORAGE_KEY = "s4y_postfach_read_ids"
export const POSTFACH_KNOWN_IDS_STORAGE_KEY = "s4y_postfach_known_ids"

const POSTFACH_READ_EVENT = "s4y-postfach-read-change"

function parseIdArray(raw: string | null): number[] {
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []
    const seen = new Set<number>()
    const result: number[] = []
    for (const entry of parsed) {
      if (
        typeof entry === "number" &&
        Number.isInteger(entry) &&
        entry > 0 &&
        !seen.has(entry)
      ) {
        seen.add(entry)
        result.push(entry)
      }
    }
    return result
  } catch {
    return []
  }
}

function normalizePositiveIds(ids: number[]): number[] {
  const seen = new Set<number>()
  const result: number[] = []
  for (const id of ids) {
    if (Number.isInteger(id) && id > 0 && !seen.has(id)) {
      seen.add(id)
      result.push(id)
    }
  }
  return result
}

export function getReadPostfachIdsRawSnapshot(): string {
  if (typeof window === "undefined") return "[]"
  try {
    return window.localStorage.getItem(POSTFACH_READ_IDS_STORAGE_KEY) ?? "[]"
  } catch {
    return "[]"
  }
}

export function parseReadPostfachIds(raw: string): Set<number> {
  return new Set(parseIdArray(raw))
}

export function hasKnownPostfachIds(): boolean {
  if (typeof window === "undefined") return false
  try {
    return window.localStorage.getItem(POSTFACH_KNOWN_IDS_STORAGE_KEY) !== null
  } catch {
    return false
  }
}

export function saveKnownPostfachIds(ids: number[]): void {
  if (typeof window === "undefined") return
  try {
    const normalized = normalizePositiveIds(ids)
    window.localStorage.setItem(
      POSTFACH_KNOWN_IDS_STORAGE_KEY,
      JSON.stringify(normalized)
    )
    window.dispatchEvent(new Event(POSTFACH_READ_EVENT))
  } catch {
    // localStorage kann im privaten Modus deaktiviert sein
  }
}

export function getUnreadPostfachCountSnapshot(): number {
  if (typeof window === "undefined") return 0
  try {
    const known = parseIdArray(
      window.localStorage.getItem(POSTFACH_KNOWN_IDS_STORAGE_KEY)
    )
    if (known.length === 0) return 0
    const readSet = new Set(
      parseIdArray(window.localStorage.getItem(POSTFACH_READ_IDS_STORAGE_KEY))
    )
    let unread = 0
    for (const id of known) {
      if (!readSet.has(id)) unread += 1
    }
    return unread
  } catch {
    return 0
  }
}

export function markPostfachIdRead(id: number): void {
  if (typeof window === "undefined") return
  if (!Number.isInteger(id) || id <= 0) return
  try {
    const existing = parseIdArray(
      window.localStorage.getItem(POSTFACH_READ_IDS_STORAGE_KEY)
    )
    if (existing.includes(id)) return
    const next = [...existing, id]
    window.localStorage.setItem(
      POSTFACH_READ_IDS_STORAGE_KEY,
      JSON.stringify(next)
    )
    window.dispatchEvent(new Event(POSTFACH_READ_EVENT))
  } catch {
    // localStorage kann im privaten Modus deaktiviert sein
  }
}

export function markAllPostfachIdsRead(ids: number[]): void {
  if (typeof window === "undefined") return
  try {
    const existing = parseIdArray(
      window.localStorage.getItem(POSTFACH_READ_IDS_STORAGE_KEY)
    )
    const next = normalizePositiveIds([...existing, ...ids])
    window.localStorage.setItem(
      POSTFACH_READ_IDS_STORAGE_KEY,
      JSON.stringify(next)
    )
    window.dispatchEvent(new Event(POSTFACH_READ_EVENT))
  } catch {
    // localStorage kann im privaten Modus deaktiviert sein
  }
}

export function subscribePostfachRead(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {}
  const onStorage = (event: StorageEvent) => {
    if (
      event.key === POSTFACH_READ_IDS_STORAGE_KEY ||
      event.key === POSTFACH_KNOWN_IDS_STORAGE_KEY ||
      event.key === null
    ) {
      listener()
    }
  }
  const onCustom = () => listener()
  window.addEventListener("storage", onStorage)
  window.addEventListener(POSTFACH_READ_EVENT, onCustom)
  return () => {
    window.removeEventListener("storage", onStorage)
    window.removeEventListener(POSTFACH_READ_EVENT, onCustom)
  }
}
