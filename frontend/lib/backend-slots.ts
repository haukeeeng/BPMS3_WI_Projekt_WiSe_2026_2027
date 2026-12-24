/**
 * Zentrale Konfiguration für den Kunden-Self-Service,
 * das Spring-Boot-/Kotlin-Backend (Port 9090) und Camunda 8.
 */

export const DEMO_CUSTOMER = {
  id: "K-2026-10482",
  name: "Mara Lindqvist",
  firstName: "Mara",
  lastName: "Lindqvist",
  birthDate: "1991-04-12",
  initials: "ML",
  email: "mara.lindqvist@example.de",
  address: "Rheinauhafen 1, 50678 Köln",
  street: "Rheinauhafen",
  houseNumber: "1",
  postalCode: "50678",
  city: "Köln",
  berufsgruppe: "Angestellt",
  iban: "DE89370400440532013000",
  heightCm: "172",
  weightKg: "64",
} as const

export const RECENT_INSTANCES_STORAGE_KEY = "s4y-recent-instances"
export const ACTIVE_INSTANCE_STORAGE_KEY = "s4y_active_instance_key"
export const ACTIVE_ANTRAG_META_STORAGE_KEY = "s4y_active_antrag_meta"
export const POSTFACH_COUNT_STORAGE_KEY = "s4y_postfach_count"

export const BACKEND_SLOTS = {
  baseUrl:
    process.env.NEXT_PUBLIC_API_URL ??
    process.env.NEXT_PUBLIC_BACKEND_URL ??
    "http://localhost:9090",
  displayHost: "localhost:9090",
  startAntragPath: "/api/antrag/start",
  statusPath: "/api/antrag/status",
  contractsPath: "/api/antrag/vertraege",
  stammdatenPath: "/api/antrag/stammdaten",
  camundaDeployPath: "/api/antrag/camunda/deploy",
  schufaUploadPath: "/api/antrag/dokument/schufa",
  supportAnfragePath: "/api/support/anfrage",
  widerruf30sPath: (instanceKey: number | string) =>
    `/api/antrag/status/${instanceKey}/widerrufen`,
  cancelContractPath: (id: number) => `/api/antrag/vertraege/${id}/kuendigen`,
  policyPdfPath: (id: number) => `/api/antrag/vertraege/${id}/police.pdf`,
  endpoints: {
    createApplication: "POST /api/antrag/start",
    listPublicCatalog: "GET /api/antrag/stammdaten",
    deployCamundaModels: "POST /api/antrag/camunda/deploy",
    listOwnProcesses: "GET /api/antrag/vertraege",
    deleteAllContracts: "DELETE /api/antrag/vertraege",
    downloadPolicyPdf: "GET /api/antrag/vertraege/{id}/police.pdf",
    revoke30sWindow: "POST /api/antrag/status/{instanceKey}/widerrufen",
    revokeProcess: "POST /api/antrag/vertraege/{id}/kuendigen",
  },
} as const

export const CAMUNDA_SLOTS = {
  onboardingProcessId: "BPMS_3_final_prototyp_edit",
  legacyOnboardingProcessId: "BPA-C-Online-Gesundheit",
  retentionProcessId: "BPA-C-Rueckgewinnung",
  supportProcessId: "BPA-C-Support",
  revocationMessageName: "msg_widerruf",
  revocationFormKey: "Form_prototyp_widerruf",
} as const
