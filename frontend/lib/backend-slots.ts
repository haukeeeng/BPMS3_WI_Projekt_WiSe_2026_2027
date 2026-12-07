/**
 * Zentrale Konfiguration für den Kunden-Self-Service,
 * das Spring-Boot-/Kotlin-Backend (Port 9090) und Camunda 8.
 *
 * Hinweis: `POST /api/antrag/start` ist für den 1-Pfad Happy Path live angebunden.
 * Die Vorgangsliste und der 14-Tage-Widerruf (`msg_widerruf`) bleiben vorerst
 * deklarative Slots für den nächsten Integrationsschritt.
 */

export const DEMO_CUSTOMER = {
  id: "K-2026-10482",
  name: "Mara Lindqvist",
  firstName: "Mara",
  lastName: "Lindqvist",
  birthDate: "1991-04-12",
  initials: "ML",
  email: "mara.lindqvist@example.de",
  address: "Rheinauhafen, Köln",
  city: "Köln",
} as const

export const BACKEND_SLOTS = {
  baseUrl:
    process.env.NEXT_PUBLIC_API_URL ??
    process.env.NEXT_PUBLIC_BACKEND_URL ??
    "http://localhost:9090",
  displayHost: "localhost:9090",
  startAntragPath: "/api/antrag/start",
  endpoints: {
    /** Startet die Camunda-8-Prozessinstanz `Uebung-BPA-C` über Spring Boot. */
    createApplication: "POST /api/antrag/start",
    /** Liefert serverseitig gefiltert ausschließlich Vorgänge der eigenen `customerId`. */
    listOwnProcesses: "GET /api/customers/me/processes",
    /** Prüft Besitzrecht + 14-Tage-Frist und korreliert die Message `msg_widerruf`. */
    revokeProcess: "POST /api/processes/{processInstanceKey}/revoke",
  },
} as const

export const CAMUNDA_SLOTS = {
  onboardingProcessId: "Uebung-BPA-C",
  revocationMessageName: "msg_widerruf",
  revocationFormKey: "camunda-form:widerruf-v1",
} as const
