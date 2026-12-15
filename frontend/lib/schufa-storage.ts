export interface StoredSchufaRecord {
  processInstanceKey?: number
  vertragsId?: number
  dokumentName: string
  vollstaendigerName?: string | null
  vorname?: string | null
  nachname?: string | null
  geburtsdatum?: string | null
  bonitaetsScore: number | null
  bonitaetsScoreBasis?: number | null
  ausstellungsdatum?: string | null
  negativmerkmale: string
  negativmerkmaleVorhanden?: boolean
  hinweise?: string[]
  korrekturHinweis?: string
  uploadedAt: string
}

const SCHUFA_STORAGE_KEY = "s4y_schufa_records_v1"

function readAllRecords(): StoredSchufaRecord[] {
  if (typeof window === "undefined") return []
  try {
    const raw = window.localStorage.getItem(SCHUFA_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as unknown
    return Array.isArray(parsed)
      ? parsed.filter(
          (entry): entry is StoredSchufaRecord =>
            Boolean(entry) &&
            typeof entry === "object" &&
            typeof (entry as StoredSchufaRecord).dokumentName === "string"
        )
      : []
  } catch {
    return []
  }
}

function writeAllRecords(records: StoredSchufaRecord[]): void {
  if (typeof window === "undefined") return
  try {
    window.localStorage.setItem(
      SCHUFA_STORAGE_KEY,
      JSON.stringify(records.slice(0, 40))
    )
  } catch {
    // localStorage kann im privaten Modus deaktiviert sein
  }
}

export function saveSchufaForProcessInstance(
  processInstanceKey: number,
  record: Omit<StoredSchufaRecord, "processInstanceKey">
): void {
  if (!Number.isFinite(processInstanceKey) || processInstanceKey <= 0) return
  const existing = readAllRecords().filter(
    (entry) => entry.processInstanceKey !== processInstanceKey
  )
  writeAllRecords([
    {
      ...record,
      processInstanceKey,
    },
    ...existing,
  ])
}

export function linkSchufaToVertragId(
  processInstanceKey: number,
  vertragsId: number
): void {
  if (
    !Number.isFinite(processInstanceKey) ||
    processInstanceKey <= 0 ||
    !Number.isFinite(vertragsId) ||
    vertragsId <= 0
  ) {
    return
  }
  const records = readAllRecords()
  let changed = false
  const updated = records.map((entry) => {
    if (
      entry.processInstanceKey === processInstanceKey &&
      entry.vertragsId !== vertragsId
    ) {
      changed = true
      return { ...entry, vertragsId }
    }
    return entry
  })
  if (changed) {
    writeAllRecords(updated)
  }
}

export function getSchufaForContract(
  vertragsId?: number | null,
  processInstanceKey?: number | null
): StoredSchufaRecord | null {
  const records = readAllRecords()
  if (typeof vertragsId === "number" && vertragsId > 0) {
    const byVertrag = records.find((entry) => entry.vertragsId === vertragsId)
    if (byVertrag) return byVertrag
  }
  if (typeof processInstanceKey === "number" && processInstanceKey > 0) {
    const byInstance = records.find(
      (entry) => entry.processInstanceKey === processInstanceKey
    )
    if (byInstance) return byInstance
  }
  return null
}

export function clearAllSchufaStorage(): void {
  if (typeof window === "undefined") return
  try {
    window.localStorage.removeItem(SCHUFA_STORAGE_KEY)
  } catch {
    // localStorage kann im privaten Modus deaktiviert sein
  }
}
