"use client"

import { useUser } from "@clerk/nextjs"
import Link from "next/link"
import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react"
import { createPortal } from "react-dom"
import {
  AlertCircleIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  BellIcon,
  BellRingIcon,
  CheckCheckIcon,
  ClockIcon,
  DownloadIcon,
  ExternalLinkIcon,
  FileSearchIcon,
  FileTextIcon,
  FileX2Icon,
  LifeBuoyIcon,
  LockIcon,
  MailIcon,
  PrinterIcon,
  RefreshCwIcon,
  SearchIcon,
  ShieldCheckIcon,
  SparklesIcon,
  Trash2Icon,
  XCircleIcon,
  XIcon,
} from "lucide-react"
import { toast } from "sonner"

import { Logo } from "@/components/brand/logo"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { clearActiveAntragStorage } from "@/lib/active-antrag-storage"
import { BACKEND_SLOTS } from "@/lib/backend-slots"
import { isClerkConfigured } from "@/lib/clerk-config"
import {
  clearAllPostfachStorage,
  computeUnreadPostfachCount,
  fetchVisiblePostfachContracts,
  getBrowserNotificationsEnabledSnapshot,
  getReadPostfachIdsRawSnapshot,
  markAllPostfachIdsRead,
  markPostfachIdRead,
  parseReadPostfachIds,
  setBrowserNotificationsEnabled,
  subscribeBrowserNotificationsPref,
  subscribePostfachContractsUpdated,
  subscribePostfachRead,
} from "@/lib/postfach-read-storage"
import {
  clearAllSchufaStorage,
  getSchufaForContract,
  linkSchufaToVertragId,
  type StoredSchufaRecord,
} from "@/lib/schufa-storage"
import { openSupportModal } from "@/lib/support-modal-bus"
import { cn } from "@/lib/utils"

interface VertragItem {
  vertragsId: number
  processInstanceKey?: number | null
  vertragsstatus: string
  kundennummer?: string | null
  vorname?: string | null
  nachname?: string | null
  email?: string | null
  sparteName?: string | null
  versicherungssparteName?: string | null
  tarifName?: string | null
  tarifvariante?: string | null
  grundpraemieMonatlich?: number | null
  basisJahrespraemie?: number | null
  dmnZuschlagJahrEuro?: number | null
  berechneteJahrespraemie?: number | null
  monatsbeitrag?: number | null
  treuerabattAngewendet?: boolean
  deckungssumme?: number | null
  zahlungsweise?: string | null
  schufaBonitaetsScore?: number | null
  schufaDokumentName?: string | null
  schufaAusstellungsdatum?: string | null
  schufaNegativmerkmale?: string | null
  schufaKorrekturHinweis?: string | null
  ablehnungsgrund?: string | null
  pruefnotiz?: string | null
}

type PostfachTab = "vertraege" | "dokumente"
type SparteKey = "gesundheit" | "kfz" | "sach"
type SparteFilter = "alle" | SparteKey
type StatusFilter =
  | "alle"
  | "AKTIVIERT"
  | "IN_PRUEFUNG"
  | "ABGELEHNT"
  | "DEAKTIVIERT"

const SPARTE_ORDER: readonly SparteKey[] = ["gesundheit", "kfz", "sach"]

const SPARTE_META: Record<
  SparteKey,
  { pillLabel: string; sectionTitle: string }
> = {
  gesundheit: {
    pillLabel: "Gesundheit",
    sectionTitle: "Gesundheit & Zusatz",
  },
  kfz: {
    pillLabel: "KFZ",
    sectionTitle: "KFZ-Versicherung",
  },
  sach: {
    pillLabel: "Sach",
    sectionTitle: "Sach & Hausrat",
  },
}

const STATUS_FILTER_OPTIONS: readonly {
  value: StatusFilter
  label: string
}[] = [
  { value: "alle", label: "Alle Status" },
  { value: "AKTIVIERT", label: "Aktiviert" },
  { value: "IN_PRUEFUNG", label: "In Prüfung" },
  { value: "ABGELEHNT", label: "Abgelehnt" },
  { value: "DEAKTIVIERT", label: "Deaktiviert" },
]

function resolveContractSparte(contract: VertragItem): SparteKey {
  const sparteRaw = (
    contract.sparteName ??
    contract.versicherungssparteName ??
    ""
  ).toLowerCase()
  const tarifRaw = (contract.tarifName ?? "").toLowerCase()
  const combined = `${sparteRaw} ${tarifRaw}`.trim()

  if (/(kfz|auto|fahrzeug|kasko|kraftfahrt)/.test(combined)) {
    return "kfz"
  }
  if (/(sach|hausrat|privathaftpflicht|haftpflicht|wohngeb)/.test(combined)) {
    return "sach"
  }
  if (/(gesund|zahn|pflege|kranken|leben)/.test(combined)) {
    return "gesundheit"
  }
  return "gesundheit"
}

function matchesSearchQuery(contract: VertragItem, rawQuery: string): boolean {
  const q = rawQuery.trim().toLowerCase()
  if (!q) return true
  const qNoHash = q.replace(/^#/, "")
  const sparteKey = resolveContractSparte(contract)
  const fullName = [contract.vorname, contract.nachname]
    .filter(Boolean)
    .join(" ")
  const tarifTitle = formatTarifTitle(
    contract.tarifName,
    contract.tarifvariante
  )

  const candidates = [
    contract.vorname,
    contract.nachname,
    fullName,
    `#${contract.vertragsId}`,
    String(contract.vertragsId),
    contract.kundennummer,
    contract.tarifName,
    contract.tarifvariante,
    tarifTitle,
    contract.sparteName,
    contract.versicherungssparteName,
    SPARTE_META[sparteKey].sectionTitle,
    contract.email,
  ]

  return candidates.some((field) => {
    if (!field) return false
    const normalized = field.toLowerCase()
    return normalized.includes(q) || (qNoHash !== "" && normalized.includes(qNoHash))
  })
}

interface PostfachDocument {
  id: string
  contract: VertragItem
  category: "Police" | "Mitteilung" | "Bescheid" | "Bestätigung"
  title: string
  summary: string
  actionLabel: string
  letterHeading: string
  letterBody: string
  ablehnungsgrund?: string | null
  mailDeliveryNotice?: string | null
  extraHint?: string
}

type CancelReasonId = "beitrag" | "leistungen" | "anbieter" | "sonstiges"
type CancelModalStep = "grund" | "angebot"

const CANCEL_REASONS: readonly {
  id: CancelReasonId
  label: string
  description: string
  offerTitle: string
  offerBody: string
  discountPercent?: number
}[] = [
  {
    id: "beitrag",
    label: "Beitrag zu hoch",
    description: "Der monatliche Beitrag passt aktuell nicht in mein Budget.",
    offerTitle: "10 % Treuerabatt für die nächsten 12 Monate",
    offerBody:
      "Bleiben Sie bei Secure4You AG – wir gewähren Ihnen sofort 10 % Treuerabatt auf Ihren Monatsbeitrag für volle 12 Monate ohne Leistungsverzicht.",
    discountPercent: 10,
  },
  {
    id: "leistungen",
    label: "Leistungen passen nicht",
    description: "Ich wünsche mir einen anderen Leistungsumfang im Tarif.",
    offerTitle: "Kostenlose Tarifanpassung ohne Wartezeit",
    offerBody:
      "Wechseln Sie flexibel und kostenfrei in eine passendere Leistungsstufe (Basis, Komfort oder Premium), ohne Ihren bestehenden Schutz zu verlieren.",
  },
  {
    id: "anbieter",
    label: "Wechsel zu anderem Anbieter",
    description: "Mir liegt ein Vergleichsangebot eines anderen Anbieters vor.",
    offerTitle: "10 % Treuerabatt & sofortige Beitragsgarantie",
    offerBody:
      "Als Dank für Ihr Vertrauen reduzieren wir Ihren Beitrag für die nächsten 12 Monate um 10 % und garantieren den sofortigen Fortbestand Ihres Schutzes.",
    discountPercent: 10,
  },
  {
    id: "sonstiges",
    label: "Sonstiges",
    description: "Persönliche Gründe oder veränderter Versicherungsbedarf.",
    offerTitle: "Kostenlose Tarifanpassung oder 10 % Treuerabatt",
    offerBody:
      "Gerne behalten wir Sie als Kundin bzw. Kunden: Nutzen Sie wahlweise 10 % Treuerabatt für 12 Monate oder eine kostenfreie Tarifanpassung.",
    discountPercent: 10,
  },
]

const EUR_FORMATTER = new Intl.NumberFormat("de-DE", {
  style: "currency",
  currency: "EUR",
})

const EUR_INTEGER_FORMATTER = new Intl.NumberFormat("de-DE", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 0,
})

const BERLIN_DATE_FORMATTER = new Intl.DateTimeFormat("de-DE", {
  dateStyle: "medium",
  timeZone: "Europe/Berlin",
})

const ZAHLUNGSWEISE_LABELS: Record<string, string> = {
  MONATLICH: "Monatlich",
  VIERTELJAEHRLICH: "Vierteljährlich",
  HALBJAEHRLICH: "Halbjährlich",
  JAEHRLICH: "Jährlich",
}

function formatTarifTitle(
  tarifName?: string | null,
  tarifvariante?: string | null
): string {
  if (tarifName && tarifvariante) return `${tarifName}, ${tarifvariante}`
  return tarifName || "Gesundheitstarif"
}

function resolveContractSchufa(
  contract: VertragItem
): StoredSchufaRecord | null {
  const local = getSchufaForContract(
    contract.vertragsId,
    contract.processInstanceKey
  )
  const hasBackendData = Boolean(
    contract.schufaDokumentName ||
      contract.schufaKorrekturHinweis ||
      contract.schufaBonitaetsScore != null
  )
  if (!local && !hasBackendData) {
    return null
  }
  return {
    processInstanceKey:
      contract.processInstanceKey ?? local?.processInstanceKey,
    vertragsId: contract.vertragsId,
    dokumentName:
      contract.schufaDokumentName ??
      local?.dokumentName ??
      "Bonitätsnachweis",
    vollstaendigerName:
      local?.vollstaendigerName ??
      ([contract.vorname, contract.nachname].filter(Boolean).join(" ") || null),
    vorname: local?.vorname ?? contract.vorname ?? null,
    nachname: local?.nachname ?? contract.nachname ?? null,
    bonitaetsScore:
      contract.schufaBonitaetsScore ?? local?.bonitaetsScore ?? null,
    bonitaetsScoreBasis: local?.bonitaetsScoreBasis ?? null,
    ausstellungsdatum:
      contract.schufaAusstellungsdatum ?? local?.ausstellungsdatum ?? null,
    negativmerkmale:
      contract.schufaNegativmerkmale ??
      local?.negativmerkmale ??
      "Keine Angabe",
    negativmerkmaleVorhanden: local?.negativmerkmaleVorhanden,
    hinweise: local?.hinweise,
    korrekturHinweis:
      contract.schufaKorrekturHinweis ?? local?.korrekturHinweis,
    uploadedAt: local?.uploadedAt ?? new Date().toISOString(),
  }
}

function getStatusPresentation(status: string) {
  switch (status) {
    case "AKTIVIERT":
      return {
        label: "AKTIVIERT",
        readable: "Vertrag aktiviert",
        badgeClass: "bg-risk-green-tint text-risk-green",
        icon: ShieldCheckIcon,
      }
    case "IN_PRUEFUNG":
      return {
        label: "IN_PRUEFUNG",
        readable: "In Risikoprüfung",
        badgeClass: "bg-risk-amber-tint text-ink",
        icon: ClockIcon,
      }
    case "ABGELEHNT":
      return {
        label: "ABGELEHNT",
        readable: "Antrag abgelehnt",
        badgeClass: "bg-risk-red-tint text-ink",
        icon: XCircleIcon,
      }
    case "DEAKTIVIERT":
      return {
        label: "DEAKTIVIERT",
        readable: "Vertrag beendet",
        badgeClass: "bg-tint text-slate",
        icon: ClockIcon,
      }
    default:
      return {
        label: status || "EINGEGANGEN",
        readable: "Antrag eingegangen",
        badgeClass: "bg-emerald-tint text-emerald-tint-fg",
        icon: ClockIcon,
      }
  }
}

function buildDocumentForContract(contract: VertragItem): PostfachDocument {
  const tarifTitle = formatTarifTitle(
    contract.tarifName,
    contract.tarifvariante
  )
  switch (contract.vertragsstatus) {
    case "AKTIVIERT":
      return {
        id: `doc-${contract.vertragsId}-police`,
        contract,
        category: "Police",
        title: "Versicherungsschein (PDF)",
        summary:
          "Ihr Versicherungsschutz ist aktiv. Der Versicherungsschein steht zur Ansicht und zum Drucken bereit.",
        actionLabel: "Versicherungsschein ansehen / drucken",
        letterHeading: `Versicherungsschein zu Vertrag #${contract.vertragsId}`,
        letterBody: `Wir bestätigen Ihren aktiven Versicherungsschutz im Tarif ${tarifTitle} bei der Secure4You AG. Alle vereinbarten Leistungen gelten ab sofort im Rahmen der unten aufgeführten Vertragskonditionen.`,
        mailDeliveryNotice:
          "Kopie automatisch per E-Mail zugestellt (inkl. PDF-Versicherungsschein als Anhang).",
        extraHint:
          "Widerrufsbelehrung: Sie können Ihre Vertragserklärung innerhalb von 14 Tagen ohne Angabe von Gründen in Textform widerrufen.",
      }
    case "IN_PRUEFUNG":
      return {
        id: `doc-${contract.vertragsId}-pruefung`,
        contract,
        category: "Mitteilung",
        title: "Eingangsbestätigung und Risikoprüfung",
        summary:
          "Ihr Antrag ist eingegangen und befindet sich in der fachlichen Risikoprüfung.",
        actionLabel: "Bestätigung ansehen / drucken",
        letterHeading: `Eingangsbestätigung zu Antrag #${contract.vertragsId}`,
        letterBody: `Vielen Dank für Ihren Antrag auf den Tarif ${tarifTitle}. Ihre Angaben befinden sich derzeit in der fachlichen Risikoprüfung durch unsere Abteilung. Sobald eine Entscheidung vorliegt, wird Ihr Status automatisch aktualisiert.`,
      }
    case "ABGELEHNT": {
      const grund =
        contract.ablehnungsgrund?.trim() ||
        "Ablehnung nach Prüfung der Annahmerichtlinien."
      return {
        id: `doc-${contract.vertragsId}-bescheid`,
        contract,
        category: "Bescheid",
        title: "Ablehnungsbescheid zu Ihrem Antrag",
        summary: `Ihr Antrag wurde abgelehnt. Grund: ${grund}`,
        actionLabel: "Ablehnungsbescheid ansehen / drucken",
        letterHeading: `Ablehnungsbescheid zu Ihrem Antrag #${contract.vertragsId}`,
        letterBody: `Nach sorgfältiger Prüfung Ihrer Angaben zum Tarif ${tarifTitle} müssen wir Ihnen leider mitteilen, dass Ihr Antrag nicht angenommen werden konnte und kein Versicherungsvertrag zustande kommt. Aus diesem Antrag entstehen Ihnen keinerlei Kosten oder Verpflichtungen.`,
        ablehnungsgrund: grund,
        mailDeliveryNotice:
          "Kopie automatisch per E-Mail zugestellt.",
      }
    }
    case "DEAKTIVIERT":
      return {
        id: `doc-${contract.vertragsId}-kuendigungsbestaetigung`,
        contract,
        category: "Bestätigung",
        title: "Kündigungsbestätigung (PDF)",
        summary:
          "Die Beendigung Ihres Vertrags wurde bestätigt. Die Kündigungsbestätigung steht zum Drucken bereit.",
        actionLabel: "Kündigungsbestätigung ansehen / drucken",
        letterHeading: `Kündigungsbestätigung zu Vertrag #${contract.vertragsId}`,
        letterBody: `hiermit bestätigen wir die Beendigung Ihres Versicherungsvertrags im Tarif ${tarifTitle} bei der Secure4You AG. Der Vertrag wird ab sofort mit dem Status DEAKTIVIERT geführt.`,
        mailDeliveryNotice: "Kopie automatisch per E-Mail zugestellt.",
        extraHint:
          "Hinweis: Es erfolgen keine weiteren Beitragsabbuchungen zu diesem Vertrag. Bei Fragen erreichen Sie unseren Kundenservice jederzeit über Ihr Kundenportal.",
      }
    default:
      return {
        id: `doc-${contract.vertragsId}-eingang`,
        contract,
        category: "Mitteilung",
        title: "Antragseingang bestätigt",
        summary: "Ihr Antrag wurde an die Tarif- und Risikoprüfung übergeben.",
        actionLabel: "Bestätigung ansehen / drucken",
        letterHeading: `Antragseingang zu Vorgang #${contract.vertragsId}`,
        letterBody: `Ihr Antrag zum Tarif ${tarifTitle} ist bei der Secure4You AG eingegangen und wird automatisiert geprüft.`,
      }
  }
}

function ClerkEmailBridge({
  onEmailChange,
}: {
  onEmailChange: (email: string | null) => void
}) {
  const { user, isLoaded } = useUser()

  useEffect(() => {
    if (!isLoaded) return
    onEmailChange(user?.primaryEmailAddress?.emailAddress ?? null)
  }, [isLoaded, user, onEmailChange])

  return null
}

const subscribeNoop = () => () => {}

function PostfachPageInner() {
  const mounted = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false
  )
  const [clerkEmail, setClerkEmail] = useState<string | null>(null)
  const [clerkReady, setClerkReady] = useState<boolean>(!isClerkConfigured)
  const [contracts, setContracts] = useState<VertragItem[]>([])
  const [isLoading, setIsLoading] = useState<boolean>(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<PostfachTab>("vertraege")
  const [selectedDoc, setSelectedDoc] = useState<PostfachDocument | null>(null)
  const [schufaInspectTarget, setSchufaInspectTarget] = useState<{
    contract: VertragItem
    schufa: StoredSchufaRecord
  } | null>(null)
  const [cancelTarget, setCancelTarget] = useState<VertragItem | null>(null)
  const [cancelStep, setCancelStep] = useState<CancelModalStep>("grund")
  const [cancelReason, setCancelReason] = useState<CancelReasonId>("beitrag")
  const [cancelCustomNote, setCancelCustomNote] = useState("")
  const [isSubmittingCancel, setIsSubmittingCancel] = useState(false)
  const [cancelError, setCancelError] = useState<string | null>(null)
  const [deleteAllOpen, setDeleteAllOpen] = useState(false)
  const [isDeletingAll, setIsDeletingAll] = useState(false)
  const [deleteAllError, setDeleteAllError] = useState<string | null>(null)
  const refreshTimerRef = useRef<number | null>(null)
  const [searchQuery, setSearchQuery] = useState("")
  const [sparteFilter, setSparteFilter] = useState<SparteFilter>("alle")
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("alle")
  const readIdsRaw = useSyncExternalStore(
    subscribePostfachRead,
    getReadPostfachIdsRawSnapshot,
    () => "[]"
  )
  const browserNotificationsEnabled = useSyncExternalStore(
    subscribeBrowserNotificationsPref,
    getBrowserNotificationsEnabledSnapshot,
    () => false
  )
  const readIdSet = useMemo(() => parseReadPostfachIds(readIdsRaw), [readIdsRaw])
  const unreadCount = useMemo(
    () =>
      computeUnreadPostfachCount(
        contracts.map((item) => item.vertragsId),
        readIdsRaw
      ),
    [contracts, readIdsRaw]
  )

  const handleClerkEmail = useCallback((email: string | null) => {
    setClerkEmail(email)
    setClerkReady(true)
  }, [])

  const fetchContracts = useCallback(
    () => fetchVisiblePostfachContracts<VertragItem>(clerkEmail),
    [clerkEmail]
  )

  const applyContractsResult = useCallback(
    (
      result:
        | { ok: true; items: VertragItem[] }
        | { ok: false; message: string },
      cancelled: () => boolean
    ) => {
      if (cancelled()) return
      setIsLoading(false)
      if (!result.ok) {
        setLoadError(result.message)
        return
      }
      setLoadError(null)
      setContracts(result.items)
      for (const item of result.items) {
        if (item.processInstanceKey && item.vertragsId) {
          linkSchufaToVertragId(item.processInstanceKey, item.vertragsId)
        }
      }
    },
    []
  )

  useEffect(() => {
    if (!clerkReady) return
    let ignore = false
    void fetchContracts().then((res) =>
      applyContractsResult(res, () => ignore)
    )
    const unsubscribeUpdated = subscribePostfachContractsUpdated(() => {
      void fetchContracts().then((res) =>
        applyContractsResult(res, () => ignore)
      )
    })
    return () => {
      ignore = true
      unsubscribeUpdated()
    }
  }, [clerkReady, fetchContracts, applyContractsResult])

  const handleToggleBrowserNotifications = useCallback(async () => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      toast.error("Nicht unterstützt", {
        description:
          "Dieser Browser unterstützt keine Desktop-Benachrichtigungen.",
      })
      return
    }

    if (browserNotificationsEnabled) {
      setBrowserNotificationsEnabled(false)
      toast.info("App-Benachrichtigungen deaktiviert")
      return
    }

    let permission = Notification.permission
    if (permission === "default") {
      try {
        permission = await Notification.requestPermission()
      } catch {
        permission = "denied"
      }
    }

    if (permission === "granted") {
      setBrowserNotificationsEnabled(true)
      toast.success("App-Benachrichtigungen aktiviert", {
        description:
          "Sie erhalten bei Statuswechseln ab sofort auch Browser-Benachrichtigungen.",
      })
    } else {
      setBrowserNotificationsEnabled(false)
      toast.error("Berechtigung verweigert", {
        description:
          "Bitte erlauben Sie Benachrichtigungen für diese Seite in Ihren Browser-Einstellungen.",
      })
    }
  }, [browserNotificationsEnabled])

  useEffect(() => {
    return () => {
      if (refreshTimerRef.current !== null) {
        window.clearTimeout(refreshTimerRef.current)
      }
    }
  }, [])

  useEffect(() => {
    if (!selectedDoc) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSelectedDoc(null)
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [selectedDoc])

  useEffect(() => {
    if (!schufaInspectTarget) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSchufaInspectTarget(null)
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [schufaInspectTarget])

  useEffect(() => {
    if (!cancelTarget) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isSubmittingCancel) {
        setCancelTarget(null)
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [cancelTarget, isSubmittingCancel])

  useEffect(() => {
    if (!deleteAllOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isDeletingAll) {
        setDeleteAllOpen(false)
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [deleteAllOpen, isDeletingAll])

  const handleDeleteAllContracts = useCallback(async () => {
    setIsDeletingAll(true)
    setDeleteAllError(null)

    try {
      const res = await fetch(
        `${BACKEND_SLOTS.baseUrl}${BACKEND_SLOTS.contractsPath}`,
        { method: "DELETE" }
      )
      const rawText = await res.text()
      let payload: Record<string, unknown> | null = null
      if (rawText) {
        try {
          payload = JSON.parse(rawText) as Record<string, unknown>
        } catch {
          payload = null
        }
      }

      if (!res.ok) {
        const message =
          (typeof payload?.error === "string" && payload.error.trim()) ||
          (typeof payload?.message === "string" && payload.message.trim()) ||
          `Demo-Reset fehlgeschlagen (HTTP ${res.status}).`
        setDeleteAllError(message)
        return
      }

      clearAllPostfachStorage()
      clearActiveAntragStorage()
      clearAllSchufaStorage()
      setContracts([])
      setSelectedDoc(null)
      setSchufaInspectTarget(null)
      setCancelTarget(null)
      setDeleteAllOpen(false)

      const count = Number(payload?.deletedCount)
      toast.success("Alle Demo-Verträge gelöscht", {
        description:
          Number.isFinite(count) && count >= 0
            ? `${count} Vertrag/Verträge entfernt. Tarife, Sparten und Demo-Kundendaten bleiben erhalten.`
            : "Alle Demo-Verträge wurden entfernt.",
      })
    } catch {
      setDeleteAllError(
        "Der Vertragsdienst ist derzeit nicht erreichbar. Bitte versuchen Sie es gleich erneut."
      )
    } finally {
      setIsDeletingAll(false)
    }
  }, [])

  const openCancelModal = useCallback((contract: VertragItem) => {
    markPostfachIdRead(contract.vertragsId)
    setCancelTarget(contract)
    setCancelStep("grund")
    setCancelReason("beitrag")
    setCancelCustomNote("")
    setCancelError(null)
  }, [])

  const submitCancelAction = useCallback(
    async (aktion: "ANGEBOT_ANGENOMMEN" | "KUENDIGEN") => {
      if (!cancelTarget) return
      const reasonMeta =
        CANCEL_REASONS.find((r) => r.id === cancelReason) ?? CANCEL_REASONS[0]
      const kuendigungsgrund =
        cancelReason === "sonstiges" && cancelCustomNote.trim()
          ? `Sonstiges: ${cancelCustomNote.trim()}`
          : reasonMeta.label

      setIsSubmittingCancel(true)
      setCancelError(null)

      try {
        const res = await fetch(
          `${BACKEND_SLOTS.baseUrl}${BACKEND_SLOTS.cancelContractPath(cancelTarget.vertragsId)}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              kuendigungsgrund,
              aktion,
            }),
          }
        )

        const rawText = await res.text()
        let payload: Record<string, unknown> | null = null
        if (rawText) {
          try {
            payload = JSON.parse(rawText) as Record<string, unknown>
          } catch {
            payload = null
          }
        }

        if (!res.ok) {
          const message =
            (typeof payload?.error === "string" && payload.error.trim()) ||
            (typeof payload?.message === "string" && payload.message.trim()) ||
            `Die Anfrage konnte nicht verarbeitet werden (HTTP ${res.status}).`
          setCancelError(message)
          return
        }

        const vertragId = cancelTarget.vertragsId
        setCancelTarget(null)

        if (aktion === "ANGEBOT_ANGENOMMEN") {
          toast.success("Rückgewinnungsangebot angenommen", {
            description: `Ihr Vertrag #${vertragId} bleibt mit 10 % Treuerabatt aktiv. Vielen Dank für Ihr Vertrauen.`,
          })
          const refreshed = await fetchContracts()
          applyContractsResult(refreshed, () => false)
          return
        }

        toast.success("Kündigung eingeleitet", {
          description: `Vertrag #${vertragId} wird deaktiviert. Ihre Kündigungsbestätigung erscheint im Reiter „Dokumente und Nachrichten“.`,
        })

        const immediate = await fetchContracts()
        applyContractsResult(immediate, () => false)

        if (refreshTimerRef.current !== null) {
          window.clearTimeout(refreshTimerRef.current)
        }
        refreshTimerRef.current = window.setTimeout(() => {
          void fetchContracts().then((res) =>
            applyContractsResult(res, () => false)
          )
        }, 1050)
      } catch {
        setCancelError(
          "Der Vertragsdienst ist derzeit nicht erreichbar. Bitte versuchen Sie es gleich erneut."
        )
      } finally {
        setIsSubmittingCancel(false)
      }
    },
    [
      cancelTarget,
      cancelReason,
      cancelCustomNote,
      fetchContracts,
      applyContractsResult,
    ]
  )

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    sparteFilter !== "alle" ||
    statusFilter !== "alle"

  const resetFilters = useCallback(() => {
    setSearchQuery("")
    setSparteFilter("alle")
    setStatusFilter("alle")
  }, [])

  const baseFilteredContracts = useMemo(
    () =>
      contracts.filter((item) => {
        if (statusFilter !== "alle" && item.vertragsstatus !== statusFilter) {
          return false
        }
        return matchesSearchQuery(item, searchQuery)
      }),
    [contracts, searchQuery, statusFilter]
  )

  const sparteCounts = useMemo<Record<SparteFilter, number>>(() => {
    const counts: Record<SparteFilter, number> = {
      alle: baseFilteredContracts.length,
      gesundheit: 0,
      kfz: 0,
      sach: 0,
    }
    for (const item of baseFilteredContracts) {
      const sparte = resolveContractSparte(item)
      counts[sparte] += 1
    }
    return counts
  }, [baseFilteredContracts])

  const filteredContracts = useMemo(() => {
    if (sparteFilter === "alle") return baseFilteredContracts
    return baseFilteredContracts.filter(
      (item) => resolveContractSparte(item) === sparteFilter
    )
  }, [baseFilteredContracts, sparteFilter])

  const groupedContracts = useMemo(
    () =>
      SPARTE_ORDER.map((key) => ({
        key,
        title: SPARTE_META[key].sectionTitle,
        items: filteredContracts.filter(
          (item) => resolveContractSparte(item) === key
        ),
      })).filter((group) => group.items.length > 0),
    [filteredContracts]
  )

  const filteredDocuments = useMemo(
    () => filteredContracts.map(buildDocumentForContract),
    [filteredContracts]
  )
  const todayFormatted = BERLIN_DATE_FORMATTER.format(new Date())

  return (
    <div className={cn("wrap py-10 md:py-14", selectedDoc && "s4y-print-root")}>
      {isClerkConfigured && (
        <ClerkEmailBridge onEmailChange={handleClerkEmail} />
      )}

      <div className={cn("mx-auto max-w-4xl", selectedDoc && "s4y-no-print")}>
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
          <div>
            <h1 className="font-display text-[length:var(--fs-fluid-h1)] leading-[var(--lh-heading)] text-ink">
              Digitales Postfach
            </h1>
            <p className="mt-1.5 text-sm text-slate">
              Hier finden Sie all Ihre eingereichten Verträge,
              Versicherungsscheine und Prüfbescheide an einem Ort.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-pressed={browserNotificationsEnabled}
              onClick={() => void handleToggleBrowserNotifications()}
              className={cn(
                browserNotificationsEnabled &&
                  "border-emerald/50 bg-emerald-tint/60 text-ink dark:bg-emerald-tint dark:text-emerald-tint-fg"
              )}
            >
              {browserNotificationsEnabled ? (
                <BellRingIcon className="size-3.5 text-emerald" aria-hidden="true" />
              ) : (
                <BellIcon className="size-3.5" aria-hidden="true" />
              )}
              {browserNotificationsEnabled
                ? "App-Benachrichtigungen aktiv"
                : "App-Benachrichtigungen aktivieren"}
            </Button>
            {unreadCount > 0 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  markAllPostfachIdsRead(
                    contracts.map((item) => item.vertragsId)
                  )
                }
              >
                <CheckCheckIcon className="size-3.5" aria-hidden="true" />
                Alle als gelesen markieren
              </Button>
            )}
            {contracts.length > 0 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setDeleteAllError(null)
                  setDeleteAllOpen(true)
                }}
                className="text-slate hover:border-[var(--status-danger)]/50 hover:text-[var(--risk-red)]"
              >
                <Trash2Icon className="size-3.5" aria-hidden="true" />
                Alle Verträge löschen (Demo)
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isLoading}
              onClick={() => {
                setIsLoading(true)
                void fetchContracts().then((res) =>
                  applyContractsResult(res, () => false)
                )
              }}
            >
              <RefreshCwIcon
                className={cn("size-3.5", isLoading && "animate-spin")}
                aria-hidden="true"
              />
              Aktualisieren
            </Button>
            <Button
              variant="spot"
              size="sm"
              nativeButton={false}
              render={<Link href="/antrag" />}
            >
              Neuen Antrag stellen
              <ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
            </Button>
          </div>
        </div>

        {loadError && (
          <div
            role="alert"
            className="mt-6 flex items-start gap-2.5 rounded-lg border border-[var(--status-danger)] bg-risk-red-tint/60 p-4 text-sm text-ink"
          >
            <AlertCircleIcon
              className="mt-0.5 size-4 shrink-0 text-[var(--status-danger)]"
              aria-hidden="true"
            />
            <span>{loadError}</span>
          </div>
        )}

        {isLoading && contracts.length === 0 ? (
          <section className="mt-8 rounded-lg border border-line bg-surface p-6 shadow-rest">
            <p className="text-sm font-medium text-ink">
              Verträge und Dokumente werden geladen.
            </p>
          </section>
        ) : contracts.length === 0 ? (
          <section className="mt-8 rounded-lg border border-line bg-surface p-6 shadow-rest md:p-8">
            <div className="flex items-start gap-3">
              <MailIcon
                className="mt-0.5 size-5 shrink-0 text-slate"
                aria-hidden="true"
              />
              <div>
                <h2 className="text-base font-semibold text-ink">
                  Noch keine Verträge oder Dokumente vorhanden
                </h2>
                <p className="mt-1 text-sm text-slate">
                  Sobald Sie Ihren ersten Gesundheitstarif beantragen,
                  erscheinen hier Ihr Vertrag sowie die zugehörigen Dokumente
                  und Bescheide.
                </p>
                <div className="mt-5">
                  <Button
                    variant="spot"
                    size="sm"
                    nativeButton={false}
                    render={<Link href="/antrag" />}
                  >
                    Ersten Antrag starten
                    <ArrowRightIcon
                      data-icon="inline-end"
                      aria-hidden="true"
                    />
                  </Button>
                </div>
              </div>
            </div>
          </section>
        ) : (
          <Tabs
            value={activeTab}
            onValueChange={(value) => setActiveTab(value as PostfachTab)}
            className="mt-8 gap-6"
          >
            <TabsList className="h-auto w-full flex-wrap justify-start gap-1 rounded-lg border border-line bg-surface p-1 sm:w-fit">
              <TabsTrigger
                value="vertraege"
                className="min-h-10 rounded-md px-4 text-sm"
              >
                Meine Verträge (
                {hasActiveFilters
                  ? `${filteredContracts.length} / ${contracts.length}`
                  : contracts.length}
                )
              </TabsTrigger>
              <TabsTrigger
                value="dokumente"
                className="min-h-10 rounded-md px-4 text-sm"
              >
                Dokumente und Nachrichten (
                {hasActiveFilters
                  ? `${filteredDocuments.length} / ${contracts.length}`
                  : filteredDocuments.length}
                )
              </TabsTrigger>
            </TabsList>

            <section
              aria-label="Suche und Filter"
              className="rounded-lg border border-line bg-surface p-4 shadow-rest"
            >
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="relative flex-1">
                  <SearchIcon
                    className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                    placeholder="Nach Person, Vertragsnummer (#10118), Kundennummer oder Tarif suchen"
                    aria-label="Verträge und Dokumente durchsuchen"
                    className="h-10 w-full rounded-md border border-input bg-paper pr-9 pl-9 text-sm text-ink transition-colors outline-none placeholder:text-slate focus-visible:ring-2 focus-visible:ring-ring"
                  />
                  {searchQuery.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      aria-label="Suche zurücksetzen"
                      className="absolute top-1/2 right-1.5 inline-grid size-7 -translate-y-1/2 cursor-pointer place-items-center rounded-full text-slate transition-colors hover:bg-tint hover:text-ink focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <XIcon className="size-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>

                <div className="shrink-0 sm:w-48">
                  <select
                    value={statusFilter}
                    onChange={(event) =>
                      setStatusFilter(event.target.value as StatusFilter)
                    }
                    aria-label="Nach Status filtern"
                    className="h-10 w-full cursor-pointer rounded-md border border-input bg-paper px-3 text-sm text-ink transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {STATUS_FILTER_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
                <div
                  role="group"
                  aria-label="Nach Versicherungssparte filtern"
                  className="flex flex-wrap items-center gap-1.5"
                >
                  {(["alle", ...SPARTE_ORDER] as const).map((key) => {
                    const active = sparteFilter === key
                    const count = sparteCounts[key]
                    const label =
                      key === "alle" ? "Alle" : SPARTE_META[key].pillLabel
                    return (
                      <button
                        key={key}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setSparteFilter(key)}
                        className={cn(
                          "inline-flex min-h-8 cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-xs transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                          active
                            ? "border-emerald/40 bg-emerald-tint/75 font-semibold text-ink dark:border-emerald/40 dark:bg-emerald-tint dark:text-emerald-tint-fg"
                            : count > 0
                              ? "border-line bg-paper font-medium text-ink hover:bg-tint"
                              : "border-line/70 bg-paper/60 font-medium text-slate hover:bg-tint hover:text-ink"
                        )}
                      >
                        <span>{label}</span>
                        <span
                          className={cn(
                            "font-mono text-[0.6875rem] tabular",
                            active
                              ? "text-ink/80 dark:text-emerald-tint-fg/90"
                              : "text-slate"
                          )}
                        >
                          ({count})
                        </span>
                      </button>
                    )
                  })}
                </div>

                {hasActiveFilters && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={resetFilters}
                  >
                    Filter zurücksetzen
                  </Button>
                )}
              </div>
            </section>

            <TabsContent value="vertraege">
              {groupedContracts.length === 0 ? (
                <section
                  aria-label="Keine passenden Verträge"
                  className="rounded-lg border border-line bg-surface p-6 shadow-rest md:p-8"
                >
                  <div className="flex items-start gap-3">
                    <SearchIcon
                      className="mt-0.5 size-5 shrink-0 text-slate"
                      aria-hidden="true"
                    />
                    <div>
                      <h2 className="text-base font-semibold text-ink">
                        Keine passenden Verträge gefunden
                      </h2>
                      <p className="mt-1 text-sm text-slate">
                        Für Ihre aktuelle Such- oder Filterauswahl liegen keine
                        Verträge vor. Bitte passen Sie die Filter an oder setzen
                        Sie Ihre Auswahl zurück.
                      </p>
                      <div className="mt-5">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={resetFilters}
                        >
                          Filter zurücksetzen
                        </Button>
                      </div>
                    </div>
                  </div>
                </section>
              ) : (
                <div className="space-y-6">
                  {groupedContracts.map((group) => (
                    <section
                      key={group.key}
                      aria-labelledby={`sparte-heading-${group.key}`}
                    >
                      <div className="mb-2.5 flex items-baseline justify-between gap-3 px-0.5">
                        <h2
                          id={`sparte-heading-${group.key}`}
                          className="text-sm font-semibold text-ink"
                        >
                          {group.title}
                        </h2>
                        <span className="font-mono text-xs tabular text-slate">
                          {group.items.length === 1
                            ? "1 Vertrag"
                            : `${group.items.length} Verträge`}
                        </span>
                      </div>

                      <div className="overflow-hidden rounded-lg border border-line bg-surface shadow-rest">
                        <div
                          className="brand-bar h-[3px] w-full"
                          aria-hidden="true"
                        />
                        <ul className="divide-y divide-line">
                          {group.items.map((item) => {
                            const status = getStatusPresentation(
                              item.vertragsstatus
                            )
                            const StatusIcon = status.icon
                            const isUnread = !readIdSet.has(item.vertragsId)
                            const isActiveContract =
                              item.vertragsstatus === "AKTIVIERT"
                            const personName = [item.vorname, item.nachname]
                              .filter(Boolean)
                              .join(" ")
                            const statusHref = item.processInstanceKey
                              ? `/status?instanceKey=${item.processInstanceKey}`
                              : "/status"
                            const schufaData = resolveContractSchufa(item)

                            return (
                              <li key={item.vertragsId} className="p-6">
                                <div className="flex flex-wrap items-start justify-between gap-4">
                                  <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-2.5">
                                      {isUnread && (
                                        <>
                                          <span
                                            className="size-2 shrink-0 rounded-full bg-emerald"
                                            title="Ungelesen"
                                            aria-hidden="true"
                                          />
                                          <span className="sr-only">
                                            Ungelesen:{" "}
                                          </span>
                                        </>
                                      )}
                                      <span className="font-mono text-xs font-semibold tabular text-slate">
                                        #{item.vertragsId}
                                      </span>
                                      <h3 className="text-base font-semibold text-ink">
                                        {formatTarifTitle(
                                          item.tarifName,
                                          item.tarifvariante
                                        )}
                                      </h3>
                                    </div>
                                    <p className="mt-1 text-xs text-slate">
                                      {personName || "Kundenkonto"}
                                      {item.kundennummer && (
                                        <span className="ml-2 font-mono tabular">
                                          ({item.kundennummer})
                                        </span>
                                      )}
                                    </p>
                                  </div>

                                  <span
                                    className={cn(
                                      "inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold",
                                      status.badgeClass
                                    )}
                                  >
                                    <StatusIcon
                                      className="size-3.5"
                                      aria-hidden="true"
                                    />
                                    <span>{status.readable}</span>
                                    <span className="font-mono text-[0.6875rem] opacity-80">
                                      ({status.label})
                                    </span>
                                  </span>
                                </div>

                                <dl
                                  className={cn(
                                    "mt-4 grid gap-4 border-t border-line pt-4",
                                    isActiveContract
                                      ? "sm:grid-cols-2 lg:grid-cols-4"
                                      : "sm:grid-cols-3"
                                  )}
                                >
                                  <div>
                                    <dt className="text-xs text-slate">
                                      Monatsbeitrag
                                    </dt>
                                    <dd className="mt-1 font-mono text-xs font-semibold tabular text-ink">
                                      {item.monatsbeitrag != null ||
                                      item.grundpraemieMonatlich != null
                                        ? `${EUR_FORMATTER.format(item.monatsbeitrag ?? item.grundpraemieMonatlich ?? 0)} / Monat`
                                        : "Gemäß Tarif"}
                                      {item.berechneteJahrespraemie != null && (
                                        <span className="mt-0.5 block font-mono text-[0.6875rem] font-normal tabular text-slate">
                                          {EUR_FORMATTER.format(
                                            item.berechneteJahrespraemie
                                          )}{" "}
                                          / Jahr
                                        </span>
                                      )}
                                      {item.treuerabattAngewendet && (
                                        <span className="mt-1 inline-flex items-center rounded-full bg-emerald-tint px-2 py-0.5 font-sans text-[0.65rem] font-semibold text-emerald-tint-fg">
                                          10 % Treuerabatt aktiv
                                        </span>
                                      )}
                                    </dd>
                                  </div>
                                  <div>
                                    <dt className="text-xs text-slate">
                                      Deckungssumme
                                    </dt>
                                    <dd className="mt-1 font-mono text-xs font-semibold tabular text-ink">
                                      {item.deckungssumme != null
                                        ? EUR_INTEGER_FORMATTER.format(
                                            item.deckungssumme
                                          )
                                        : "Tarifgemäß"}
                                    </dd>
                                  </div>
                                  <div>
                                    <dt className="text-xs text-slate">
                                      Zahlungsweise
                                    </dt>
                                    <dd className="mt-1 text-xs font-medium text-ink">
                                      {item.zahlungsweise
                                        ? (ZAHLUNGSWEISE_LABELS[
                                            item.zahlungsweise
                                          ] ?? item.zahlungsweise)
                                        : "Monatlich"}
                                    </dd>
                                  </div>
                                  {isActiveContract && (
                                    <div>
                                      <dt className="text-xs text-slate">
                                        Laufzeit
                                      </dt>
                                      <dd className="mt-1 text-xs font-medium text-ink">
                                        Unbefristet (12 Mon. Mindestlaufzeit)
                                      </dd>
                                    </div>
                                  )}
                                </dl>

                                {item.vertragsstatus === "ABGELEHNT" && (
                                  <div className="mt-3.5 rounded-md border border-[var(--status-danger)]/30 bg-risk-red-tint/40 px-3.5 py-2.5 text-xs text-ink">
                                    <span className="font-semibold">
                                      Ablehnungsgrund:{" "}
                                    </span>
                                    <span className="text-slate">
                                      {item.ablehnungsgrund?.trim() ||
                                        "Ablehnung nach Prüfung der Annahmerichtlinien."}
                                    </span>
                                  </div>
                                )}

                                <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-line pt-3.5">
                                  {item.vertragsstatus === "ABGELEHNT" && (
                                    <Button
                                      type="button"
                                      variant="outline"
                                      size="sm"
                                      onClick={() => {
                                        markPostfachIdRead(item.vertragsId)
                                        setSelectedDoc(
                                          buildDocumentForContract(item)
                                        )
                                      }}
                                    >
                                      <FileTextIcon
                                        className="size-3.5"
                                        aria-hidden="true"
                                      />
                                      Ablehnungsbescheid öffnen
                                    </Button>
                                  )}
                                  {schufaData && (
                                    <Button
                                      type="button"
                                      variant="outline"
                                      size="sm"
                                      onClick={() => {
                                        markPostfachIdRead(item.vertragsId)
                                        setSchufaInspectTarget({
                                          contract: item,
                                          schufa: schufaData,
                                        })
                                      }}
                                    >
                                      <FileSearchIcon
                                        className="size-3.5"
                                        aria-hidden="true"
                                      />
                                      Eingelesene Daten ansehen
                                    </Button>
                                  )}
                                  {isActiveContract && (
                                    <Button
                                      type="button"
                                      variant="outline"
                                      size="sm"
                                      onClick={() => {
                                        markPostfachIdRead(item.vertragsId)
                                        const url = `${BACKEND_SLOTS.baseUrl}${BACKEND_SLOTS.policyPdfPath(item.vertragsId)}`
                                        window.open(
                                          url,
                                          "_blank",
                                          "noopener,noreferrer"
                                        )
                                      }}
                                    >
                                      <DownloadIcon
                                        className="size-3.5"
                                        aria-hidden="true"
                                      />
                                      Police (Server-PDF)
                                    </Button>
                                  )}
                                  {isActiveContract && (
                                    <Button
                                      type="button"
                                      variant="outline"
                                      size="sm"
                                      data-slot="camunda-cancel-retention"
                                      className="text-slate hover:border-[var(--status-danger)]/50 hover:text-[var(--risk-red)]"
                                      onClick={() => openCancelModal(item)}
                                    >
                                      <FileX2Icon
                                        className="size-3.5"
                                        aria-hidden="true"
                                      />
                                      Kündigen / Widerrufen
                                    </Button>
                                  )}
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    nativeButton={false}
                                    render={
                                      <Link
                                        href={statusHref}
                                        onClick={() =>
                                          markPostfachIdRead(item.vertragsId)
                                        }
                                      />
                                    }
                                  >
                                    Live-Status öffnen
                                    <ArrowRightIcon
                                      data-icon="inline-end"
                                      aria-hidden="true"
                                    />
                                  </Button>
                                </div>
                              </li>
                            )
                          })}
                        </ul>
                      </div>
                    </section>
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="dokumente">
              {filteredDocuments.length === 0 ? (
                <section
                  aria-label="Keine passenden Dokumente"
                  className="rounded-lg border border-line bg-surface p-6 shadow-rest md:p-8"
                >
                  <div className="flex items-start gap-3">
                    <SearchIcon
                      className="mt-0.5 size-5 shrink-0 text-slate"
                      aria-hidden="true"
                    />
                    <div>
                      <h2 className="text-base font-semibold text-ink">
                        Keine passenden Dokumente gefunden
                      </h2>
                      <p className="mt-1 text-sm text-slate">
                        Für Ihre aktuelle Such- oder Filterauswahl liegen keine
                        Dokumente vor. Bitte passen Sie die Filter an oder
                        setzen Sie Ihre Auswahl zurück.
                      </p>
                      <div className="mt-5">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={resetFilters}
                        >
                          Filter zurücksetzen
                        </Button>
                      </div>
                    </div>
                  </div>
                </section>
              ) : (
                <section
                  aria-label="Dokumente und Nachrichten"
                  className="overflow-hidden rounded-lg border border-line bg-surface shadow-rest"
                >
                  <div
                    className="brand-bar h-[3px] w-full"
                    aria-hidden="true"
                  />
                  <ul className="divide-y divide-line">
                    {filteredDocuments.map((doc) => {
                      const status = getStatusPresentation(
                        doc.contract.vertragsstatus
                      )
                      const StatusIcon = status.icon
                      const isUnread = !readIdSet.has(doc.contract.vertragsId)
                      const tarifTitle = formatTarifTitle(
                        doc.contract.tarifName,
                        doc.contract.tarifvariante
                      )

                      return (
                        <li
                          key={doc.id}
                          className="flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-center"
                        >
                          <div className="flex min-w-0 items-start gap-3.5">
                            <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-md border border-line bg-paper text-ink">
                              <FileTextIcon
                                className="size-4"
                                aria-hidden="true"
                              />
                            </span>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                {isUnread && (
                                  <>
                                    <span
                                      className="size-2 shrink-0 rounded-full bg-emerald"
                                      title="Ungelesen"
                                      aria-hidden="true"
                                    />
                                    <span className="sr-only">
                                      Ungelesen:{" "}
                                    </span>
                                  </>
                                )}
                                <h2 className="text-sm font-semibold text-ink">
                                  {doc.title}
                                </h2>
                                <span className="rounded-full border border-line bg-paper px-2 py-0.5 text-[0.6875rem] font-medium text-slate">
                                  {doc.category}
                                </span>
                                <span
                                  className={cn(
                                    "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[0.6875rem] font-semibold",
                                    status.badgeClass
                                  )}
                                >
                                  <StatusIcon
                                    className="size-3"
                                    aria-hidden="true"
                                  />
                                  {status.readable}
                                </span>
                              </div>
                              <p className="mt-1 text-xs text-slate">
                                Vertrag #{doc.contract.vertragsId}, {tarifTitle}
                              </p>
                              <p className="mt-1.5 text-xs leading-relaxed text-slate">
                                {doc.summary}
                              </p>
                            </div>
                          </div>

                          <div className="shrink-0">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                markPostfachIdRead(doc.contract.vertragsId)
                                setSelectedDoc(doc)
                              }}
                            >
                              {doc.actionLabel}
                            </Button>
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                </section>
              )}
            </TabsContent>
          </Tabs>
        )}
      </div>

      {/* Dokumenten- und Policen-Vorschau inkl. Druckansicht */}
      {selectedDoc && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="doc-preview-title"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedDoc(null)
            }
          }}
          className="s4y-print-backdrop fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/70 p-4 sm:p-6 md:p-10"
        >
          <div className="s4y-print-dialog w-full max-w-3xl overflow-hidden rounded-lg border border-line-strong bg-surface shadow-raised">
            <div className="s4y-no-print flex flex-wrap items-center justify-between gap-3 border-b border-line bg-paper px-5 py-3.5">
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="spot"
                  size="sm"
                  onClick={() => window.print()}
                >
                  <PrinterIcon className="size-3.5" aria-hidden="true" />
                  Als PDF drucken / speichern
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const url = `${BACKEND_SLOTS.baseUrl}${BACKEND_SLOTS.policyPdfPath(selectedDoc.contract.vertragsId)}`
                    window.open(url, "_blank", "noopener,noreferrer")
                  }}
                >
                  <DownloadIcon className="size-3.5" aria-hidden="true" />
                  Server-PDF öffnen
                </Button>
              </div>

              <button
                type="button"
                onClick={() => setSelectedDoc(null)}
                aria-label="Vorschau schließen"
                className="inline-grid size-10 cursor-pointer place-items-center rounded-full border border-line-strong bg-surface text-ink transition-colors hover:bg-tint focus-visible:ring-2 focus-visible:ring-ring"
              >
                <XIcon className="size-4" aria-hidden="true" />
              </button>
            </div>

            <article className="s4y-print-sheet bg-surface p-6 text-ink md:p-10">
              <div className="s4y-print-header flex flex-wrap items-start justify-between gap-4 border-b border-line pb-6">
                <div>
                  <Logo tone="dark" />
                  <p className="mt-2 text-xs text-slate">
                    Secure4You AG, Rheinauhafen 1, 50678 Köln
                  </p>
                </div>
                <div className="text-left sm:text-right">
                  <p className="text-xs font-medium text-slate">
                    Ausstellungsdatum
                  </p>
                  <p className="mt-0.5 font-mono text-xs font-semibold tabular text-ink">
                    {todayFormatted}
                  </p>
                </div>
              </div>

              <div className="s4y-print-intro mt-6">
                <span className="eyebrow">{selectedDoc.category}</span>
                <h2
                  id="doc-preview-title"
                  className="mt-1.5 font-display text-2xl text-ink"
                >
                  {selectedDoc.letterHeading}
                </h2>
                <p className="mt-4 text-sm leading-relaxed text-ink">
                  Sehr geehrte(r){" "}
                  {[selectedDoc.contract.vorname, selectedDoc.contract.nachname]
                    .filter(Boolean)
                    .join(" ") || "Versicherungsnehmer"}
                  ,
                </p>
                <p className="mt-2 text-sm leading-relaxed text-slate">
                  {selectedDoc.letterBody}
                </p>
              </div>

              <dl className="s4y-print-dl mt-6 divide-y divide-line border-y border-line text-sm">
                <div className="s4y-print-row flex flex-wrap items-baseline justify-between gap-2 py-3">
                  <dt className="text-xs text-slate">Vertragsnummer</dt>
                  <dd className="font-mono text-xs font-semibold tabular text-ink">
                    #{selectedDoc.contract.vertragsId}
                  </dd>
                </div>
                {selectedDoc.contract.processInstanceKey != null &&
                  selectedDoc.contract.processInstanceKey > 0 && (
                    <div className="s4y-print-row flex flex-wrap items-baseline justify-between gap-2 py-3">
                      <dt className="text-xs text-slate">Vorgangsnummer</dt>
                      <dd className="font-mono text-xs tabular text-ink">
                        #{selectedDoc.contract.processInstanceKey}
                      </dd>
                    </div>
                  )}
                <div className="s4y-print-row flex flex-wrap items-baseline justify-between gap-2 py-3">
                  <dt className="text-xs text-slate">Kundennummer</dt>
                  <dd className="font-mono text-xs tabular text-ink">
                    {selectedDoc.contract.kundennummer || "Wird geführt"}
                  </dd>
                </div>
                <div className="s4y-print-row flex flex-wrap items-baseline justify-between gap-2 py-3">
                  <dt className="text-xs text-slate">Versicherte Person</dt>
                  <dd className="font-medium text-ink">
                    {[
                      selectedDoc.contract.vorname,
                      selectedDoc.contract.nachname,
                    ]
                      .filter(Boolean)
                      .join(" ") || "Kundenkonto"}
                  </dd>
                </div>
                {selectedDoc.contract.email && (
                  <div className="s4y-print-row flex flex-wrap items-baseline justify-between gap-2 py-3">
                    <dt className="text-xs text-slate">E-Mail-Adresse</dt>
                    <dd className="text-ink">{selectedDoc.contract.email}</dd>
                  </div>
                )}
                <div className="s4y-print-row flex flex-wrap items-baseline justify-between gap-2 py-3">
                  <dt className="text-xs text-slate">
                    Tarif und Leistungsstufe
                  </dt>
                  <dd className="font-semibold text-ink">
                    {formatTarifTitle(
                      selectedDoc.contract.tarifName,
                      selectedDoc.contract.tarifvariante
                    )}
                  </dd>
                </div>
                <div className="s4y-print-row flex flex-wrap items-baseline justify-between gap-2 py-3">
                  <dt className="text-xs text-slate">Deckungssumme</dt>
                  <dd className="font-mono text-xs font-semibold tabular text-ink">
                    {selectedDoc.contract.deckungssumme != null
                      ? EUR_INTEGER_FORMATTER.format(
                          selectedDoc.contract.deckungssumme
                        )
                      : "Tarifgemäß"}
                  </dd>
                </div>
                <div className="s4y-print-row flex flex-wrap items-baseline justify-between gap-2 py-3">
                  <dt className="text-xs text-slate">
                    Monatsbeitrag und Zahlungsweise
                  </dt>
                  <dd className="font-mono text-xs font-semibold tabular text-ink">
                    {selectedDoc.contract.monatsbeitrag != null ||
                    selectedDoc.contract.grundpraemieMonatlich != null
                      ? `${EUR_FORMATTER.format(selectedDoc.contract.monatsbeitrag ?? selectedDoc.contract.grundpraemieMonatlich ?? 0)} / Monat`
                      : "Gemäß Tarif"}
                    {selectedDoc.contract.zahlungsweise && (
                      <span className="ml-1.5 font-sans font-normal text-slate">
                        (
                        {ZAHLUNGSWEISE_LABELS[
                          selectedDoc.contract.zahlungsweise
                        ] ?? selectedDoc.contract.zahlungsweise}
                        )
                      </span>
                    )}
                  </dd>
                </div>
                <div className="s4y-print-row flex flex-wrap items-baseline justify-between gap-2 py-3">
                  <dt className="text-xs text-slate">Vertragsstatus</dt>
                  <dd className="font-medium text-ink">
                    {
                      getStatusPresentation(selectedDoc.contract.vertragsstatus)
                        .readable
                    }{" "}
                    <span className="font-mono text-xs text-slate">
                      ({selectedDoc.contract.vertragsstatus})
                    </span>
                  </dd>
                </div>
              </dl>

              {selectedDoc.ablehnungsgrund && (
                <div className="mt-5 rounded-md border border-[var(--status-danger)]/35 bg-risk-red-tint/45 p-4 text-sm text-ink">
                  <p className="text-xs font-semibold tracking-wide uppercase">
                    Grund der Ablehnung
                  </p>
                  <p className="mt-1 leading-relaxed text-ink">
                    {selectedDoc.ablehnungsgrund}
                  </p>
                </div>
              )}

              {selectedDoc.mailDeliveryNotice && (
                <div
                  data-slot="mailpit-email-dispatch"
                  className="s4y-print-hint mt-4 flex flex-wrap items-center justify-between gap-2 rounded-md border border-line bg-paper p-3.5 text-xs leading-relaxed text-slate"
                >
                  <span>{selectedDoc.mailDeliveryNotice}</span>
                  <a
                    href="http://localhost:8025"
                    target="_blank"
                    rel="noreferrer"
                    className="s4y-no-print inline-flex items-center gap-1 font-medium text-emerald underline underline-offset-4 hover:no-underline"
                  >
                    Demo-Postfach (Mailpit) öffnen
                    <ExternalLinkIcon className="size-3" aria-hidden="true" />
                  </a>
                </div>
              )}

              {selectedDoc.extraHint && (
                <p className="s4y-print-hint mt-5 rounded-md border border-line bg-paper p-4 text-xs leading-relaxed text-slate">
                  {selectedDoc.extraHint}
                </p>
              )}

              <div className="s4y-print-footer mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4 text-xs text-slate">
                <span>Secure4You AG, Kundenservice Gesundheitstarife</span>
                <span className="s4y-no-print font-mono text-[0.6875rem]">
                  PDF-Slot:{" "}
                  {BACKEND_SLOTS.policyPdfPath(
                    selectedDoc.contract.vertragsId
                  )}
                </span>
              </div>
            </article>
          </div>
        </div>
      )}

      {/* Modal: Eingelesene Bonitätsdaten ansehen */}
      {schufaInspectTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="schufa-inspect-modal-title"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setSchufaInspectTarget(null)
            }
          }}
          className="s4y-no-print fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/70 p-4 sm:p-6"
        >
          <div className="w-full max-w-lg overflow-hidden rounded-lg border border-line-strong bg-surface shadow-raised">
            <div className="brand-bar h-[3px] w-full" aria-hidden="true" />
            <div className="flex items-start justify-between gap-4 border-b border-line px-6 py-4">
              <div>
                <span className="eyebrow inline-flex items-center gap-1.5">
                  <LockIcon className="size-3" aria-hidden="true" />
                  Vertrag #{schufaInspectTarget.contract.vertragsId} ·
                  Schreibgeschützte Einsicht
                </span>
                <h2
                  id="schufa-inspect-modal-title"
                  className="mt-1 font-display text-xl text-ink"
                >
                  Eingelesene Bonitätsdaten
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setSchufaInspectTarget(null)}
                aria-label="Dialog schließen"
                className="inline-grid size-9 shrink-0 cursor-pointer place-items-center rounded-full border border-line-strong bg-paper text-ink transition-colors hover:bg-tint focus-visible:ring-2 focus-visible:ring-ring"
              >
                <XIcon className="size-4" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-4 p-6">
              <dl className="divide-y divide-line rounded-lg border border-line bg-paper px-4 text-sm">
                <div className="flex items-baseline justify-between gap-4 py-3">
                  <dt className="text-xs text-slate">Dokument</dt>
                  <dd className="font-mono text-xs font-medium text-ink">
                    {schufaInspectTarget.schufa.dokumentName}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-4 py-3">
                  <dt className="text-xs text-slate">Erkannter Name</dt>
                  <dd className="font-medium text-ink">
                    {schufaInspectTarget.schufa.vollstaendigerName ||
                      "Nicht erkannt"}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-4 py-3">
                  <dt className="text-xs text-slate">Bonitäts-Basisscore</dt>
                  <dd className="font-mono text-sm font-semibold tabular text-ink">
                    {schufaInspectTarget.schufa.bonitaetsScore != null
                      ? `${schufaInspectTarget.schufa.bonitaetsScore} %`
                      : "Nicht erkannt"}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-4 py-3">
                  <dt className="text-xs text-slate">Ausstellungsdatum</dt>
                  <dd className="font-mono text-xs tabular text-ink">
                    {schufaInspectTarget.schufa.ausstellungsdatum ||
                      "Nicht erkannt"}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-4 py-3">
                  <dt className="text-xs text-slate">Negativmerkmale</dt>
                  <dd className="text-right text-xs font-medium text-ink">
                    {schufaInspectTarget.schufa.negativmerkmale}
                  </dd>
                </div>
              </dl>

              {schufaInspectTarget.schufa.korrekturHinweis && (
                <div className="rounded-md border border-emerald/30 bg-emerald-tint/40 p-3.5 text-xs">
                  <p className="font-semibold text-ink">
                    Ihr Korrekturwunsch beim Antrag:
                  </p>
                  <p className="mt-1 whitespace-pre-wrap text-slate">
                    {schufaInspectTarget.schufa.korrekturHinweis}
                  </p>
                </div>
              )}

              <p className="text-xs leading-relaxed text-slate">
                Fällt Ihnen nachträglich ein Fehler bei den eingelesenen
                Bonitätswerten auf? Über den Support können Sie direkt eine
                Korrekturprüfung für diesen Vertrag anstoßen.
              </p>

              <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line pt-4">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setSchufaInspectTarget(null)}
                >
                  Schließen
                </Button>
                <Button
                  type="button"
                  variant="spot"
                  size="sm"
                  onClick={() => {
                    const target = schufaInspectTarget.contract
                    setSchufaInspectTarget(null)
                    openSupportModal({
                      kategorie: "Korrekturwunsch zu eingelesenen Daten",
                      vertragId: String(target.vertragsId),
                      kundenName:
                        [target.vorname, target.nachname]
                          .filter(Boolean)
                          .join(" ") || undefined,
                      kundenEmail: target.email ?? clerkEmail ?? undefined,
                    })
                  }}
                >
                  <LifeBuoyIcon className="size-3.5" aria-hidden="true" />
                  Korrekturwunsch an Support senden
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Bestätigungsmodal: Alle Verträge löschen (Demo) */}
      {mounted &&
        deleteAllOpen &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-all-modal-title"
            onClick={(event) => {
              if (event.target === event.currentTarget && !isDeletingAll) {
                setDeleteAllOpen(false)
              }
            }}
            className="s4y-no-print fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm sm:p-6"
          >
            <div className="flex max-h-[90vh] w-full max-w-md flex-col overflow-hidden rounded-lg border border-line-strong bg-surface text-ink shadow-raised">
              <div className="brand-bar h-[3px] w-full shrink-0" aria-hidden="true" />
              <div className="flex shrink-0 items-start justify-between gap-4 border-b border-line px-6 py-4">
                <div>
                  <span className="eyebrow inline-flex items-center gap-1.5">
                    <Trash2Icon className="size-3.5" aria-hidden="true" />
                    Demo-Reset
                  </span>
                  <h2
                    id="delete-all-modal-title"
                    className="mt-1 font-display text-xl text-ink"
                  >
                    Alle Verträge löschen?
                  </h2>
                </div>

                <button
                  type="button"
                  disabled={isDeletingAll}
                  onClick={() => setDeleteAllOpen(false)}
                  aria-label="Dialog schließen"
                  className="inline-grid size-9 shrink-0 cursor-pointer place-items-center rounded-full border border-line-strong bg-paper text-ink transition-colors hover:bg-tint focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
                >
                  <XIcon className="size-4" aria-hidden="true" />
                </button>
              </div>

              <div className="space-y-4 overflow-y-auto p-6">
                {deleteAllError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-md border border-[var(--status-danger)] bg-risk-red-tint/60 p-3 text-xs text-ink"
                  >
                    <AlertCircleIcon
                      className="mt-0.5 size-4 shrink-0 text-[var(--status-danger)]"
                      aria-hidden="true"
                    />
                    <span>{deleteAllError}</span>
                  </div>
                )}

                <p className="text-sm leading-relaxed text-slate">
                  Möchten Sie wirklich alle vorhandenen Verträge (aktuell{" "}
                  <span className="font-mono font-semibold text-ink">
                    {contracts.length}
                  </span>
                  ) sowie die zugehörigen lokalen Vorgangs-Caches zurücksetzen?
                </p>
                <p className="rounded-md border border-line bg-paper p-3 text-xs leading-relaxed text-slate">
                  Alle Stammdaten (Tarife, Versicherungssparten, Mitarbeiter und
                  Demo-Kundendaten) bleiben vollständig erhalten.
                </p>

                <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isDeletingAll}
                    onClick={() => setDeleteAllOpen(false)}
                  >
                    Abbrechen
                  </Button>
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    disabled={isDeletingAll}
                    onClick={() => void handleDeleteAllContracts()}
                  >
                    <Trash2Icon className="size-3.5" aria-hidden="true" />
                    {isDeletingAll
                      ? "Wird gelöscht…"
                      : "Ja, alle Verträge löschen"}
                  </Button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* 2-stufiges Modal: Kündigung / Widerruf & Rückgewinnung */}
      {cancelTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="cancel-modal-title"
          onClick={(event) => {
            if (event.target === event.currentTarget && !isSubmittingCancel) {
              setCancelTarget(null)
            }
          }}
          className="s4y-no-print fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/70 p-4 sm:p-6"
        >
          <div className="w-full max-w-lg overflow-hidden rounded-lg border border-line-strong bg-surface shadow-raised">
            <div className="brand-bar h-[3px] w-full" aria-hidden="true" />
            <div className="flex items-start justify-between gap-4 border-b border-line px-6 py-4">
              <div>
                <span className="eyebrow">
                  Schritt {cancelStep === "grund" ? "1 von 2" : "2 von 2"} ·
                  Vertrag #{cancelTarget.vertragsId}
                </span>
                <h2
                  id="cancel-modal-title"
                  className="mt-1 font-display text-xl text-ink"
                >
                  {cancelStep === "grund"
                    ? "Warum möchten Sie kündigen?"
                    : "Unser persönliches Angebot für Sie"}
                </h2>
              </div>

              <button
                type="button"
                disabled={isSubmittingCancel}
                onClick={() => setCancelTarget(null)}
                aria-label="Dialog schließen"
                className="inline-grid size-9 shrink-0 cursor-pointer place-items-center rounded-full border border-line-strong bg-paper text-ink transition-colors hover:bg-tint focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
              >
                <XIcon className="size-4" aria-hidden="true" />
              </button>
            </div>

            {cancelStep === "grund" ? (
              <div className="p-6">
                <p className="text-sm text-slate">
                  Bitte teilen Sie uns kurz mit, warum Sie Ihren Vertrag{" "}
                  <span className="font-medium text-ink">
                    {formatTarifTitle(
                      cancelTarget.tarifName,
                      cancelTarget.tarifvariante
                    )}
                  </span>{" "}
                  beenden oder widerrufen möchten.
                </p>

                <fieldset className="mt-4 space-y-2.5">
                  <legend className="sr-only">Kündigungsgrund wählen</legend>
                  {CANCEL_REASONS.map((reason) => {
                    const selected = cancelReason === reason.id
                    return (
                      <label
                        key={reason.id}
                        className={cn(
                          "flex cursor-pointer items-start gap-3 rounded-md border p-3.5 transition-colors",
                          selected
                            ? "border-emerald bg-emerald-tint/55 dark:bg-emerald-tint"
                            : "border-line bg-paper hover:border-line-strong"
                        )}
                      >
                        <input
                          type="radio"
                          name="cancel-reason"
                          value={reason.id}
                          checked={selected}
                          onChange={() => setCancelReason(reason.id)}
                          className="mt-0.5 size-4 shrink-0 accent-[var(--accent-primary)]"
                        />
                        <span className="min-w-0">
                          <span
                            className={cn(
                              "block text-sm font-semibold",
                              selected
                                ? "text-ink dark:text-emerald-tint-fg"
                                : "text-ink"
                            )}
                          >
                            {reason.label}
                          </span>
                          <span
                            className={cn(
                              "mt-0.5 block text-xs",
                              selected
                                ? "text-slate dark:text-emerald-tint-fg/85"
                                : "text-slate"
                            )}
                          >
                            {reason.description}
                          </span>
                        </span>
                      </label>
                    )
                  })}
                </fieldset>

                {cancelReason === "sonstiges" && (
                  <div className="mt-3">
                    <label
                      htmlFor="cancel-custom-note"
                      className="block text-xs font-medium text-ink"
                    >
                      Kurzer Hinweis (optional)
                    </label>
                    <input
                      id="cancel-custom-note"
                      type="text"
                      maxLength={140}
                      value={cancelCustomNote}
                      onChange={(event) =>
                        setCancelCustomNote(event.target.value)
                      }
                      placeholder="z. B. geänderte Lebenssituation"
                      className="mt-1.5 h-10 w-full rounded-md border border-input bg-paper px-3 text-sm text-ink outline-none placeholder:text-slate focus-visible:ring-2 focus-visible:ring-ring"
                    />
                  </div>
                )}

                <div className="mt-6 flex flex-wrap items-center justify-end gap-2 border-t border-line pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setCancelTarget(null)}
                  >
                    Abbrechen
                  </Button>
                  <Button
                    type="button"
                    variant="spot"
                    size="sm"
                    onClick={() => {
                      setCancelError(null)
                      setCancelStep("angebot")
                    }}
                  >
                    Weiter
                    <ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
                  </Button>
                </div>
              </div>
            ) : (
              (() => {
                const activeOffer =
                  CANCEL_REASONS.find((r) => r.id === cancelReason) ??
                  CANCEL_REASONS[0]
                const alreadyDiscounted = Boolean(
                  cancelTarget.treuerabattAngewendet
                )
                const baseMonthly =
                  cancelTarget.monatsbeitrag ??
                  cancelTarget.grundpraemieMonatlich
                const discountedMonthly =
                  !alreadyDiscounted &&
                  baseMonthly != null &&
                  activeOffer.discountPercent
                    ? baseMonthly * (1 - activeOffer.discountPercent / 100)
                    : null

                return (
                  <div className="p-6">
                    <div className="rounded-lg border border-emerald/40 bg-emerald-tint/45 p-4 dark:bg-emerald-tint/65">
                      <div className="flex items-start gap-3">
                        <SparklesIcon
                          className="mt-0.5 size-5 shrink-0 text-emerald dark:text-emerald-tint-fg"
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <h3 className="text-sm font-semibold text-ink dark:text-emerald-tint-fg">
                            {alreadyDiscounted
                              ? "Ihr 10-%-Treuerabatt ist bereits aktiv"
                              : activeOffer.offerTitle}
                          </h3>
                          <p className="mt-1.5 text-xs leading-relaxed text-ink/90 dark:text-emerald-tint-fg/90">
                            {alreadyDiscounted
                              ? "Für diesen Vertrag wurde unser einmaliger 10-%-Treuerabatt bereits angewendet. Sie können Ihren vergünstigten Vertrag natürlich weiter behalten oder ihn regulär kündigen."
                              : activeOffer.offerBody}
                          </p>

                          {baseMonthly != null && discountedMonthly != null && (
                            <div className="mt-3 flex flex-wrap items-baseline gap-2 border-t border-emerald/25 pt-2.5 text-xs">
                              <span className="text-slate dark:text-emerald-tint-fg/80">
                                Ihr neuer Monatsbeitrag:
                              </span>
                              <span className="font-mono text-slate line-through tabular dark:text-emerald-tint-fg/70">
                                {EUR_FORMATTER.format(baseMonthly)}
                              </span>
                              <span className="font-mono text-sm font-bold text-ink tabular dark:text-emerald-tint-fg">
                                {EUR_FORMATTER.format(discountedMonthly)} /
                                Monat
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {cancelError && (
                      <div
                        role="alert"
                        className="mt-4 flex items-start gap-2 rounded-md border border-[var(--status-danger)] bg-risk-red-tint/60 p-3 text-xs text-ink"
                      >
                        <AlertCircleIcon
                          className="mt-0.5 size-4 shrink-0 text-[var(--status-danger)]"
                          aria-hidden="true"
                        />
                        <span>{cancelError}</span>
                      </div>
                    )}

                    <div className="mt-6 flex flex-col gap-2.5 border-t border-line pt-4">
                      {alreadyDiscounted ? (
                        <Button
                          type="button"
                          variant="spot"
                          size="sm"
                          disabled={isSubmittingCancel}
                          onClick={() => setCancelTarget(null)}
                          className="w-full justify-center"
                        >
                          Vertrag behalten (Schließen)
                        </Button>
                      ) : (
                        <Button
                          type="button"
                          variant="spot"
                          size="sm"
                          disabled={isSubmittingCancel}
                          onClick={() =>
                            void submitCancelAction("ANGEBOT_ANGENOMMEN")
                          }
                          className="w-full justify-center"
                        >
                          {isSubmittingCancel
                            ? "Wird übermittelt"
                            : "Angebot annehmen (Vertrag behalten)"}
                        </Button>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={isSubmittingCancel}
                          onClick={() => {
                            setCancelError(null)
                            setCancelStep("grund")
                          }}
                        >
                          <ArrowLeftIcon
                            data-icon="inline-start"
                            aria-hidden="true"
                          />
                          Zurück
                        </Button>

                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isSubmittingCancel}
                          onClick={() => void submitCancelAction("KUENDIGEN")}
                          className="text-slate hover:border-[var(--status-danger)]/50 hover:text-[var(--risk-red)]"
                        >
                          Trotzdem endgültig kündigen
                        </Button>
                      </div>
                    </div>
                  </div>
                )
              })()
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default function PostfachPage() {
  return (
    <Suspense
      fallback={
        <div className="wrap py-10 md:py-14">
          <div className="mx-auto h-10 max-w-4xl rounded-md bg-tint" />
        </div>
      }
    >
      <PostfachPageInner />
    </Suspense>
  )
}
