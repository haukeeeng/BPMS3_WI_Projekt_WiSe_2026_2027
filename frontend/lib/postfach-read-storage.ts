import { readRecentInstanceKeys } from "@/lib/active-antrag-storage"
import { BACKEND_SLOTS } from "@/lib/backend-slots"

export const POSTFACH_READ_IDS_STORAGE_KEY = "s4y_postfach_read_ids"
export const POSTFACH_KNOWN_IDS_STORAGE_KEY = "s4y_postfach_known_ids"
export const POSTFACH_KNOWN_STATUSES_STORAGE_KEY =
  "s4y_postfach_known_statuses_v1"
export const BROWSER_NOTIFICATIONS_PREF_STORAGE_KEY =
  "s4y_browser_notifications_enabled"

const POSTFACH_READ_EVENT = "s4y-postfach-read-change"
const POSTFACH_STATUS_CHANGE_EVENT = "s4y-postfach-status-change"
const POSTFACH_CONTRACTS_UPDATED_EVENT = "s4y-postfach-contracts-updated"
const BROWSER_NOTIFICATIONS_PREF_EVENT = "s4y-browser-notifications-pref-change"

export interface ContractStatusChange {
  vertragsId: number
  previousStatus: string
  nextStatus: string
  tarifName?: string | null
}

const inFlightContractFetches = new Map<
  string,
  Promise<VisiblePostfachContractsResult<{ vertragsId: number }>>
>()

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

function readKnownStatusMap(): Record<string, string> {
  if (typeof window === "undefined") return {}
  try {
    const raw = window.localStorage.getItem(POSTFACH_KNOWN_STATUSES_STORAGE_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as unknown
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {}
    }
    const result: Record<string, string> = {}
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v === "string" && v.trim()) {
        result[k] = v.trim()
      }
    }
    return result
  } catch {
    return {}
  }
}

function writeKnownStatusMap(map: Record<string, string>): void {
  if (typeof window === "undefined") return
  try {
    window.localStorage.setItem(
      POSTFACH_KNOWN_STATUSES_STORAGE_KEY,
      JSON.stringify(map)
    )
  } catch {
    // localStorage kann im privaten Modus deaktiviert sein
  }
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

export function computeUnreadPostfachCount(
  contractIds: number[],
  readIdsRaw: string
): number {
  const readSet = parseReadPostfachIds(readIdsRaw)
  let unread = 0
  for (const id of contractIds) {
    if (Number.isInteger(id) && id > 0 && !readSet.has(id)) {
      unread += 1
    }
  }
  return unread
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

export function markPostfachIdsUnread(ids: number[]): void {
  if (typeof window === "undefined") return
  if (ids.length === 0) return
  try {
    const toUnread = new Set(ids)
    const existing = parseIdArray(
      window.localStorage.getItem(POSTFACH_READ_IDS_STORAGE_KEY)
    )
    const next = existing.filter((entry) => !toUnread.has(entry))
    if (next.length === existing.length) return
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

function trackContractStatusChanges(
  items: { vertragsId: number; vertragsstatus?: string; tarifName?: string | null }[]
): void {
  if (typeof window === "undefined") return
  const previousMap = readKnownStatusMap()
  const nextMap: Record<string, string> = {}
  const changes: ContractStatusChange[] = []

  for (const item of items) {
    const key = String(item.vertragsId)
    const nextStatus = item.vertragsstatus?.trim()
    if (!nextStatus) continue
    nextMap[key] = nextStatus

    const prevStatus = previousMap[key]
    if (prevStatus && prevStatus !== nextStatus) {
      changes.push({
        vertragsId: item.vertragsId,
        previousStatus: prevStatus,
        nextStatus,
        tarifName: item.tarifName,
      })
    }
  }

  writeKnownStatusMap(nextMap)

  if (changes.length > 0) {
    markPostfachIdsUnread(changes.map((c) => c.vertragsId))
    window.dispatchEvent(
      new CustomEvent<ContractStatusChange[]>(POSTFACH_STATUS_CHANGE_EVENT, {
        detail: changes,
      })
    )
    window.dispatchEvent(new Event(POSTFACH_CONTRACTS_UPDATED_EVENT))
  }
}

export type VisiblePostfachContractsResult<T extends { vertragsId: number }> =
  | { ok: true; items: T[] }
  | { ok: false; message: string }

/**
 * Gemeinsame Quelle für sichtbare Verträge im Header-Badge und im Digitalen Postfach.
 * Filtert bei vorhandener Clerk-E-Mail konsistent über E-Mail + lokale Vorgangs-Keys,
 * erkennt Statuswechsel und synchronisiert `s4y_postfach_known_ids` automatisch.
 */
export async function fetchVisiblePostfachContracts<
  T extends { vertragsId: number; vertragsstatus?: string; tarifName?: string | null },
>(clerkEmail?: string | null): Promise<VisiblePostfachContractsResult<T>> {
  const cleanEmail = clerkEmail?.trim() ?? ""
  const recentKeys = readRecentInstanceKeys()
  const cacheKey = `${cleanEmail}|${recentKeys.join(",")}`

  const existing = inFlightContractFetches.get(cacheKey)
  if (existing) {
    return existing as Promise<VisiblePostfachContractsResult<T>>
  }

  const run = (async (): Promise<VisiblePostfachContractsResult<T>> => {
    try {
      if (cleanEmail) {
        const params = new URLSearchParams()
        params.set("email", cleanEmail)
        if (recentKeys.length > 0) {
          params.set("keys", recentKeys.join(","))
        }
        const filteredRes = await fetch(
          `${BACKEND_SLOTS.baseUrl}${BACKEND_SLOTS.contractsPath}?${params.toString()}`,
          { cache: "no-store" }
        )
        if (filteredRes.ok) {
          const filteredData = (await filteredRes.json()) as T[]
          if (Array.isArray(filteredData) && filteredData.length > 0) {
            const sorted = [...filteredData].sort(
              (a, b) => b.vertragsId - a.vertragsId
            )
            trackContractStatusChanges(sorted)
            saveKnownPostfachIds(sorted.map((item) => item.vertragsId))
            return { ok: true, items: sorted }
          }
        }
      }

      const response = await fetch(
        `${BACKEND_SLOTS.baseUrl}${BACKEND_SLOTS.contractsPath}`,
        { cache: "no-store" }
      )
      if (!response.ok) {
        return {
          ok: false,
          message: `Vertragsdaten konnten nicht geladen werden (HTTP ${response.status}).`,
        }
      }
      const data = (await response.json()) as T[]
      const sorted = Array.isArray(data)
        ? [...data].sort((a, b) => b.vertragsId - a.vertragsId)
        : []
      trackContractStatusChanges(sorted)
      saveKnownPostfachIds(sorted.map((item) => item.vertragsId))
      return { ok: true, items: sorted }
    } catch {
      return {
        ok: false,
        message: "Der Vertragsdienst ist derzeit nicht erreichbar.",
      }
    } finally {
      inFlightContractFetches.delete(cacheKey)
    }
  })()

  inFlightContractFetches.set(
    cacheKey,
    run as Promise<VisiblePostfachContractsResult<{ vertragsId: number }>>
  )
  return run
}

export async function syncVisiblePostfachUnread(
  clerkEmail?: string | null
): Promise<void> {
  await fetchVisiblePostfachContracts<{
    vertragsId: number
    vertragsstatus?: string
    tarifName?: string | null
  }>(clerkEmail)
}

export function clearAllPostfachStorage(): void {
  if (typeof window === "undefined") return
  try {
    window.localStorage.removeItem(POSTFACH_READ_IDS_STORAGE_KEY)
    window.localStorage.removeItem(POSTFACH_KNOWN_STATUSES_STORAGE_KEY)
    window.localStorage.setItem(POSTFACH_KNOWN_IDS_STORAGE_KEY, "[]")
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

export function subscribeContractStatusChanges(
  listener: (changes: ContractStatusChange[]) => void
): () => void {
  if (typeof window === "undefined") return () => {}
  const handler = (event: Event) => {
    const custom = event as CustomEvent<ContractStatusChange[] | undefined>
    if (Array.isArray(custom.detail) && custom.detail.length > 0) {
      listener(custom.detail)
    }
  }
  window.addEventListener(POSTFACH_STATUS_CHANGE_EVENT, handler)
  return () => {
    window.removeEventListener(POSTFACH_STATUS_CHANGE_EVENT, handler)
  }
}

export function subscribePostfachContractsUpdated(
  listener: () => void
): () => void {
  if (typeof window === "undefined") return () => {}
  window.addEventListener(POSTFACH_CONTRACTS_UPDATED_EVENT, listener)
  return () => {
    window.removeEventListener(POSTFACH_CONTRACTS_UPDATED_EVENT, listener)
  }
}

export function getBrowserNotificationsEnabledSnapshot(): boolean {
  if (typeof window === "undefined") return false
  try {
    if (
      window.localStorage.getItem(BROWSER_NOTIFICATIONS_PREF_STORAGE_KEY) !==
      "true"
    ) {
      return false
    }
    return (
      typeof Notification !== "undefined" &&
      Notification.permission === "granted"
    )
  } catch {
    return false
  }
}

export function setBrowserNotificationsEnabled(enabled: boolean): void {
  if (typeof window === "undefined") return
  try {
    if (enabled) {
      window.localStorage.setItem(BROWSER_NOTIFICATIONS_PREF_STORAGE_KEY, "true")
    } else {
      window.localStorage.removeItem(BROWSER_NOTIFICATIONS_PREF_STORAGE_KEY)
    }
    window.dispatchEvent(new Event(BROWSER_NOTIFICATIONS_PREF_EVENT))
  } catch {
    // localStorage kann im privaten Modus deaktiviert sein
  }
}

export function subscribeBrowserNotificationsPref(
  listener: () => void
): () => void {
  if (typeof window === "undefined") return () => {}
  const onStorage = (event: StorageEvent) => {
    if (
      event.key === BROWSER_NOTIFICATIONS_PREF_STORAGE_KEY ||
      event.key === null
    ) {
      listener()
    }
  }
  const onCustom = () => listener()
  window.addEventListener("storage", onStorage)
  window.addEventListener(BROWSER_NOTIFICATIONS_PREF_EVENT, onCustom)
  return () => {
    window.removeEventListener("storage", onStorage)
    window.removeEventListener(BROWSER_NOTIFICATIONS_PREF_EVENT, onCustom)
  }
}
