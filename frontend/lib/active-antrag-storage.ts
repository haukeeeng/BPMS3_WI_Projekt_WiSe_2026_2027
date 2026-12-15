import {
  ACTIVE_ANTRAG_META_STORAGE_KEY,
  ACTIVE_INSTANCE_STORAGE_KEY,
  POSTFACH_COUNT_STORAGE_KEY,
  RECENT_INSTANCES_STORAGE_KEY,
} from "@/lib/backend-slots"

export interface ActiveAntragMeta {
  processInstanceKey: number
  tarifName: string
  tarifvariante: string
  zahlungsweise: string
  grundpraemieMonatlich: number
  deckungssumme: number
  vorname: string
  nachname: string
  email?: string
  createdAt: string
}

const ACTIVE_ANTRAEG_EVENT = "s4y-active-antrag-change"

export function saveActiveAntrag(meta: ActiveAntragMeta): void {
  if (typeof window === "undefined") return
  try {
    window.localStorage.setItem(
      ACTIVE_INSTANCE_STORAGE_KEY,
      String(meta.processInstanceKey)
    )
    window.localStorage.setItem(
      ACTIVE_ANTRAG_META_STORAGE_KEY,
      JSON.stringify(meta)
    )
    const rawRecent = window.localStorage.getItem(RECENT_INSTANCES_STORAGE_KEY)
    const parsed = rawRecent ? (JSON.parse(rawRecent) as unknown) : []
    const existing = Array.isArray(parsed)
      ? parsed.filter((entry): entry is number => typeof entry === "number")
      : []
    const next = [
      meta.processInstanceKey,
      ...existing.filter((key) => key !== meta.processInstanceKey),
    ].slice(0, 20)
    window.localStorage.setItem(
      RECENT_INSTANCES_STORAGE_KEY,
      JSON.stringify(next)
    )
    window.dispatchEvent(new Event(ACTIVE_ANTRAEG_EVENT))
  } catch {
    // localStorage kann im privaten Modus deaktiviert sein
  }
}

export function getActiveInstanceKeySnapshot(): string | null {
  if (typeof window === "undefined") return null
  try {
    const direct = window.localStorage
      .getItem(ACTIVE_INSTANCE_STORAGE_KEY)
      ?.trim()
    if (direct && /^\d+$/.test(direct) && Number(direct) > 0) {
      return direct
    }
    const rawRecent = window.localStorage.getItem(RECENT_INSTANCES_STORAGE_KEY)
    const parsed = rawRecent ? (JSON.parse(rawRecent) as unknown) : []
    if (Array.isArray(parsed)) {
      const first = parsed.find(
        (entry): entry is number => typeof entry === "number" && entry > 0
      )
      if (first) return String(first)
    }
  } catch {
    return null
  }
  return null
}

export function readActiveAntragMeta(
  instanceKey?: string | null
): ActiveAntragMeta | null {
  if (typeof window === "undefined") return null
  try {
    const raw = window.localStorage.getItem(ACTIVE_ANTRAG_META_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<ActiveAntragMeta> | null
    if (
      !parsed ||
      typeof parsed.processInstanceKey !== "number" ||
      parsed.processInstanceKey <= 0
    ) {
      return null
    }
    if (instanceKey && String(parsed.processInstanceKey) !== instanceKey) {
      return null
    }
    return parsed as ActiveAntragMeta
  } catch {
    return null
  }
}

export function readRecentInstanceKeys(): number[] {
  if (typeof window === "undefined") return []
  try {
    const raw = window.localStorage.getItem(RECENT_INSTANCES_STORAGE_KEY)
    const parsed = raw ? (JSON.parse(raw) as unknown) : []
    return Array.isArray(parsed)
      ? parsed.filter(
          (entry): entry is number => typeof entry === "number" && entry > 0
        )
      : []
  } catch {
    return []
  }
}

export function savePostfachCount(count: number): void {
  if (typeof window === "undefined") return
  try {
    const normalized = Math.max(0, Math.floor(count))
    window.localStorage.setItem(POSTFACH_COUNT_STORAGE_KEY, String(normalized))
    window.dispatchEvent(new Event(ACTIVE_ANTRAEG_EVENT))
  } catch {
    // localStorage kann im privaten Modus deaktiviert sein
  }
}

export function getPostfachCountSnapshot(): number | null {
  if (typeof window === "undefined") return null
  try {
    const raw = window.localStorage.getItem(POSTFACH_COUNT_STORAGE_KEY)
    if (raw == null) return null
    const parsed = Number.parseInt(raw, 10)
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : null
  } catch {
    return null
  }
}

export function clearActiveAntragStorage(): void {
  if (typeof window === "undefined") return
  try {
    window.localStorage.removeItem(ACTIVE_INSTANCE_STORAGE_KEY)
    window.localStorage.removeItem(ACTIVE_ANTRAG_META_STORAGE_KEY)
    window.localStorage.removeItem(RECENT_INSTANCES_STORAGE_KEY)
    window.localStorage.removeItem(POSTFACH_COUNT_STORAGE_KEY)
    window.dispatchEvent(new Event(ACTIVE_ANTRAEG_EVENT))
  } catch {
    // localStorage kann im privaten Modus deaktiviert sein
  }
}

export function subscribeActiveAntrag(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {}
  const onStorage = (event: StorageEvent) => {
    if (
      event.key === ACTIVE_INSTANCE_STORAGE_KEY ||
      event.key === ACTIVE_ANTRAG_META_STORAGE_KEY ||
      event.key === RECENT_INSTANCES_STORAGE_KEY ||
      event.key === POSTFACH_COUNT_STORAGE_KEY ||
      event.key === null
    ) {
      listener()
    }
  }
  const onCustom = () => listener()
  window.addEventListener("storage", onStorage)
  window.addEventListener(ACTIVE_ANTRAEG_EVENT, onCustom)
  return () => {
    window.removeEventListener("storage", onStorage)
    window.removeEventListener(ACTIVE_ANTRAEG_EVENT, onCustom)
  }
}
