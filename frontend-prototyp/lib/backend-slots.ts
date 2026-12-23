export const DEMO_CUSTOMER = {
  id: "00000001",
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
} as const

export const RECENT_INSTANCES_STORAGE_KEY = "s4y-prototyp-recent-instances"
export const ACTIVE_INSTANCE_STORAGE_KEY = "s4y_prototyp_active_instance_key"
export const ACTIVE_ANTRAG_META_STORAGE_KEY = "s4y_prototyp_active_antrag_meta"
export const POSTFACH_COUNT_STORAGE_KEY = "s4y_prototyp_postfach_count"

export const BACKEND_SLOTS = {
  baseUrl:
    process.env.NEXT_PUBLIC_API_URL ??
    process.env.NEXT_PUBLIC_BACKEND_URL ??
    "http://localhost:9090",
  displayHost: "localhost:9090",
  stammdatenPath: "/api/prototyp/stammdaten",
  deployCamundaPath: "/api/prototyp/camunda/deploy",
  startAntragPath: "/api/prototyp/antrag/start",
  statusPath: "/api/prototyp/status",
  contractsPath: "/api/prototyp/vertraege",
  tasksPath: "/api/prototyp/tasks",
  completeTaskPath: (taskKey: number | string) => `/api/prototyp/tasks/${taskKey}/complete`,
  mailsPath: "/api/prototyp/mails",
  markMailReadPath: (id: number) => `/api/prototyp/mails/${id}/read`,
  schufaUploadPath: "/api/prototyp/dokument/schufa",
  supportAnfragePath: "/api/prototyp/support",
  cancelContractPath: (id: number) => `/api/prototyp/vertraege/${id}/kuendigen`,
  policyPdfPath: (id: number) => `/api/prototyp/vertraege/${id}/police.pdf`,
} as const

export const CAMUNDA_SLOTS = {
  onboardingProcessId: "BPMS_3_final_prototyp_edit",
  retentionProcessId: "BPA-C-Rueckgewinnung_prototyp",
  supportProcessId: "BPA-C-Support_prototyp",
} as const
