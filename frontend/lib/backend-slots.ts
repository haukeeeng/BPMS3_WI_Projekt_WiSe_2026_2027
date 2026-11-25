/**
 * Zentrale, deklarative Platzhalter-Konfiguration für den Kunden-Self-Service,
 * das Spring-Boot-/Kotlin-Backend (Port 9090) und Camunda 8.
 *
 * Hinweis: Aktuell rein deklarativ ohne aktive HTTP-Aufrufe.
 * Bei der Backend-Anbindung werden alle Kunden-Requests serverseitig gegen die
 * verifizierte Kunden-ID autorisiert (Kundenisolation / Schutz vor BOLA).
 */

export const DEMO_CUSTOMER = {
  id: "K-2026-10482",
  name: "Mara Lindqvist",
  initials: "ML",
  email: "mara.lindqvist@example.de",
  address: "Rheinauhafen · Köln",
  city: "Köln",
} as const

export const BACKEND_SLOTS = {
  baseUrl: process.env.NEXT_PUBLIC_BACKEND_URL ?? "http://localhost:9090",
  displayHost: "localhost:9090",
  endpoints: {
    /** Startet die Camunda-8-Prozessinstanz `s4y-onboarding-process` für den angemeldeten Kunden. */
    createApplication: "POST /api/applications",
    /** Liefert serverseitig gefiltert ausschließlich Vorgänge der eigenen `customerId`. */
    listOwnProcesses: "GET /api/customers/me/processes",
    /** Prüft Besitzrecht + 14-Tage-Frist und korreliert die Message `msg_widerruf`. */
    revokeProcess: "POST /api/processes/{processInstanceKey}/revoke",
  },
} as const

export const CAMUNDA_SLOTS = {
  onboardingProcessId: "s4y-onboarding-process",
  revocationMessageName: "msg_widerruf",
  revocationFormKey: "camunda-form:widerruf-v1",
} as const
