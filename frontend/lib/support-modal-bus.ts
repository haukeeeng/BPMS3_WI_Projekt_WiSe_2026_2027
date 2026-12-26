export type SupportKategorie =
  | "Korrekturwunsch zu eingelesenen Daten"
  | "Frage zu Vertrag oder Tarif"
  | "Technisches Problem"

export const SUPPORT_KATEGORIEN: readonly SupportKategorie[] = [
  "Korrekturwunsch zu eingelesenen Daten",
  "Frage zu Vertrag oder Tarif",
  "Technisches Problem",
]

export interface SupportModalPrefill {
  kategorie?: SupportKategorie
  vertragId?: string
  kundenName?: string
  kundenEmail?: string
  nachricht?: string
}

const SUPPORT_MODAL_EVENT = "s4y-open-support-modal"

export function openSupportModal(prefill?: SupportModalPrefill): void {
  if (typeof window === "undefined") return
  window.dispatchEvent(
    new CustomEvent<SupportModalPrefill>(SUPPORT_MODAL_EVENT, {
      detail: prefill ?? {},
    })
  )
}

export function subscribeSupportModalOpen(
  handler: (prefill: SupportModalPrefill) => void
): () => void {
  if (typeof window === "undefined") return () => {}
  const listener = (event: Event) => {
    const customEvent = event as CustomEvent<SupportModalPrefill | undefined>
    handler(customEvent.detail ?? {})
  }
  window.addEventListener(SUPPORT_MODAL_EVENT, listener)
  return () => {
    window.removeEventListener(SUPPORT_MODAL_EVENT, listener)
  }
}
