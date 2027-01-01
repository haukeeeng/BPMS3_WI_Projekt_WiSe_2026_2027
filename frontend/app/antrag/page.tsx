"use client"

import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { Suspense, useEffect, useMemo, useRef, useState } from "react"
import {
  AlertCircleIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckCircle2Icon,
  CheckIcon,
  CircleXIcon,
  CopyIcon,
  FileSearchIcon,
  FileTextIcon,
  LockIcon,
  RefreshCwIcon,
  UploadIcon,
  XIcon,
} from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  ErrorSummary,
  FormField,
  focusControl,
  type ErrorSummaryItem,
} from "@/components/ui/form-field"
import { saveActiveAntrag } from "@/lib/active-antrag-storage"
import { BACKEND_SLOTS, DEMO_CUSTOMER } from "@/lib/backend-slots"
import { saveSchufaForProcessInstance } from "@/lib/schufa-storage"
import { usePublicStammdaten } from "@/lib/use-public-stammdaten"
import {
  formatAbJahr,
  getDirectTarif,
  getMinimumFahrzeugBasisJahr,
  getTarifBasisJahr,
  KFZ_DECKUNGEN,
  SF_KLASSEN,
  SPARTEN_META,
  VORERKRANKUNGEN_OPTIONS,
  calcBmi,
  calculateDmnPreview,
  getSparteMeta,
  parseInitialSparte,
  type KfzDeckung,
  type PublicFahrzeugItem,
  type SparteKey,
} from "@/lib/sparten-catalog"
import { cn } from "@/lib/utils"

type Zahlungsweise = "MONATLICH" | "VIERTELJAEHRLICH" | "JAEHRLICH"
type AntragStep = "eingaben" | "pruefen" | "bestaetigung"
type ReviewSectionId = "tarif" | "person" | "fachdaten"

interface SchufaExtraktionResult {
  erkannt: boolean
  dokumentName: string
  nachweisToken?: string | null
  vorname?: string | null
  nachname?: string | null
  vollstaendigerName?: string | null
  geburtsdatum?: string | null
  strasse?: string | null
  hausnummer?: string | null
  plz?: string | null
  ort?: string | null
  bonitaetsScoreBasis?: number | null
  bonitaetsScore?: number | null
  ausstellungsdatum?: string | null
  negativmerkmaleVorhanden: boolean
  negativmerkmale: string
  hinweise: string[]
}

type FieldKey =
  | "vorname"
  | "nachname"
  | "geburtsdatum"
  | "email"
  | "plz"
  | "iban"
  | "koerpergroesseCm"
  | "gewichtKg"

const ZAHLUNGSWEISEN: {
  label: string
  unitLabel: string
  divisor: number
  value: Zahlungsweise
}[] = [
  { label: "Monatlich", unitLabel: "Monat", divisor: 12, value: "MONATLICH" },
  {
    label: "Vierteljährlich",
    unitLabel: "Quartal",
    divisor: 4,
    value: "VIERTELJAEHRLICH",
  },
  { label: "Jährlich", unitLabel: "Jahr", divisor: 1, value: "JAEHRLICH" },
]

const VERTRAGSLAUFZEIT_HINWEIS =
  "Unbefristet · 12 Monate Mindestlaufzeit, danach monatlich kündbar (zusätzlich 14 Tage gesetzliches Widerrufsrecht; in der Live-Demo als 30-Sekunden-Sofort-Widerrufsfenster abgebildet)."

const STEP_LIST: { id: AntragStep; label: string }[] = [
  { id: "eingaben", label: "Angaben erfassen" },
  { id: "pruefen", label: "Angaben prüfen" },
  { id: "bestaetigung", label: "Bestätigung" },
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

function normalizeTextToken(raw: string | null | undefined): string {
  return (raw ?? "").trim().replace(/\s+/g, " ").toLowerCase()
}

function formatBirthDateDE(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim())
  if (!match) return isoDate || "Nicht angegeben"
  return `${match[3]}.${match[2]}.${match[1]}`
}

function formatAddress(
  strasse: string,
  hausnummer: string,
  plz: string,
  ort: string
): string {
  const streetLine = [strasse.trim(), hausnummer.trim()]
    .filter(Boolean)
    .join(" ")
  const cityLine = [plz.trim(), ort.trim()].filter(Boolean).join(" ")
  const full = [streetLine, cityLine].filter(Boolean).join(", ")
  return full || "Nicht angegeben"
}

function computeIdentityMismatch(
  result: SchufaExtraktionResult | null,
  vorname: string,
  nachname: string,
  geburtsdatum: string
): { hasMismatch: boolean; reasons: string[] } {
  if (!result) return { hasMismatch: false, reasons: [] }

  const reasons: string[] = []
  const antragName = [vorname.trim(), nachname.trim()].filter(Boolean).join(" ")
  const pdfVorname = result.vorname?.trim() || ""
  const pdfNachname = result.nachname?.trim() || ""

  if (!pdfVorname || !pdfNachname) {
    reasons.push(
      "Name im hochgeladenen Nachweis konnte nicht eindeutig verifiziert werden."
    )
  } else if (
    normalizeTextToken(vorname) !== normalizeTextToken(pdfVorname) ||
    normalizeTextToken(nachname) !== normalizeTextToken(pdfNachname)
  ) {
    reasons.push(
      `Abweichender Name: Antrag „${antragName || "—"}“ vs. Nachweis „${pdfVorname} ${pdfNachname}“.`
    )
  }

  const pdfBirth = result.geburtsdatum?.trim() || ""
  const antragBirth = geburtsdatum.trim()
  if (!pdfBirth) {
    reasons.push("Geburtsdatum im hochgeladenen Nachweis nicht erkannt.")
  } else if (antragBirth && antragBirth !== pdfBirth) {
    reasons.push(
      `Abweichendes Geburtsdatum: Antrag „${formatBirthDateDE(antragBirth)}“ vs. Nachweis „${formatBirthDateDE(pdfBirth)}“.`
    )
  }

  return { hasMismatch: reasons.length > 0, reasons }
}

function getBonitaetScoreBadge(score: number | null | undefined) {
  if (score == null) {
    return { label: "Nicht erkannt", badgeClass: "bg-tint text-slate" }
  }
  if (score >= 80) {
    return {
      label: "Sehr gute Bonität",
      badgeClass: "bg-risk-green-tint text-risk-green",
    }
  }
  if (score >= 40) {
    return {
      label: "Mittlere Bonität (Prüfung)",
      badgeClass: "bg-risk-amber-tint text-ink",
    }
  }
  return {
    label: "Kritische Bonität",
    badgeClass: "bg-risk-red-tint text-ink",
  }
}

function validateFieldValue(key: FieldKey, rawValue: string): string | undefined {
  const value = rawValue.trim()
  switch (key) {
    case "vorname":
      return value ? undefined : "Bitte geben Sie Ihren Vornamen ein."
    case "nachname":
      return value ? undefined : "Bitte geben Sie Ihren Nachnamen ein."
    case "geburtsdatum":
      return value ? undefined : "Bitte geben Sie Ihr Geburtsdatum an."
    case "email": {
      if (!value) return "Bitte geben Sie Ihre E-Mail-Adresse ein."
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
        return "Bitte geben Sie eine gültige E-Mail-Adresse im Format name@beispiel.de ein."
      }
      return undefined
    }
    case "plz": {
      if (!value) return undefined
      if (!/^\d{5}$/.test(value)) {
        return "Bitte geben Sie eine 5-stellige Postleitzahl ein."
      }
      return undefined
    }
    case "iban": {
      if (!value) return undefined
      const normalized = value.replace(/\s+/g, "").toUpperCase()
      if (!/^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(normalized)) {
        return "Bitte prüfen Sie die IBAN (Ländercode und Ziffern ohne Sonderzeichen)."
      }
      return undefined
    }
    case "koerpergroesseCm": {
      const parsed = Number.parseInt(value, 10)
      if (!value || !Number.isFinite(parsed) || parsed < 50 || parsed > 250) {
        return "Bitte geben Sie eine Körpergröße zwischen 50 und 250 cm an."
      }
      return undefined
    }
    case "gewichtKg": {
      const parsed = Number.parseFloat(value.replace(",", "."))
      if (!value || !Number.isFinite(parsed) || parsed < 20 || parsed > 300) {
        return "Bitte geben Sie ein Gewicht zwischen 20 und 300 kg an."
      }
      return undefined
    }
  }
}

function AntragStepper({ currentStep }: { currentStep: AntragStep }) {
  const activeIndex = STEP_LIST.findIndex((s) => s.id === currentStep)
  return (
    <nav aria-label="Fortschritt des Antrags" className="mt-6">
      <ol className="grid gap-3 border-y border-line py-4 sm:grid-cols-3">
        {STEP_LIST.map((step, index) => {
          const isDone = index < activeIndex
          const isCurrent = index === activeIndex
          return (
            <li
              key={step.id}
              aria-current={isCurrent ? "step" : undefined}
              className="flex items-center gap-3"
            >
              <span
                className={cn(
                  "grid size-7 shrink-0 place-items-center rounded-full font-mono text-xs font-semibold",
                  isDone
                    ? "bg-primary text-primary-foreground"
                    : isCurrent
                      ? "border-2 border-emerald bg-emerald-tint text-emerald-tint-fg"
                      : "border border-line-strong bg-surface text-slate"
                )}
              >
                {isDone ? (
                  <CheckIcon className="size-3.5" aria-hidden="true" />
                ) : (
                  index + 1
                )}
              </span>
              <span
                className={cn(
                  "text-sm",
                  isCurrent
                    ? "font-semibold text-ink"
                    : isDone
                      ? "font-medium text-ink"
                      : "text-slate"
                )}
              >
                {step.label}
              </span>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

function AntragForm({
  initialSparte,
  initialKfzDeckung,
}: {
  initialSparte: SparteKey
  initialKfzDeckung: KfzDeckung | null
}) {
  const [step, setStep] = useState<AntragStep>("eingaben")
  const {
    data: stammdaten,
    status: stammdatenStatus,
    retry: retryStammdaten,
  } = usePublicStammdaten()
  const [deployingModels, setDeployingModels] = useState(false)

  // Sparte, Tarif, Zahlungsweise
  const [sparte, setSparte] = useState<SparteKey>(initialSparte)
  const [zahlungsweise, setZahlungsweise] =
    useState<Zahlungsweise>("MONATLICH")

  // Personendaten
  const [vorname, setVorname] = useState<string>(DEMO_CUSTOMER.firstName)
  const [nachname, setNachname] = useState<string>(DEMO_CUSTOMER.lastName)
  const [geburtsdatum, setGeburtsdatum] = useState<string>(
    DEMO_CUSTOMER.birthDate
  )
  const [email, setEmail] = useState<string>(DEMO_CUSTOMER.email)
  const [strasse, setStrasse] = useState<string>(DEMO_CUSTOMER.street)
  const [hausnummer, setHausnummer] = useState<string>(DEMO_CUSTOMER.houseNumber)
  const [plz, setPlz] = useState<string>(DEMO_CUSTOMER.postalCode)
  const [ort, setOrt] = useState<string>(DEMO_CUSTOMER.city)
  const [berufsgruppe, setBerufsgruppe] = useState<string>(
    DEMO_CUSTOMER.berufsgruppe
  )
  const [iban, setIban] = useState<string>(DEMO_CUSTOMER.iban)

  // Gesundheit (Zahnzusatz & Pflegezusatz)
  const [koerpergroesseCm, setKoerpergroesseCm] = useState<string>(
    DEMO_CUSTOMER.heightCm
  )
  const [gewichtKg, setGewichtKg] = useState<string>(DEMO_CUSTOMER.weightKg)
  const [raucher, setRaucher] = useState<boolean>(false)
  const [vorerkrankungen, setVorerkrankungen] = useState<string[]>([])
  const [vorerkrankungenDetails, setVorerkrankungenDetails] = useState("")
  const [geplanteEingriffe, setGeplanteEingriffe] = useState(false)

  // Zahnzusatz
  const [fehlendeZaehneAnzahl, setFehlendeZaehneAnzahl] = useState("0")
  const [vorhandenerZahnersatzAnzahl, setVorhandenerZahnersatzAnzahl] =
    useState("0")
  const [zahnersatzErneuerungsbeduerftig, setZahnersatzErneuerungsbeduerftig] =
    useState(false)
  const [angerateneBehandlungen, setAngerateneBehandlungen] = useState(false)
  const [laufendeBehandlung, setLaufendeBehandlung] = useState(false)
  const [parodontoseBehandlung, setParodontoseBehandlung] = useState(false)
  const [knirscherschieneVerordnet, setKnirscherschieneVerordnet] =
    useState(false)
  const [
    gewuenschterErstattungssatzProzent,
    setGewuenschterErstattungssatzProzent,
  ] = useState("80")

  // Pflegezusatz
  const [pflegegradStatus, setPflegegradStatus] = useState("KEINER")
  const [versorgungsart, setVersorgungsart] = useState(
    "AMBULANT_UND_STATIONAER"
  )
  const [gewuenschteMonatsrente, setGewuenschteMonatsrente] = useState("1000")
  const [dynamikAktiv, setDynamikAktiv] = useState(false)
  const [schwerbehindertenausweis, setSchwerbehindertenausweis] =
    useState(false)
  const [einschraenkungenAlltag, setEinschraenkungenAlltag] = useState(false)
  const [einschraenkungenDetails, setEinschraenkungenDetails] = useState("")
  const [fruehererAntragAbgelehnt, setFruehererAntragAbgelehnt] =
    useState(false)

  // KFZ
  const [kfzDeckung, setKfzDeckung] = useState<KfzDeckung>(
    initialKfzDeckung ?? "KFZ_HAFTPFLICHT"
  )
  const [selectedFin, setSelectedFin] = useState("")
  const [kennzeichen, setKennzeichen] = useState("K-SY 2026")
  const [jahreskilometer, setJahreskilometer] = useState("12000")
  const [stellplatz, setStellplatz] = useState("EINZELGARAGE")
  const [juengsterFahrerGeburtsdatum, setJuengsterFahrerGeburtsdatum] =
    useState<string>(DEMO_CUSTOMER.birthDate)
  const [sfKlasseHaftpflicht, setSfKlasseHaftpflicht] = useState("SF5")
  const [sfKlasseVollkasko, setSfKlasseVollkasko] = useState("SF5")

  // Hausrat
  const [wohnflaecheQm, setWohnflaecheQm] = useState("75")
  const [gebaeudeart, setGebaeudeart] = useState("MEHRFAMILIENHAUS")
  const [bauartklasse, setBauartklasse] = useState("MASSIVBAUWEISE")
  const [wohnungslage, setWohnungslage] = useState("OBERE_ETAGEN")
  const [sicherheitsstandard, setSicherheitsstandard] = useState("KEINER")
  const [vorschaedenAnzahl, setVorschaedenAnzahl] = useState("0")
  const [vorschaedenArt, setVorschaedenArt] = useState("")
  const [fahrraddiebstahlAktiv, setFahrraddiebstahlAktiv] = useState(false)
  const [fahrraddiebstahlSumme, setFahrraddiebstahlSumme] = useState("1500")
  const [elementarschaedenAktiv, setElementarschaedenAktiv] = useState(false)
  const [glasbruchAktiv, setGlasbruchAktiv] = useState(false)

  // Privathaftpflicht
  const [tarifart, setTarifart] = useState("SINGLE")
  const [vorversichererSchadenfrei, setVorversichererSchadenfrei] =
    useState(true)
  const [vorversicherungGekuendigt, setVorversicherungGekuendigt] =
    useState(false)
  const [vorschadenAnzahl, setVorschadenAnzahl] = useState("0")
  const [vorschaedenHoehe, setVorschaedenHoehe] = useState("0")
  const [kleintiereVorhanden, setKleintiereVorhanden] = useState(false)
  const [ehrenamtAktiv, setEhrenamtAktiv] = useState(false)
  const [immobilienbesitz, setImmobilienbesitz] = useState(false)

  // Bonitätsnachweis (PDF)
  const [schufaUploading, setSchufaUploading] = useState(false)
  const [schufaUploadError, setSchufaUploadError] = useState<string | null>(
    null
  )
  const [schufaResult, setSchufaResult] =
    useState<SchufaExtraktionResult | null>(null)
  const [schufaKorrekturOffen, setSchufaKorrekturOffen] = useState(false)
  const [schufaKorrekturHinweis, setSchufaKorrekturHinweis] = useState("")
  const [autoFilledFields, setAutoFilledFields] = useState<string[]>([])
  const schufaFileInputRef = useRef<HTMLInputElement>(null)

  // Validation & Review state
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<FieldKey, string>>
  >({})
  const [errorFocusSignal, setErrorFocusSignal] = useState(0)
  const [declarationAccepted, setDeclarationAccepted] = useState(false)
  const [declarationError, setDeclarationError] = useState<string | null>(null)
  const [reviewFocusSignal, setReviewFocusSignal] = useState(0)
  const [editingSection, setEditingSection] = useState<ReviewSectionId | null>(
    null
  )
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [submittedInstanceKey, setSubmittedInstanceKey] = useState<
    number | null
  >(null)
  const [copiedReference, setCopiedReference] = useState(false)
  const confirmationHeadingRef = useRef<HTMLHeadingElement>(null)
  const copyTimerRef = useRef<number | null>(null)

  useEffect(() => {
    if (step === "bestaetigung") {
      confirmationHeadingRef.current?.focus({ preventScroll: false })
    }
  }, [step])

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current)
      }
    }
  }, [])

  const fahrzeuge: readonly PublicFahrzeugItem[] = useMemo(
    () => (stammdatenStatus === "ready" ? stammdaten?.fahrzeuge ?? [] : []),
    [stammdaten?.fahrzeuge, stammdatenStatus]
  )
  const activeFahrzeug =
    fahrzeuge.find((f) => f.fin === selectedFin) ?? fahrzeuge[0] ?? null
  const minimumKfzBasisJahr = getMinimumFahrzeugBasisJahr(fahrzeuge)
  const dbTarife = useMemo(
    () => stammdaten?.tarife ?? [],
    [stammdaten?.tarife]
  )
  const availableKfzDeckungen = useMemo(
    () =>
      KFZ_DECKUNGEN.filter((deckung) =>
        getDirectTarif(dbTarife, "KFZ", deckung.value)
      ),
    [dbTarife]
  )
  const selectedKfzDeckung = availableKfzDeckungen.some(
    (deckung) => deckung.value === kfzDeckung
  )
    ? kfzDeckung
    : undefined
  const availableSparten = useMemo(
    () =>
      SPARTEN_META.filter((meta) =>
        meta.key === "KFZ"
          ? availableKfzDeckungen.length > 0
          : Boolean(getDirectTarif(dbTarife, meta.key))
      ),
    [availableKfzDeckungen.length, dbTarife]
  )
  const sparteMeta = getSparteMeta(sparte)
  const isHealthSparte = sparte === "zahnzusatz" || sparte === "pflegezusatz"

  const selectedTarifDb = useMemo(() => {
    return getDirectTarif(
      dbTarife,
      sparte,
      sparte === "KFZ" ? selectedKfzDeckung : undefined
    )
  }, [dbTarife, sparte, selectedKfzDeckung])
  const selectedTarifBasisJahr = getTarifBasisJahr(selectedTarifDb)

  const activeTarifLabel =
    selectedTarifDb?.tarifName ?? "Kein DB-Tarif verfügbar"
  const activeDeckungEur = selectedTarifDb?.deckungssumme ?? null
  const catalogSelectionError = (() => {
    if (stammdatenStatus === "loading") {
      return "Die Tarife und Fahrzeuge werden noch aus der Datenbank geladen."
    }
    if (stammdatenStatus === "error") {
      return "Die Tarife und Fahrzeuge konnten nicht aus der Datenbank geladen werden."
    }
    if (!selectedTarifDb || selectedTarifDb.id == null) {
      return "Für diese Auswahl ist kein Direkt-/Standard-Tarif in der Datenbank verfügbar."
    }
    if (
      selectedTarifDb.tarifName == null ||
      selectedTarifDb.tarifvariante == null
    ) {
      return "Beim ausgewählten Datenbank-Tarif fehlen Name oder Variante."
    }
    if (selectedTarifBasisJahr == null) {
      return "Für den ausgewählten Datenbank-Tarif fehlt der Grundpreis."
    }
    if (activeDeckungEur == null) {
      return "Für den ausgewählten Datenbank-Tarif fehlt die Deckungssumme."
    }
    if (sparte === "KFZ" && !activeFahrzeug) {
      return "Für die KFZ-Vorschau ist ein Fahrzeug aus der Datenbank erforderlich."
    }
    if (sparte === "KFZ" && activeFahrzeug?.basisJahrespreis == null) {
      return "Für das ausgewählte Datenbank-Fahrzeug fehlt der Basis-Jahrespreis."
    }
    return null
  })()
  const canContinueWithDbData = catalogSelectionError === null

  const preview = useMemo(
    () =>
      calculateDmnPreview({
        sparte,
        basisJahrespraemie: selectedTarifBasisJahr,
        geburtsdatum,
        koerpergroesseCm,
        gewichtKg,
        raucher,
        vorerkrankungen,
        fehlendeZaehneAnzahl,
        zahnersatzErneuerungsbeduerftig,
        parodontoseBehandlung,
        laufendeBehandlung,
        knirscherschieneVerordnet,
        gewuenschterErstattungssatzProzent,
        schwerbehindertenausweis,
        einschraenkungenAlltag,
        versorgungsart,
        dynamikAktiv,
        kfzBasisJahrespreis: minimumKfzBasisJahr,
        kfzDeckung: selectedKfzDeckung ?? kfzDeckung,
        jahreskilometer,
        stellplatz,
        juengsterFahrerGeburtsdatum,
        sfKlasseHaftpflicht,
        sfKlasseVollkasko,
        wohnflaecheQm,
        gebaeudeart,
        bauartklasse,
        wohnungslage,
        sicherheitsstandard,
        vorschaedenAnzahl,
        fahrraddiebstahlAktiv,
        fahrraddiebstahlSumme,
        elementarschaedenAktiv,
        glasbruchAktiv,
        tarifart,
        vorversichererSchadenfrei,
        vorversicherungGekuendigt,
        vorschadenAnzahl,
        vorschaedenHoehe,
        kleintiereVorhanden,
        immobilienbesitz,
      }),
    [
      sparte,
      selectedTarifBasisJahr,
      geburtsdatum,
      koerpergroesseCm,
      gewichtKg,
      raucher,
      vorerkrankungen,
      fehlendeZaehneAnzahl,
      zahnersatzErneuerungsbeduerftig,
      parodontoseBehandlung,
      laufendeBehandlung,
      knirscherschieneVerordnet,
      gewuenschterErstattungssatzProzent,
      schwerbehindertenausweis,
      einschraenkungenAlltag,
      versorgungsart,
      dynamikAktiv,
      minimumKfzBasisJahr,
      selectedKfzDeckung,
      kfzDeckung,
      jahreskilometer,
      stellplatz,
      juengsterFahrerGeburtsdatum,
      sfKlasseHaftpflicht,
      sfKlasseVollkasko,
      wohnflaecheQm,
      gebaeudeart,
      bauartklasse,
      wohnungslage,
      sicherheitsstandard,
      vorschaedenAnzahl,
      fahrraddiebstahlAktiv,
      fahrraddiebstahlSumme,
      elementarschaedenAktiv,
      glasbruchAktiv,
      tarifart,
      vorversichererSchadenfrei,
      vorversicherungGekuendigt,
      vorschadenAnzahl,
      vorschaedenHoehe,
      kleintiereVorhanden,
      immobilienbesitz,
    ]
  )

  const selectedZahlung =
    ZAHLUNGSWEISEN.find((z) => z.value === zahlungsweise) ?? ZAHLUNGSWEISEN[0]
  const intervalEur = preview.gesamtJahr / selectedZahlung.divisor
  const bmi = calcBmi(koerpergroesseCm, gewichtKg)

  const activeFieldOrder: FieldKey[] = isHealthSparte
    ? [
        "vorname",
        "nachname",
        "geburtsdatum",
        "email",
        "plz",
        "iban",
        "koerpergroesseCm",
        "gewichtKg",
      ]
    : ["vorname", "nachname", "geburtsdatum", "email", "plz", "iban"]

  function getValueByKey(key: FieldKey): string {
    switch (key) {
      case "vorname":
        return vorname
      case "nachname":
        return nachname
      case "geburtsdatum":
        return geburtsdatum
      case "email":
        return email
      case "plz":
        return plz
      case "iban":
        return iban
      case "koerpergroesseCm":
        return koerpergroesseCm
      case "gewichtKg":
        return gewichtKg
    }
  }

  function handleFieldChange(
    key: FieldKey,
    nextValue: string,
    setter: (value: string) => void
  ) {
    setter(nextValue)
    if (fieldErrors[key]) {
      const nextErr = validateFieldValue(key, nextValue)
      if (!nextErr) {
        setFieldErrors((prev) => {
          const copy = { ...prev }
          delete copy[key]
          return copy
        })
      }
    }
  }

  function handleFixedFormatBlur(key: "email" | "plz" | "iban", value: string) {
    if (!value.trim()) return
    const nextErr = validateFieldValue(key, value)
    setFieldErrors((prev) => {
      if (!nextErr) {
        if (!prev[key]) return prev
        const copy = { ...prev }
        delete copy[key]
        return copy
      }
      return { ...prev, [key]: nextErr }
    })
  }

  function toggleVorerkrankung(code: string) {
    setVorerkrankungen((prev) =>
      prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
    )
  }

  function fillDemoData() {
    setVorname(DEMO_CUSTOMER.firstName)
    setNachname(DEMO_CUSTOMER.lastName)
    setGeburtsdatum(DEMO_CUSTOMER.birthDate)
    setEmail(DEMO_CUSTOMER.email)
    setStrasse(DEMO_CUSTOMER.street)
    setHausnummer(DEMO_CUSTOMER.houseNumber)
    setPlz(DEMO_CUSTOMER.postalCode)
    setOrt(DEMO_CUSTOMER.city)
    setBerufsgruppe(DEMO_CUSTOMER.berufsgruppe)
    setIban(DEMO_CUSTOMER.iban)
    setKoerpergroesseCm(DEMO_CUSTOMER.heightCm)
    setGewichtKg(DEMO_CUSTOMER.weightKg)
    setRaucher(false)
    setVorerkrankungen([])
    setVorerkrankungenDetails("")
    setGeplanteEingriffe(false)
    setFehlendeZaehneAnzahl("0")
    setVorhandenerZahnersatzAnzahl("0")
    setZahnersatzErneuerungsbeduerftig(false)
    setAngerateneBehandlungen(false)
    setLaufendeBehandlung(false)
    setParodontoseBehandlung(false)
    setKnirscherschieneVerordnet(false)
    setGewuenschterErstattungssatzProzent("80")
    setPflegegradStatus("KEINER")
    setVersorgungsart("AMBULANT_UND_STATIONAER")
    setGewuenschteMonatsrente("1000")
    setDynamikAktiv(false)
    setSchwerbehindertenausweis(false)
    setEinschraenkungenAlltag(false)
    setFruehererAntragAbgelehnt(false)
    setSelectedFin(fahrzeuge[0]?.fin ?? "")
    setKennzeichen("K-SY 2026")
    setJahreskilometer("12000")
    setStellplatz("EINZELGARAGE")
    setJuengsterFahrerGeburtsdatum(DEMO_CUSTOMER.birthDate)
    setSfKlasseHaftpflicht("SF5")
    setSfKlasseVollkasko("SF5")
    setWohnflaecheQm("75")
    setGebaeudeart("MEHRFAMILIENHAUS")
    setBauartklasse("MASSIVBAUWEISE")
    setWohnungslage("OBERE_ETAGEN")
    setSicherheitsstandard("EINBRUCHHEMMENDE_TUEREN_FENSTER")
    setVorschaedenAnzahl("0")
    setFahrraddiebstahlAktiv(false)
    setElementarschaedenAktiv(false)
    setGlasbruchAktiv(false)
    setTarifart("SINGLE")
    setVorversichererSchadenfrei(true)
    setVorversicherungGekuendigt(false)
    setVorschadenAnzahl("0")
    setVorschaedenHoehe("0")
    setKleintiereVorhanden(false)
    setEhrenamtAktiv(false)
    setImmobilienbesitz(false)
    setFieldErrors({})
    setSubmitError(null)
    toast.success("Demo-Daten übernommen", {
      description: `Passend zur Sparte ${sparteMeta.label} ausgefüllt.`,
    })
  }

  function clearSchufaUpload() {
    setSchufaResult(null)
    setSchufaUploadError(null)
    setSchufaKorrekturOffen(false)
    setSchufaKorrekturHinweis("")
    setAutoFilledFields([])
    if (schufaFileInputRef.current) {
      schufaFileInputRef.current.value = ""
    }
  }

  async function handleDeployModels() {
    setDeployingModels(true)
    try {
      const res = await fetch(
        `${BACKEND_SLOTS.baseUrl}${BACKEND_SLOTS.camundaDeployPath}`,
        { method: "POST" }
      )
      const data = (await res.json().catch(() => ({}))) as Record<
        string,
        unknown
      >
      if (res.ok) {
        toast.success("Camunda-Modelle synchronisiert", {
          description: `${String(data.deployedCount ?? 0)} Dateien erfolgreich deployed.`,
        })
        retryStammdaten()
      } else {
        toast.error("Synchronisierung fehlgeschlagen", {
          description:
            "Bitte prüfen Sie, ob Camunda 8 auf Port 8080 gestartet ist.",
        })
      }
    } catch {
      toast.error("Backend nicht erreichbar", {
        description: "Bitte starten Sie das Backend auf Port 9090.",
      })
    } finally {
      setDeployingModels(false)
    }
  }

  async function handleSchufaFileChange(
    event: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0]
    if (!file) return

    if (file.size > 5 * 1024 * 1024) {
      setSchufaUploadError("Die PDF-Datei darf maximal 5 MB groß sein.")
      event.target.value = ""
      return
    }

    const isPdfMime = file.type === "application/pdf"
    const isPdfExt = file.name.toLowerCase().endsWith(".pdf")
    if (!isPdfMime && !isPdfExt) {
      setSchufaUploadError(
        "Ungültiges Dateiformat. Bitte laden Sie ausschließlich eine PDF-Datei hoch."
      )
      event.target.value = ""
      return
    }

    setSchufaUploading(true)
    setSchufaUploadError(null)

    try {
      const formData = new FormData()
      formData.append("file", file)

      const response = await fetch(
        `${BACKEND_SLOTS.baseUrl}${BACKEND_SLOTS.schufaUploadPath}`,
        { method: "POST", body: formData }
      )
      const payload = (await response.json().catch(() => null)) as Record<
        string,
        unknown
      > | null

      if (!response.ok || !payload) {
        const msg =
          (typeof payload?.error === "string" && payload.error.trim()) ||
          `Bonitätsnachweis konnte nicht ausgelesen werden (HTTP ${response.status}).`
        setSchufaUploadError(msg)
        event.target.value = ""
        return
      }

      const extracted = payload as unknown as SchufaExtraktionResult
      setSchufaResult(extracted)
      if (!extracted.erkannt) {
        setSchufaKorrekturOffen(true)
      }

      const filled: string[] = []
      const keysToClear: FieldKey[] = []

      if (extracted.vorname?.trim()) {
        setVorname(extracted.vorname.trim())
        filled.push("Vorname")
        keysToClear.push("vorname")
      }
      if (extracted.nachname?.trim()) {
        setNachname(extracted.nachname.trim())
        filled.push("Nachname")
        keysToClear.push("nachname")
      }
      if (extracted.geburtsdatum?.trim()) {
        setGeburtsdatum(extracted.geburtsdatum.trim())
        filled.push("Geburtsdatum")
        keysToClear.push("geburtsdatum")
      }
      if (extracted.strasse?.trim()) {
        setStrasse(extracted.strasse.trim())
        filled.push("Straße")
      }
      if (extracted.hausnummer?.trim()) {
        setHausnummer(extracted.hausnummer.trim())
        filled.push("Hausnummer")
      }
      if (extracted.plz?.trim()) {
        setPlz(extracted.plz.trim())
        filled.push("PLZ")
        keysToClear.push("plz")
      }
      if (extracted.ort?.trim()) {
        setOrt(extracted.ort.trim())
        filled.push("Ort")
      }

      if (keysToClear.length > 0) {
        setFieldErrors((prev) => {
          const next = { ...prev }
          for (const key of keysToClear) delete next[key]
          return next
        })
      }
      setAutoFilledFields(filled)

      toast.success("Bonitätsnachweis eingelesen", {
        description:
          extracted.bonitaetsScore != null
            ? `Basisscore ${extracted.bonitaetsScore} % · ${filled.length} Stammdatenfelder übernommen`
            : extracted.dokumentName,
      })
    } catch {
      setSchufaUploadError("Der PDF-Prüfservice ist derzeit nicht erreichbar.")
    } finally {
      setSchufaUploading(false)
    }
  }

  function clearForm() {
    setVorname("")
    setNachname("")
    setGeburtsdatum("")
    setEmail("")
    setStrasse("")
    setHausnummer("")
    setPlz("")
    setOrt("")
    setBerufsgruppe("")
    setIban("")
    clearSchufaUpload()
    setFieldErrors({})
    setDeclarationAccepted(false)
    setDeclarationError(null)
    setSubmitError(null)
  }

  function startNewApplication() {
    setStep("eingaben")
    setEditingSection(null)
    setSubmittedInstanceKey(null)
    clearSchufaUpload()
    setDeclarationAccepted(false)
    setDeclarationError(null)
    setSubmitError(null)
    setFieldErrors({})
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  function handleContinueToReview(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!canContinueWithDbData) {
      setSubmitError(
        catalogSelectionError ??
          "Die Datenbank-Stammdaten reichen für diese Auswahl nicht aus."
      )
      return
    }

    const nextErrors: Partial<Record<FieldKey, string>> = {}
    for (const key of activeFieldOrder) {
      const err = validateFieldValue(key, getValueByKey(key))
      if (err) nextErrors[key] = err
    }

    setFieldErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      setErrorFocusSignal((prev) => prev + 1)
      return
    }

    setEditingSection(null)
    setSubmitError(null)
    setDeclarationError(null)
    setStep("pruefen")
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  function validateInlinePerson(): boolean {
    const keys: FieldKey[] = ["vorname", "nachname", "geburtsdatum", "email", "plz", "iban"]
    const nextErrors: Partial<Record<FieldKey, string>> = {}
    for (const key of keys) {
      const err = validateFieldValue(key, getValueByKey(key))
      if (err) nextErrors[key] = err
    }
    setFieldErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      const first = keys.find((k) => Boolean(nextErrors[k]))
      if (first) focusControl(`inline-${first}`)
      return false
    }
    return true
  }

  async function handleFinalSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (editingSection !== null) {
      setSubmitError(
        "Bitte schließen Sie zuerst die offene Bearbeitung ab."
      )
      return
    }

    if (!canContinueWithDbData) {
      setSubmitError(
        catalogSelectionError ??
          "Die Datenbank-Stammdaten reichen für diese Auswahl nicht aus."
      )
      return
    }

    if (!declarationAccepted) {
      setDeclarationError(
        "Bitte bestätigen Sie die Erklärung, bevor Sie den Antrag absenden."
      )
      setReviewFocusSignal((prev) => prev + 1)
      return
    }

    const tarifDb = selectedTarifDb
    if (
      !tarifDb ||
      tarifDb.id == null ||
      tarifDb.tarifName == null ||
      tarifDb.tarifvariante == null ||
      activeDeckungEur == null ||
      (sparte === "KFZ" &&
        (!activeFahrzeug || activeFahrzeug.basisJahrespreis == null))
    ) {
      setSubmitError(
        "Der Datenbank-Tarif oder das ausgewählte Datenbank-Fahrzeug ist unvollständig."
      )
      return
    }

    setIsSubmitting(true)
    setSubmitError(null)
    setDeclarationError(null)

    const parsedHeight = Number.parseInt(koerpergroesseCm, 10)
    const parsedWeight = Number.parseFloat(gewichtKg.replace(",", "."))

    const requestBody = {
      sparte,
      tarifID: tarifDb.id,
      tarifName: tarifDb.tarifName,
      tarifvariante: tarifDb.tarifvariante,
      zahlungsweise,
      mitarbeiter: "SELF_SERVICE",
      bestandskunde: false,
      vorname: vorname.trim(),
      nachname: nachname.trim(),
      geburtsdatum: geburtsdatum.trim(),
      email: email.trim() || undefined,
      strasse: strasse.trim() || undefined,
      hausnummer: hausnummer.trim() || undefined,
      plz: plz.trim() || undefined,
      ort: ort.trim() || undefined,
      berufsgruppe: berufsgruppe.trim() || undefined,
      iban: iban.trim() || undefined,
      // Gesundheit
      koerpergroesseCm: isHealthSparte && Number.isFinite(parsedHeight) ? parsedHeight : undefined,
      gewichtKg: isHealthSparte && Number.isFinite(parsedWeight) ? parsedWeight : undefined,
      koerpergewichtKg: isHealthSparte && Number.isFinite(parsedWeight) ? parsedWeight : undefined,
      raucher: isHealthSparte ? raucher : undefined,
      vorerkrankungen: isHealthSparte ? vorerkrankungen : undefined,
      vorerkrankungenListe: isHealthSparte ? vorerkrankungen : undefined,
      vorerkrankungenDetails:
        isHealthSparte && vorerkrankungenDetails.trim()
          ? vorerkrankungenDetails.trim()
          : undefined,
      geplanteEingriffe: isHealthSparte ? geplanteEingriffe : undefined,
      // Zahnzusatz
      fehlendeZaehneAnzahl:
        sparte === "zahnzusatz" ? Number.parseInt(fehlendeZaehneAnzahl || "0", 10) || 0 : undefined,
      vorhandenerZahnersatzAnzahl:
        sparte === "zahnzusatz" ? Number.parseInt(vorhandenerZahnersatzAnzahl || "0", 10) || 0 : undefined,
      zahnersatzErneuerungsbeduerftig:
        sparte === "zahnzusatz" ? zahnersatzErneuerungsbeduerftig : undefined,
      angerateneBehandlungen:
        sparte === "zahnzusatz" ? angerateneBehandlungen : undefined,
      laufendeBehandlung:
        sparte === "zahnzusatz" ? laufendeBehandlung : undefined,
      parodontoseBehandlung:
        sparte === "zahnzusatz" ? parodontoseBehandlung : undefined,
      knirscherschieneVerordnet:
        sparte === "zahnzusatz" ? knirscherschieneVerordnet : undefined,
      gewuenschterErstattungssatzProzent:
        sparte === "zahnzusatz" ? gewuenschterErstattungssatzProzent : undefined,
      // Pflegezusatz
      pflegegradStatus: sparte === "pflegezusatz" ? pflegegradStatus : undefined,
      versorgungsart: sparte === "pflegezusatz" ? versorgungsart : undefined,
      gewuenschteMonatsrente:
        sparte === "pflegezusatz" ? Number.parseFloat(gewuenschteMonatsrente || "1000") || 1000 : undefined,
      dynamikAktiv: sparte === "pflegezusatz" ? dynamikAktiv : undefined,
      schwerbehindertenausweis:
        sparte === "pflegezusatz" ? schwerbehindertenausweis : undefined,
      einschraenkungenAlltag:
        sparte === "pflegezusatz" ? einschraenkungenAlltag : undefined,
      einschraenkungenDetails:
        sparte === "pflegezusatz" && einschraenkungenDetails.trim()
          ? einschraenkungenDetails.trim()
          : undefined,
      fruehererAntragAbgelehnt:
        sparte === "pflegezusatz" ? fruehererAntragAbgelehnt : undefined,
      // KFZ
      fin: sparte === "KFZ" ? activeFahrzeug?.fin : undefined,
      kennzeichen: sparte === "KFZ" ? kennzeichen.trim() || undefined : undefined,
      jahreskilometer:
        sparte === "KFZ" ? Number.parseInt(jahreskilometer || "12000", 10) || 12000 : undefined,
      stellplatz: sparte === "KFZ" ? stellplatz : undefined,
      juengsterFahrerGeburtsdatum:
        sparte === "KFZ" ? (juengsterFahrerGeburtsdatum || geburtsdatum) : undefined,
      sfKlasseHaftpflicht: sparte === "KFZ" ? sfKlasseHaftpflicht : undefined,
      sfKlasseVollkasko:
        sparte === "KFZ" && selectedKfzDeckung === "KFZ_VOLLKASKO"
          ? sfKlasseVollkasko
          : undefined,
      // Hausrat
      wohnflaecheQm:
        sparte === "HAUSRAT" ? Number.parseInt(wohnflaecheQm || "75", 10) || 75 : undefined,
      gebaeudeart: sparte === "HAUSRAT" ? gebaeudeart : undefined,
      bauartklasse: sparte === "HAUSRAT" ? bauartklasse : undefined,
      wohnungslage: sparte === "HAUSRAT" ? wohnungslage : undefined,
      sicherheitsstandard: sparte === "HAUSRAT" ? sicherheitsstandard : undefined,
      vorschaedenAnzahl:
        sparte === "HAUSRAT"
          ? Number.parseInt(vorschaedenAnzahl || "0", 10) || 0
          : sparte === "PRIVATHAFTPFLICHT"
            ? Number.parseInt(vorschadenAnzahl || "0", 10) || 0
            : undefined,
      vorschaedenArt:
        sparte === "HAUSRAT" && vorschaedenArt.trim()
          ? vorschaedenArt.trim()
          : undefined,
      fahrraddiebstahlAktiv:
        sparte === "HAUSRAT" ? fahrraddiebstahlAktiv : undefined,
      fahrraddiebstahlSumme:
        sparte === "HAUSRAT" && fahrraddiebstahlAktiv
          ? Number.parseFloat(fahrraddiebstahlSumme.replace(",", ".")) || 0
          : undefined,
      elementarschaedenAktiv:
        sparte === "HAUSRAT" ? elementarschaedenAktiv : undefined,
      glasbruchAktiv: sparte === "HAUSRAT" ? glasbruchAktiv : undefined,
      // Privathaftpflicht
      tarifart: sparte === "PRIVATHAFTPFLICHT" ? tarifart : undefined,
      vorversichererSchadenfrei:
        sparte === "PRIVATHAFTPFLICHT" ? vorversichererSchadenfrei : undefined,
      vorversicherungGekuendigt:
        sparte === "PRIVATHAFTPFLICHT" ? vorversicherungGekuendigt : undefined,
      vorschadenAnzahl:
        sparte === "PRIVATHAFTPFLICHT"
          ? Number.parseInt(vorschadenAnzahl || "0", 10) || 0
          : undefined,
      vorschaedenHoehe:
        sparte === "PRIVATHAFTPFLICHT"
          ? Number.parseFloat(vorschaedenHoehe.replace(",", ".")) || 0
          : undefined,
      kleintiereVorhanden:
        sparte === "PRIVATHAFTPFLICHT" ? kleintiereVorhanden : undefined,
      ehrenamtAktiv:
        sparte === "PRIVATHAFTPFLICHT" ? ehrenamtAktiv : undefined,
      immobilienbesitz:
        sparte === "PRIVATHAFTPFLICHT" ? immobilienbesitz : undefined,
      // Bonitätsnachweis
      bonitaetsScore: schufaResult?.bonitaetsScore ?? undefined,
      bonitaetNachweisToken: schufaResult?.nachweisToken || undefined,
      bonitaetDokumentName: schufaResult?.dokumentName || undefined,
      bonitaetPdfVorname: schufaResult?.vorname || undefined,
      bonitaetPdfNachname: schufaResult?.nachname || undefined,
      bonitaetPdfGeburtsdatum: schufaResult?.geburtsdatum || undefined,
      schufaDokumentName: schufaResult?.dokumentName || undefined,
      schufaAusstellungsdatum: schufaResult?.ausstellungsdatum || undefined,
      schufaNegativmerkmale: schufaResult?.negativmerkmale || undefined,
      schufaKorrekturHinweis: schufaKorrekturHinweis.trim() || undefined,
    }

    try {
      const response = await fetch(
        `${BACKEND_SLOTS.baseUrl}${BACKEND_SLOTS.startAntragPath}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(requestBody),
        }
      )

      const payload = (await response.json().catch(() => null)) as Record<
        string,
        unknown
      > | null

      if (!response.ok) {
        const message =
          (typeof payload?.error === "string" && payload.error.trim()) ||
          (typeof payload?.message === "string" && payload.message.trim()) ||
          `Fehler beim Absenden (HTTP ${response.status}).`
        setSubmitError(message)
        toast.error("Antrag wurde nicht übermittelt", { description: message })
        return
      }

      const instanceKey = Number(payload?.processInstanceKey)
      if (!Number.isFinite(instanceKey) || instanceKey <= 0) {
        setSubmitError("Die Antwort enthält keine gültige Vorgangsnummer.")
        return
      }

      saveActiveAntrag({
        processInstanceKey: instanceKey,
        tarifName: tarifDb.tarifName,
        tarifvariante: tarifDb.tarifvariante,
        zahlungsweise,
        grundpraemieMonatlich: preview.monatlich,
        deckungssumme: activeDeckungEur,
        vorname: vorname.trim(),
        nachname: nachname.trim(),
        email: email.trim() || undefined,
        createdAt: new Date().toISOString(),
      })

      if (schufaResult || schufaKorrekturHinweis.trim()) {
        saveSchufaForProcessInstance(instanceKey, {
          dokumentName:
            schufaResult?.dokumentName ?? "Manuelle Bonitäts-Anmerkung",
          vollstaendigerName: schufaResult?.vollstaendigerName,
          vorname: schufaResult?.vorname,
          nachname: schufaResult?.nachname,
          geburtsdatum: schufaResult?.geburtsdatum,
          bonitaetsScore: schufaResult?.bonitaetsScore ?? null,
          bonitaetsScoreBasis: schufaResult?.bonitaetsScoreBasis ?? null,
          ausstellungsdatum: schufaResult?.ausstellungsdatum ?? null,
          negativmerkmale: schufaResult?.negativmerkmale ?? "Keine Angabe",
          negativmerkmaleVorhanden:
            schufaResult?.negativmerkmaleVorhanden ?? false,
          hinweise: schufaResult?.hinweise ?? [],
          korrekturHinweis: schufaKorrekturHinweis.trim() || undefined,
          uploadedAt: new Date().toISOString(),
        })
      }

      toast.success("Antrag übermittelt", {
        description: `Vorgangsnummer #${instanceKey}`,
      })
      setSubmittedInstanceKey(instanceKey)
      setStep("bestaetigung")
      window.scrollTo({ top: 0, behavior: "smooth" })
    } catch {
      const message = "Der Antragsservice ist derzeit nicht erreichbar."
      setSubmitError(message)
      toast.error("Verbindung fehlgeschlagen", { description: message })
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleCopyReference(value: string) {
    try {
      await navigator.clipboard.writeText(value)
      setCopiedReference(true)
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current)
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedReference(false)
      }, 2000)
    } catch {
      toast.error("Kopieren fehlgeschlagen")
    }
  }

  const identityCheck = computeIdentityMismatch(
    schufaResult,
    vorname,
    nachname,
    geburtsdatum
  )

  const summaryErrors: ErrorSummaryItem[] = activeFieldOrder.flatMap((key) => {
    const message = fieldErrors[key]
    return message ? [{ id: key, message }] : []
  })

  const reviewErrors: ErrorSummaryItem[] = declarationError
    ? [{ id: "antrag-erklaerung", message: declarationError }]
    : []

  function renderFachdatenRows(): { label: string; value: string }[] {
    if (sparte === "zahnzusatz") {
      return [
        { label: "Körpergröße / Gewicht", value: `${koerpergroesseCm} cm / ${gewichtKg} kg` },
        { label: "Raucher", value: raucher ? "Ja" : "Nein" },
        { label: "Erstattungssatz", value: `${gewuenschterErstattungssatzProzent} %` },
        { label: "Fehlende Zähne", value: fehlendeZaehneAnzahl || "0" },
        { label: "Zahnersatz erneuerungsbedürftig", value: zahnersatzErneuerungsbeduerftig ? "Ja" : "Nein" },
        { label: "Laufende / Parodontose-Behandlung", value: laufendeBehandlung || parodontoseBehandlung ? "Ja" : "Nein" },
        { label: "Vorerkrankungen", value: vorerkrankungen.length > 0 ? vorerkrankungen.join(", ") : "Keine" },
      ]
    }
    if (sparte === "pflegezusatz") {
      return [
        { label: "Körpergröße / Gewicht", value: `${koerpergroesseCm} cm / ${gewichtKg} kg` },
        { label: "Pflegegrad-Status", value: pflegegradStatus },
        { label: "Versorgungsart", value: versorgungsart.replaceAll("_", " ") },
        { label: "Gewünschte Monatsrente", value: `${gewuenschteMonatsrente} €` },
        { label: "Dynamik (3 % p. a.)", value: dynamikAktiv ? "Ja" : "Nein" },
        { label: "Schwerbehindertenausweis", value: schwerbehindertenausweis ? "Ja" : "Nein" },
        { label: "Vorerkrankungen", value: vorerkrankungen.length > 0 ? vorerkrankungen.join(", ") : "Keine" },
      ]
    }
    if (sparte === "KFZ") {
      return [
        {
          label: "Fahrzeug",
          value: activeFahrzeug
            ? `${activeFahrzeug.marke ?? ""} ${activeFahrzeug.modell ?? ""} (${activeFahrzeug.fin})`.trim()
            : "Kein Datenbank-Fahrzeug ausgewählt",
        },
        { label: "Deckung", value: activeTarifLabel },
        { label: "Kennzeichen", value: kennzeichen || "Nicht angegeben" },
        { label: "Jahresfahrleistung", value: `${jahreskilometer} km` },
        { label: "Stellplatz", value: stellplatz.replaceAll("_", " ") },
        { label: "SF-Klasse Haftpflicht", value: sfKlasseHaftpflicht },
        { label: "Jüngster Fahrer", value: formatBirthDateDE(juengsterFahrerGeburtsdatum || geburtsdatum) },
      ]
    }
    if (sparte === "HAUSRAT") {
      return [
        { label: "Wohnfläche", value: `${wohnflaecheQm} m²` },
        { label: "Gebäudeart", value: gebaeudeart.replaceAll("_", " ") },
        { label: "Bauartklasse", value: bauartklasse.replaceAll("_", " ") },
        { label: "Wohnungslage", value: wohnungslage.replaceAll("_", " ") },
        { label: "Sicherheitsstandard", value: sicherheitsstandard.replaceAll("_", " ") },
        { label: "Vorschäden (5 Jahre)", value: vorschaedenAnzahl || "0" },
        { label: "Bausteine", value: [fahrraddiebstahlAktiv ? `Fahrrad (${fahrraddiebstahlSumme} €)` : null, elementarschaedenAktiv ? "Elementar" : null, glasbruchAktiv ? "Glasbruch" : null].filter(Boolean).join(", ") || "Keine" },
      ]
    }
    return [
      { label: "Tarifart", value: tarifart === "PAAR_FAMILIE" ? "Paar & Familie" : "Single" },
      { label: "3 Jahre schadenfrei", value: vorversichererSchadenfrei ? "Ja" : "Nein" },
      { label: "Vorversicherung gekündigt", value: vorversicherungGekuendigt ? "Ja" : "Nein" },
      { label: "Vorschäden / Schadenhöhe", value: `${vorschadenAnzahl || "0"} (${vorschaedenHoehe || "0"} €)` },
      { label: "Kleintiere / Ehrenamt / Immobilien", value: [kleintiereVorhanden ? "Kleintiere" : null, ehrenamtAktiv ? "Ehrenamt" : null, immobilienbesitz ? "Immobilien" : null].filter(Boolean).join(", ") || "Keine" },
    ]
  }

  function renderFachdatenFields() {
    if (sparte === "zahnzusatz" || sparte === "pflegezusatz") {
      return (
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="koerpergroesseCm"
              label="Körpergröße in cm"
              required
              hint="50 bis 250 cm"
              error={fieldErrors.koerpergroesseCm}
            >
              {({ id, describedBy, invalid, className }) => (
                <input
                  id={id}
                  type="number"
                  min={50}
                  max={250}
                  required
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                  value={koerpergroesseCm}
                  onChange={(e) =>
                    handleFieldChange(
                      "koerpergroesseCm",
                      e.target.value,
                      setKoerpergroesseCm
                    )
                  }
                  className={cn(className, "font-mono tabular")}
                />
              )}
            </FormField>

            <FormField
              id="gewichtKg"
              label="Körpergewicht in kg"
              required
              hint={
                bmi != null
                  ? `Aktueller BMI: ${bmi.toFixed(1).replace(".", ",")}`
                  : "20 bis 300 kg"
              }
              error={fieldErrors.gewichtKg}
            >
              {({ id, describedBy, invalid, className }) => (
                <input
                  id={id}
                  type="number"
                  min={20}
                  max={300}
                  step="0.5"
                  required
                  aria-invalid={invalid || undefined}
                  aria-describedby={describedBy}
                  value={gewichtKg}
                  onChange={(e) =>
                    handleFieldChange("gewichtKg", e.target.value, setGewichtKg)
                  }
                  className={cn(className, "font-mono tabular")}
                />
              )}
            </FormField>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex min-h-11 cursor-pointer items-center justify-between rounded-md border border-[var(--border-control)] bg-paper px-4 py-2.5 text-sm text-ink">
              <span>Raucher</span>
              <input
                type="checkbox"
                checked={raucher}
                onChange={(e) => setRaucher(e.target.checked)}
                className="size-4 accent-[var(--accent-primary)]"
              />
            </label>
            <label className="flex min-h-11 cursor-pointer items-center justify-between rounded-md border border-[var(--border-control)] bg-paper px-4 py-2.5 text-sm text-ink">
              <span>Operationen / Eingriffe geplant</span>
              <input
                type="checkbox"
                checked={geplanteEingriffe}
                onChange={(e) => setGeplanteEingriffe(e.target.checked)}
                className="size-4 accent-[var(--accent-primary)]"
              />
            </label>
          </div>

          <div>
            <p className="text-sm font-medium text-ink">
              Vorerkrankungen (Mehrfachauswahl möglich)
            </p>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {VORERKRANKUNGEN_OPTIONS.map((opt) => (
                <label
                  key={opt.value}
                  className="flex cursor-pointer items-center gap-2.5 rounded-md border border-line bg-paper px-3 py-2 text-xs text-ink"
                >
                  <input
                    type="checkbox"
                    checked={vorerkrankungen.includes(opt.value)}
                    onChange={() => toggleVorerkrankung(opt.value)}
                    className="size-4 accent-[var(--accent-primary)]"
                  />
                  <span>{opt.label}</span>
                </label>
              ))}
            </div>
            {vorerkrankungen.length > 0 && (
              <div className="mt-3">
                <FormField
                  id="vorerkrankungenDetails"
                  label="Kurze Details zu Vorerkrankungen"
                >
                  {({ id, describedBy, className }) => (
                    <textarea
                      id={id}
                      rows={2}
                      aria-describedby={describedBy}
                      value={vorerkrankungenDetails}
                      onChange={(e) =>
                        setVorerkrankungenDetails(e.target.value)
                      }
                      className={cn(className, "min-h-16")}
                    />
                  )}
                </FormField>
              </div>
            )}
          </div>

          {sparte === "zahnzusatz" ? (
            <div className="space-y-4 border-t border-line pt-5">
              <h3 className="text-sm font-semibold text-ink">
                Zahnzusatz-Spezifika
              </h3>
              <div className="grid gap-4 sm:grid-cols-3">
                <FormField id="erstattung" label="Erstattungssatz">
                  {({ id, className }) => (
                    <select
                      id={id}
                      value={gewuenschterErstattungssatzProzent}
                      onChange={(e) =>
                        setGewuenschterErstattungssatzProzent(e.target.value)
                      }
                      className={className}
                    >
                      <option value="70">70 %</option>
                      <option value="80">80 % (+40 €/Jahr)</option>
                      <option value="90">90 % (+85 €/Jahr)</option>
                      <option value="100">100 % (+140 €/Jahr)</option>
                    </select>
                  )}
                </FormField>
                <FormField id="fehlendeZaehne" label="Fehlende Zähne">
                  {({ id, className }) => (
                    <input
                      id={id}
                      type="number"
                      min={0}
                      max={32}
                      value={fehlendeZaehneAnzahl}
                      onChange={(e) => setFehlendeZaehneAnzahl(e.target.value)}
                      className={cn(className, "font-mono tabular")}
                    />
                  )}
                </FormField>
                <FormField id="zahnersatzAnz" label="Vorhandener Zahnersatz">
                  {({ id, className }) => (
                    <input
                      id={id}
                      type="number"
                      min={0}
                      max={32}
                      value={vorhandenerZahnersatzAnzahl}
                      onChange={(e) =>
                        setVorhandenerZahnersatzAnzahl(e.target.value)
                      }
                      className={cn(className, "font-mono tabular")}
                    />
                  )}
                </FormField>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {[
                  {
                    label: "Zahnersatz erneuerungsbedürftig",
                    checked: zahnersatzErneuerungsbeduerftig,
                    set: setZahnersatzErneuerungsbeduerftig,
                  },
                  {
                    label: "Laufende Zahnbehandlung",
                    checked: laufendeBehandlung,
                    set: setLaufendeBehandlung,
                  },
                  {
                    label: "Parodontose-Behandlung angeraten/laufend",
                    checked: parodontoseBehandlung,
                    set: setParodontoseBehandlung,
                  },
                  {
                    label: "Angeratene Zahnbehandlungen",
                    checked: angerateneBehandlungen,
                    set: setAngerateneBehandlungen,
                  },
                  {
                    label: "Knirscherschiene verordnet",
                    checked: knirscherschieneVerordnet,
                    set: setKnirscherschieneVerordnet,
                  },
                ].map((item) => (
                  <label
                    key={item.label}
                    className="flex min-h-11 cursor-pointer items-center justify-between gap-2 rounded-md border border-[var(--border-control)] bg-paper px-4 py-2 text-xs text-ink"
                  >
                    <span>{item.label}</span>
                    <input
                      type="checkbox"
                      checked={item.checked}
                      onChange={(e) => item.set(e.target.checked)}
                      className="size-4 accent-[var(--accent-primary)]"
                    />
                  </label>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-4 border-t border-line pt-5">
              <h3 className="text-sm font-semibold text-ink">
                Pflegezusatz-Spezifika
              </h3>
              <div className="grid gap-4 sm:grid-cols-3">
                <FormField id="pflegegrad" label="Pflegegrad-Status">
                  {({ id, className }) => (
                    <select
                      id={id}
                      value={pflegegradStatus}
                      onChange={(e) => setPflegegradStatus(e.target.value)}
                      className={className}
                    >
                      <option value="KEINER">Keiner</option>
                      <option value="BEANTRAGT">Beantragt</option>
                      <option value="PFLEGEGRAD_1">Pflegegrad 1</option>
                      <option value="PFLEGEGRAD_2">Pflegegrad 2</option>
                      <option value="PFLEGEGRAD_3">Pflegegrad 3</option>
                      <option value="PFLEGEGRAD_4">Pflegegrad 4</option>
                      <option value="PFLEGEGRAD_5">Pflegegrad 5</option>
                    </select>
                  )}
                </FormField>
                <FormField id="versorgungsart" label="Versorgungsart">
                  {({ id, className }) => (
                    <select
                      id={id}
                      value={versorgungsart}
                      onChange={(e) => setVersorgungsart(e.target.value)}
                      className={className}
                    >
                      <option value="AMBULANT_UND_STATIONAER">
                        Ambulant & stationär (+60 €/Jahr)
                      </option>
                      <option value="AMBULANT_ZU_HAUSE">
                        Ambulant zu Hause (+25 €/Jahr)
                      </option>
                      <option value="NUR_VOLLSTATIONAER">
                        Nur vollstationär
                      </option>
                    </select>
                  )}
                </FormField>
                <FormField id="monatsrente" label="Wunsch-Monatsrente (€)">
                  {({ id, className }) => (
                    <input
                      id={id}
                      type="number"
                      min={200}
                      max={4000}
                      step={50}
                      value={gewuenschteMonatsrente}
                      onChange={(e) =>
                        setGewuenschteMonatsrente(e.target.value)
                      }
                      className={cn(className, "font-mono tabular")}
                    />
                  )}
                </FormField>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {[
                  {
                    label: "Dynamik aktiv (+30 €/Jahr)",
                    checked: dynamikAktiv,
                    set: setDynamikAktiv,
                  },
                  {
                    label: "Schwerbehindertenausweis vorhanden",
                    checked: schwerbehindertenausweis,
                    set: setSchwerbehindertenausweis,
                  },
                  {
                    label: "Einschränkungen im Alltag",
                    checked: einschraenkungenAlltag,
                    set: setEinschraenkungenAlltag,
                  },
                  {
                    label: "Früherer Pflegeantrag abgelehnt",
                    checked: fruehererAntragAbgelehnt,
                    set: setFruehererAntragAbgelehnt,
                  },
                ].map((item) => (
                  <label
                    key={item.label}
                    className="flex min-h-11 cursor-pointer items-center justify-between gap-2 rounded-md border border-[var(--border-control)] bg-paper px-4 py-2 text-xs text-ink"
                  >
                    <span>{item.label}</span>
                    <input
                      type="checkbox"
                      checked={item.checked}
                      onChange={(e) => item.set(e.target.checked)}
                      className="size-4 accent-[var(--accent-primary)]"
                    />
                  </label>
                ))}
              </div>
              {einschraenkungenAlltag && (
                <FormField
                  id="einschraenkungenDetails"
                  label="Details zu Einschränkungen"
                >
                  {({ id, className }) => (
                    <input
                      id={id}
                      type="text"
                      value={einschraenkungenDetails}
                      onChange={(e) =>
                        setEinschraenkungenDetails(e.target.value)
                      }
                      className={className}
                    />
                  )}
                </FormField>
              )}
            </div>
          )}
        </div>
      )
    }

    if (sparte === "KFZ") {
      return (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="kfz-fin" label="Fahrzeug (Katalog)">
              {({ id, className }) => (
                <select
                  id={id}
                  value={activeFahrzeug?.fin ?? ""}
                  onChange={(e) => setSelectedFin(e.target.value)}
                  disabled={fahrzeuge.length === 0}
                  className={className}
                >
                  {fahrzeuge.length === 0 && (
                    <option value="">Keine Datenbank-Fahrzeuge verfügbar</option>
                  )}
                  {fahrzeuge.map((car) => (
                    <option key={car.fin} value={car.fin}>
                      {car.marke} {car.modell} ({car.antriebsart} ·{" "}
                      {car.leistungKw} kW) –{" "}
                      {car.basisJahrespreis == null
                        ? "Grundpreis nicht gepflegt"
                        : `${EUR_FORMATTER.format(car.basisJahrespreis)} / Jahr`}
                    </option>
                  ))}
                </select>
              )}
            </FormField>
            <FormField id="kfz-kennzeichen" label="Amtliches Kennzeichen">
              {({ id, className }) => (
                <input
                  id={id}
                  type="text"
                  value={kennzeichen}
                  onChange={(e) => setKennzeichen(e.target.value)}
                  className={cn(className, "font-mono")}
                />
              )}
            </FormField>
            <FormField id="kfz-km" label="Jahresfahrleistung (km)">
              {({ id, className }) => (
                <input
                  id={id}
                  type="number"
                  min={1000}
                  max={100000}
                  step={1000}
                  value={jahreskilometer}
                  onChange={(e) => setJahreskilometer(e.target.value)}
                  className={cn(className, "font-mono tabular")}
                />
              )}
            </FormField>
            <FormField id="kfz-stellplatz" label="Nächtlicher Stellplatz">
              {({ id, className }) => (
                <select
                  id={id}
                  value={stellplatz}
                  onChange={(e) => setStellplatz(e.target.value)}
                  className={className}
                >
                  <option value="EINZELGARAGE">Einzelgarage (±0 €)</option>
                  <option value="TIEFGARAGE_SAMMELGARAGE">
                    Tief- / Sammelgarage (±0 €)
                  </option>
                  <option value="CARPORT_STELLPLATZ">
                    Carport / Stellplatz (+30 €/Jahr)
                  </option>
                  <option value="OEFFENTLICHE_STRASSE">
                    Öffentliche Straße (+55 €/Jahr)
                  </option>
                </select>
              )}
            </FormField>
            <FormField
              id="kfz-fahrer"
              label="Geburtsdatum jüngster Fahrer"
              hint="Fahrer unter 23 Jahren lösen einen Zuschlag aus."
            >
              {({ id, className }) => (
                <input
                  id={id}
                  type="date"
                  value={juengsterFahrerGeburtsdatum}
                  onChange={(e) =>
                    setJuengsterFahrerGeburtsdatum(e.target.value)
                  }
                  className={cn(className, "font-mono tabular")}
                />
              )}
            </FormField>
            <FormField id="kfz-sfhp" label="SF-Klasse Haftpflicht">
              {({ id, className }) => (
                <select
                  id={id}
                  value={sfKlasseHaftpflicht}
                  onChange={(e) => setSfKlasseHaftpflicht(e.target.value)}
                  className={className}
                >
                  {SF_KLASSEN.map((sf) => (
                    <option key={sf} value={sf}>
                      {sf}
                    </option>
                  ))}
                </select>
              )}
            </FormField>
            {selectedKfzDeckung === "KFZ_VOLLKASKO" && (
              <FormField id="kfz-sfvk" label="SF-Klasse Vollkasko">
                {({ id, className }) => (
                  <select
                    id={id}
                    value={sfKlasseVollkasko}
                    onChange={(e) => setSfKlasseVollkasko(e.target.value)}
                    className={className}
                  >
                    {SF_KLASSEN.map((sf) => (
                      <option key={sf} value={sf}>
                        {sf}
                      </option>
                    ))}
                  </select>
                )}
              </FormField>
            )}
          </div>
          {activeFahrzeug ? (
            <p className="rounded-md border border-line bg-paper px-3.5 py-2.5 font-mono text-xs text-slate">
              Gewähltes Fahrzeug: HSN {activeFahrzeug.hsn || "—"} / TSN{" "}
              {activeFahrzeug.tsn || "—"} · Fahrzeugwert{" "}
              {activeFahrzeug.fahrzeugwert != null
                ? EUR_INTEGER_FORMATTER.format(activeFahrzeug.fahrzeugwert)
                : "—"}{" "}
              · EZ {activeFahrzeug.erstzulassung || "—"}
            </p>
          ) : (
            <p
              className="rounded-md border border-risk-amber/40 bg-risk-amber/10 px-3.5 py-2.5 text-xs text-ink"
              role="alert"
            >
              Es sind keine Fahrzeuge aus der Datenbank verfügbar.
            </p>
          )}
        </div>
      )
    }

    if (sparte === "HAUSRAT") {
      return (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="hr-qm"
              label="Wohnfläche in m²"
              hint="Über 250 m² führt zur manuellen Prüfung."
            >
              {({ id, className }) => (
                <input
                  id={id}
                  type="number"
                  min={15}
                  max={1000}
                  value={wohnflaecheQm}
                  onChange={(e) => setWohnflaecheQm(e.target.value)}
                  className={cn(className, "font-mono tabular")}
                />
              )}
            </FormField>
            <FormField id="hr-gebaeude" label="Gebäudeart">
              {({ id, className }) => (
                <select
                  id={id}
                  value={gebaeudeart}
                  onChange={(e) => setGebaeudeart(e.target.value)}
                  className={className}
                >
                  <option value="MEHRFAMILIENHAUS">
                    Mehrfamilienhaus (±0 €)
                  </option>
                  <option value="REIHENHAUS">Reihenhaus (+10 €/Jahr)</option>
                  <option value="EINFAMILIENHAUS">
                    Einfamilienhaus (+20 €/Jahr)
                  </option>
                </select>
              )}
            </FormField>
            <FormField id="hr-bauart" label="Bauartklasse">
              {({ id, className }) => (
                <select
                  id={id}
                  value={bauartklasse}
                  onChange={(e) => setBauartklasse(e.target.value)}
                  className={className}
                >
                  <option value="MASSIVBAUWEISE">
                    Massivbauweise (±0 €)
                  </option>
                  <option value="FERTIGHAUS_HOLZ">
                    Fertighaus / Holz (+30 €/Jahr)
                  </option>
                  <option value="WEICHE_BEDACHUNG">
                    Weiche Bedachung (+75 €/Jahr · Prüfung)
                  </option>
                </select>
              )}
            </FormField>
            <FormField id="hr-lage" label="Wohnungslage">
              {({ id, className }) => (
                <select
                  id={id}
                  value={wohnungslage}
                  onChange={(e) => setWohnungslage(e.target.value)}
                  className={className}
                >
                  <option value="OBERE_ETAGEN">Obere Etagen (±0 €)</option>
                  <option value="ERDGESCHOSS_SOUTERRAIN">
                    Erdgeschoss / Souterrain (+25 €/Jahr)
                  </option>
                </select>
              )}
            </FormField>
            <FormField id="hr-sicherheit" label="Sicherheitsstandard">
              {({ id, className }) => (
                <select
                  id={id}
                  value={sicherheitsstandard}
                  onChange={(e) => setSicherheitsstandard(e.target.value)}
                  className={className}
                >
                  <option value="KEINER">Standard (±0 €)</option>
                  <option value="EINBRUCHHEMMENDE_TUEREN_FENSTER">
                    Einbruchhemmende Türen/Fenster (−10 €/Jahr)
                  </option>
                  <option value="VDS_ALARMANLAGE">
                    VdS-Alarmanlage (−20 €/Jahr)
                  </option>
                </select>
              )}
            </FormField>
            <FormField id="hr-vs" label="Vorschäden (letzte 5 Jahre)">
              {({ id, className }) => (
                <input
                  id={id}
                  type="number"
                  min={0}
                  max={20}
                  value={vorschaedenAnzahl}
                  onChange={(e) => setVorschaedenAnzahl(e.target.value)}
                  className={cn(className, "font-mono tabular")}
                />
              )}
            </FormField>
          </div>
          {Number.parseInt(vorschaedenAnzahl || "0", 10) > 0 && (
            <FormField id="hr-vs-art" label="Art der Vorschäden">
              {({ id, className }) => (
                <input
                  id={id}
                  type="text"
                  placeholder="z. B. Leitungswasser"
                  value={vorschaedenArt}
                  onChange={(e) => setVorschaedenArt(e.target.value)}
                  className={className}
                />
              )}
            </FormField>
          )}
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              {
                label: "Fahrraddiebstahl (+25 / +50 €)",
                checked: fahrraddiebstahlAktiv,
                set: setFahrraddiebstahlAktiv,
              },
              {
                label: "Elementarschäden (+45 €/Jahr)",
                checked: elementarschaedenAktiv,
                set: setElementarschaedenAktiv,
              },
              {
                label: "Glasbruch (+20 €/Jahr)",
                checked: glasbruchAktiv,
                set: setGlasbruchAktiv,
              },
            ].map((item) => (
              <label
                key={item.label}
                className="flex min-h-11 cursor-pointer items-center justify-between gap-2 rounded-md border border-[var(--border-control)] bg-paper px-3 py-2 text-xs text-ink"
              >
                <span>{item.label}</span>
                <input
                  type="checkbox"
                  checked={item.checked}
                  onChange={(e) => item.set(e.target.checked)}
                  className="size-4 accent-[var(--accent-primary)]"
                />
              </label>
            ))}
          </div>
          {fahrraddiebstahlAktiv && (
            <FormField
              id="hr-fahrrad-summe"
              label="Fahrraddiebstahl-Summe (€)"
              hint="Über 5.000 € führt zur manuellen Prüfung."
            >
              {({ id, className }) => (
                <input
                  id={id}
                  type="number"
                  min={250}
                  max={25000}
                  step={250}
                  value={fahrraddiebstahlSumme}
                  onChange={(e) => setFahrraddiebstahlSumme(e.target.value)}
                  className={cn(className, "font-mono tabular")}
                />
              )}
            </FormField>
          )}
        </div>
      )
    }

    return (
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField id="phv-tarifart" label="Tarifart">
            {({ id, className }) => (
              <select
                id={id}
                value={tarifart}
                onChange={(e) => setTarifart(e.target.value)}
                className={className}
              >
                <option value="SINGLE">Single-Tarif (55 €/Jahr Basis)</option>
                <option value="PAAR_FAMILIE">
                  Paar & Familie (80 €/Jahr Basis)
                </option>
              </select>
            )}
          </FormField>
          <FormField id="phv-vs" label="Vorschäden (letzte 5 Jahre)">
            {({ id, className }) => (
              <input
                id={id}
                type="number"
                min={0}
                max={20}
                value={vorschadenAnzahl}
                onChange={(e) => setVorschadenAnzahl(e.target.value)}
                className={cn(className, "font-mono tabular")}
              />
            )}
          </FormField>
          {Number.parseInt(vorschadenAnzahl || "0", 10) > 0 && (
            <FormField id="phv-hoehe" label="Gesamtschadenhöhe (€)">
              {({ id, className }) => (
                <input
                  id={id}
                  type="number"
                  min={0}
                  max={500000}
                  step={100}
                  value={vorschaedenHoehe}
                  onChange={(e) => setVorschaedenHoehe(e.target.value)}
                  className={cn(className, "font-mono tabular")}
                />
              )}
            </FormField>
          )}
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {[
            {
              label: "Vorversicherung 3 Jahre schadenfrei (−5 €/Jahr)",
              checked: vorversichererSchadenfrei,
              set: setVorversichererSchadenfrei,
            },
            {
              label: "Vorversicherung gekündigt (+35 €/Jahr · Prüfung)",
              checked: vorversicherungGekuendigt,
              set: setVorversicherungGekuendigt,
            },
            {
              label: "Kleintiere vorhanden (+5 €/Jahr)",
              checked: kleintiereVorhanden,
              set: setKleintiereVorhanden,
            },
            {
              label: "Ehrenamtliche Tätigkeit (±0 €)",
              checked: ehrenamtAktiv,
              set: setEhrenamtAktiv,
            },
            {
              label: "Immobilienbesitz (+15 €/Jahr)",
              checked: immobilienbesitz,
              set: setImmobilienbesitz,
            },
          ].map((item) => (
            <label
              key={item.label}
              className="flex min-h-11 cursor-pointer items-center justify-between gap-2 rounded-md border border-[var(--border-control)] bg-paper px-3 py-2 text-xs text-ink"
            >
              <span>{item.label}</span>
              <input
                type="checkbox"
                checked={item.checked}
                onChange={(e) => item.set(e.target.checked)}
                className="size-4 accent-[var(--accent-primary)]"
              />
            </label>
          ))}
        </div>
      </div>
    )
  }

  // SCHRITT 3: BESTÄTIGUNG
  if (step === "bestaetigung" && submittedInstanceKey !== null) {
    const fullName = [vorname.trim(), nachname.trim()].filter(Boolean).join(" ")
    return (
      <div className="wrap py-10 md:py-14">
        <div className="mx-auto max-w-3xl">
          <AntragStepper currentStep="bestaetigung" />

          <section
            aria-labelledby="bestaetigung-titel"
            className="mt-8 rounded-lg border border-[var(--status-success)] bg-risk-green-tint/55 p-6 md:p-8"
          >
            <div className="flex items-start gap-4">
              <CheckCircle2Icon
                className="mt-0.5 size-8 shrink-0 text-risk-green"
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1">
                <h1
                  id="bestaetigung-titel"
                  ref={confirmationHeadingRef}
                  tabIndex={-1}
                  className="font-display text-[length:var(--fs-fluid-h1)] leading-[var(--lh-heading)] text-ink outline-none"
                >
                  Ihr Antrag ist eingegangen
                </h1>
                <p className="mt-2 text-sm leading-relaxed text-ink">
                  Vielen Dank für Ihren Antrag auf{" "}
                  <strong>{activeTarifLabel}</strong> ({sparteMeta.label}) bei
                  der Secure4You AG. Ihr Vorgang läuft nun live durch die
                  Tarif- und Risikoprüfung.
                </p>

                <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-md border border-line bg-surface p-4">
                  <div>
                    <p className="text-xs font-medium text-slate">
                      Vorgangsnummer
                    </p>
                    <p className="mt-1 font-mono text-xl font-bold tabular text-ink">
                      #{submittedInstanceKey}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      void handleCopyReference(String(submittedInstanceKey))
                    }
                  >
                    {copiedReference ? (
                      <>
                        <CheckIcon className="size-3.5" aria-hidden="true" />
                        Kopiert
                      </>
                    ) : (
                      <>
                        <CopyIcon className="size-3.5" aria-hidden="true" />
                        Vorgangsnummer kopieren
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </div>
          </section>

          <section className="mt-6 overflow-hidden rounded-lg border border-line bg-surface shadow-rest">
            <div className="border-b border-line px-6 py-4">
              <h2 className="text-base font-semibold text-ink">
                Zusammenfassung
              </h2>
            </div>
            <dl className="divide-y divide-line px-6 text-sm">
              <div className="flex flex-wrap justify-between gap-2 py-3.5">
                <dt className="text-xs text-slate">Sparte & Tarif</dt>
                <dd className="font-semibold text-ink">
                  {sparteMeta.label} · {activeTarifLabel}
                </dd>
              </div>
              <div className="flex flex-wrap justify-between gap-2 py-3.5">
                <dt className="text-xs text-slate">
                  Unverbindliche Intervall-Vorschau
                </dt>
                <dd className="font-mono text-xs font-semibold tabular text-ink">
                  {EUR_FORMATTER.format(intervalEur)} /{" "}
                  {selectedZahlung.unitLabel} ({selectedZahlung.label})
                </dd>
              </div>
              <div className="flex flex-wrap justify-between gap-2 py-3.5">
                <dt className="text-xs text-slate">Versicherte Person</dt>
                <dd className="text-ink">{fullName}</dd>
              </div>
              <div className="flex flex-wrap justify-between gap-2 py-3.5">
                <dt className="text-xs text-slate">E-Mail</dt>
                <dd className="text-ink">{email.trim()}</dd>
              </div>
            </dl>
          </section>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button
              variant="spot"
              size="lg"
              nativeButton={false}
              render={
                <Link href={`/status?instanceKey=${submittedInstanceKey}`} />
              }
            >
              Zum Live-Status
              <ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="lg"
              onClick={startNewApplication}
            >
              Weiteren Antrag stellen
            </Button>
          </div>
        </div>
      </div>
    )
  }

  // SCHRITT 2: ANGABEN PRÜFEN (MIT INLINE-BEARBEITUNG)
  if (step === "pruefen") {
    return (
      <div className="wrap py-10 md:py-14">
        <div className="mx-auto max-w-4xl">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="font-display text-[length:var(--fs-fluid-h1)] leading-[var(--lh-heading)] text-ink">
                Angaben prüfen
              </h1>
              <p className="mt-1.5 text-sm text-slate">
                Prüfen Sie Ihre Eingaben vor dem verbindlichen Absenden. Jeder
                Abschnitt lässt sich direkt hier anpassen.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setEditingSection(null)
                setStep("eingaben")
              }}
            >
              <ArrowLeftIcon data-icon="inline-start" aria-hidden="true" />
              Zurück zum Formular
            </Button>
          </div>

          <AntragStepper currentStep="pruefen" />

          <form
            onSubmit={handleFinalSubmit}
            noValidate
            className="mt-8 space-y-6"
          >
            <ErrorSummary
              errors={reviewErrors}
              focusSignal={reviewFocusSignal}
            />

            {submitError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-lg border border-[var(--status-danger)] bg-risk-red-tint/60 p-4 text-sm text-ink"
              >
                <AlertCircleIcon
                  className="mt-0.5 size-4 shrink-0 text-[var(--status-danger)]"
                  aria-hidden="true"
                />
                <span>{submitError}</span>
              </div>
            )}

            {/* Sektion 1: Tarif */}
            <section className="overflow-hidden rounded-lg border border-line bg-surface shadow-rest">
              <div className="flex items-center justify-between border-b border-line px-6 py-4">
                <h2 className="text-base font-semibold text-ink">
                  Sparte, Tarif und Zahlungsweise
                </h2>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    setEditingSection(
                      editingSection === "tarif" ? null : "tarif"
                    )
                  }
                >
                  {editingSection === "tarif" ? "Fertig" : "Bearbeiten"}
                </Button>
              </div>
              {editingSection === "tarif" ? (
                <div className="space-y-4 p-6">
                  <div className="flex flex-wrap gap-2">
                    {ZAHLUNGSWEISEN.map((zw) => (
                      <Button
                        key={zw.value}
                        type="button"
                        size="sm"
                        variant={
                          zahlungsweise === zw.value ? "spot" : "outline"
                        }
                        onClick={() => setZahlungsweise(zw.value)}
                      >
                        {zw.label}
                      </Button>
                    ))}
                  </div>
                  {sparte === "KFZ" && (
                    <div className="flex flex-wrap gap-2">
                      {availableKfzDeckungen.map((k) => (
                        <Button
                          key={k.value}
                          type="button"
                          size="sm"
                          variant={selectedKfzDeckung === k.value ? "spot" : "outline"}
                          onClick={() => setKfzDeckung(k.value)}
                        >
                          {k.label}
                        </Button>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <dl className="divide-y divide-line px-6 text-sm">
                  <div className="flex flex-wrap justify-between gap-2 py-3">
                    <dt className="text-xs text-slate">Sparte & Tarif</dt>
                    <dd className="font-semibold text-ink">
                      {sparteMeta.label} · {activeTarifLabel}
                    </dd>
                  </div>
                  <div className="flex flex-wrap justify-between gap-2 py-3">
                    <dt className="text-xs text-slate">
                      Unverbindliche Intervall-Vorschau
                    </dt>
                    <dd className="font-mono text-xs font-semibold tabular text-emerald">
                      {EUR_FORMATTER.format(intervalEur)} /{" "}
                      {selectedZahlung.unitLabel} (
                      {EUR_FORMATTER.format(preview.gesamtJahr)} / Jahr)
                    </dd>
                  </div>
                  <div className="flex flex-wrap justify-between gap-2 py-3">
                    <dt className="text-xs text-slate">Vertragslaufzeit</dt>
                    <dd className="text-xs text-slate">
                      Unbefristet · 12 Monate Mindestlaufzeit
                    </dd>
                  </div>
                </dl>
              )}
            </section>

            {/* Sektion 2: Person */}
            <section className="overflow-hidden rounded-lg border border-line bg-surface shadow-rest">
              <div className="flex items-center justify-between border-b border-line px-6 py-4">
                <h2 className="text-base font-semibold text-ink">
                  Angaben zur versicherten Person
                </h2>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    if (editingSection === "person") {
                      if (validateInlinePerson()) setEditingSection(null)
                    } else {
                      setEditingSection("person")
                    }
                  }}
                >
                  {editingSection === "person" ? "Übernehmen" : "Bearbeiten"}
                </Button>
              </div>
              {editingSection === "person" ? (
                <div className="grid gap-4 p-6 sm:grid-cols-2">
                  <FormField
                    id="inline-vorname"
                    label="Vorname"
                    required
                    error={fieldErrors.vorname}
                  >
                    {({ id, className }) => (
                      <input
                        id={id}
                        value={vorname}
                        onChange={(e) =>
                          handleFieldChange("vorname", e.target.value, setVorname)
                        }
                        className={className}
                      />
                    )}
                  </FormField>
                  <FormField
                    id="inline-nachname"
                    label="Nachname"
                    required
                    error={fieldErrors.nachname}
                  >
                    {({ id, className }) => (
                      <input
                        id={id}
                        value={nachname}
                        onChange={(e) =>
                          handleFieldChange(
                            "nachname",
                            e.target.value,
                            setNachname
                          )
                        }
                        className={className}
                      />
                    )}
                  </FormField>
                  <FormField
                    id="inline-geburtsdatum"
                    label="Geburtsdatum"
                    required
                    error={fieldErrors.geburtsdatum}
                  >
                    {({ id, className }) => (
                      <input
                        id={id}
                        type="date"
                        value={geburtsdatum}
                        onChange={(e) =>
                          handleFieldChange(
                            "geburtsdatum",
                            e.target.value,
                            setGeburtsdatum
                          )
                        }
                        className={cn(className, "font-mono tabular")}
                      />
                    )}
                  </FormField>
                  <FormField
                    id="inline-email"
                    label="E-Mail"
                    required
                    error={fieldErrors.email}
                  >
                    {({ id, className }) => (
                      <input
                        id={id}
                        type="email"
                        value={email}
                        onChange={(e) =>
                          handleFieldChange("email", e.target.value, setEmail)
                        }
                        className={className}
                      />
                    )}
                  </FormField>
                </div>
              ) : (
                <dl className="divide-y divide-line px-6 text-sm">
                  <div className="flex flex-wrap justify-between gap-2 py-3">
                    <dt className="text-xs text-slate">Name</dt>
                    <dd className="font-medium text-ink">
                      {vorname} {nachname}
                    </dd>
                  </div>
                  <div className="flex flex-wrap justify-between gap-2 py-3">
                    <dt className="text-xs text-slate">Geburtsdatum</dt>
                    <dd className="font-mono text-xs tabular text-ink">
                      {formatBirthDateDE(geburtsdatum)}
                    </dd>
                  </div>
                  <div className="flex flex-wrap justify-between gap-2 py-3">
                    <dt className="text-xs text-slate">E-Mail & Anschrift</dt>
                    <dd className="text-xs text-ink">
                      {email} · {formatAddress(strasse, hausnummer, plz, ort)}
                    </dd>
                  </div>
                  {schufaResult && (
                    <div className="flex flex-wrap justify-between gap-2 py-3">
                      <dt className="text-xs text-slate">Bonitätsnachweis</dt>
                      <dd className="text-xs text-ink">
                        {schufaResult.dokumentName} · Basisscore{" "}
                        {schufaResult.bonitaetsScore ?? "—"} %
                        {identityCheck.hasMismatch && (
                          <span className="ml-2 font-semibold text-ink">
                            (Manuelle Prüfung wegen Abweichung)
                          </span>
                        )}
                      </dd>
                    </div>
                  )}
                </dl>
              )}
            </section>

            {/* Sektion 3: Fachdaten */}
            <section className="overflow-hidden rounded-lg border border-line bg-surface shadow-rest">
              <div className="flex items-center justify-between border-b border-line px-6 py-4">
                <h2 className="text-base font-semibold text-ink">
                  Fach- und Risikoangaben ({sparteMeta.label})
                </h2>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    setEditingSection(
                      editingSection === "fachdaten" ? null : "fachdaten"
                    )
                  }
                >
                  {editingSection === "fachdaten" ? "Fertig" : "Bearbeiten"}
                </Button>
              </div>
              {editingSection === "fachdaten" ? (
                <div className="p-6">{renderFachdatenFields()}</div>
              ) : (
                <dl className="divide-y divide-line px-6 text-sm">
                  {renderFachdatenRows().map((row) => (
                    <div
                      key={row.label}
                      className="flex flex-wrap justify-between gap-2 py-3"
                    >
                      <dt className="text-xs text-slate">{row.label}</dt>
                      <dd className="text-xs font-medium text-ink">
                        {row.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
            </section>

            {/* Erklärung & Absenden */}
            <div className="rounded-lg border border-line bg-surface p-6 shadow-rest">
              <label
                htmlFor="antrag-erklaerung"
                className="flex cursor-pointer items-start gap-3 text-sm text-ink"
              >
                <input
                  id="antrag-erklaerung"
                  type="checkbox"
                  checked={declarationAccepted}
                  onChange={(e) => {
                    setDeclarationAccepted(e.target.checked)
                    if (e.target.checked) setDeclarationError(null)
                  }}
                  className="mt-1 size-4 shrink-0 accent-[var(--accent-primary)]"
                />
                <span className="leading-relaxed">
                  Ich bestätige, dass meine Angaben vollständig und
                  wahrheitsgemäß sind, und habe den Hinweis zur Mindestlaufzeit
                  (12 Monate) sowie zum 14-tägigen Widerrufsrecht zur Kenntnis
                  genommen.
                </span>
              </label>

              <div className="mt-5 flex flex-wrap items-center justify-end gap-3">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setEditingSection(null)
                    setStep("eingaben")
                  }}
                >
                  Zurück
                </Button>
                <Button
                  type="submit"
                  variant="spot"
                  size="lg"
                  disabled={isSubmitting}
                >
                  {isSubmitting
                    ? "Antrag wird übermittelt…"
                    : "Antrag verbindlich absenden"}
                  <ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
                </Button>
              </div>
            </div>
          </form>
        </div>
      </div>
    )
  }

  // SCHRITT 1: EINGABEN ERFASSEN (8/4-LAYOUT)
  return (
    <div className="wrap py-10 md:py-14">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-[length:var(--fs-fluid-h1)] leading-[var(--lh-heading)] text-ink">
            Online-Antrag
          </h1>
          <p className="mt-1.5 text-sm text-slate">
            Wählen Sie eine unserer fünf Versicherungssparten und ergänzen Sie
            Ihre Angaben in wenigen Minuten.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {stammdaten && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1 text-xs text-slate">
              <span
                className={cn(
                  "size-2 rounded-full",
                  stammdaten.camundaConnected
                    ? "bg-risk-green"
                    : "bg-risk-amber-dot"
                )}
                aria-hidden="true"
              />
              {stammdaten.camundaConnected
                ? "Camunda 8 bereit"
                : "Camunda 8 offline"}
            </span>
          )}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={deployingModels}
            onClick={() => void handleDeployModels()}
          >
            <RefreshCwIcon
              className={cn("size-3.5", deployingModels && "animate-spin")}
              aria-hidden="true"
            />
            Modelle synchronisieren
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={fillDemoData}
          >
            Demo-Daten füllen
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={clearForm}>
            Leeren
          </Button>
        </div>
      </div>

      <AntragStepper currentStep="eingaben" />

      <form
        onSubmit={handleContinueToReview}
        noValidate
        className="mt-8 grid items-start gap-8 lg:grid-cols-12"
      >
        {stammdatenStatus === "loading" && (
          <div
            className="rounded-md border border-line bg-paper px-4 py-3 text-sm text-slate lg:col-span-12"
            role="status"
          >
            Tarife und Fahrzeuge werden aus der Datenbank geladen.
          </div>
        )}
        {stammdatenStatus === "error" && (
          <div
            className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-line bg-paper px-4 py-3 lg:col-span-12"
            role="alert"
          >
            <p className="text-sm text-slate">
              Tarife und Fahrzeuge konnten nicht aus der Datenbank geladen
              werden. Vorschau und Antrag bleiben gesperrt.
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={retryStammdaten}
            >
              <RefreshCwIcon aria-hidden="true" />
              Erneut laden
            </Button>
          </div>
        )}
        {stammdatenStatus === "ready" && !canContinueWithDbData && (
          <div
            className="rounded-md border border-line bg-paper px-4 py-3 text-sm text-slate lg:col-span-12"
            role="alert"
          >
            {catalogSelectionError}
            {availableSparten.length === 0
              ? " Keine Direkt-/Standard-Tarife sind in der Datenbank verfügbar."
              : " Bitte wählen Sie einen verfügbaren Tarif und prüfen Sie die erforderlichen Stammdaten."}
          </div>
        )}
        <div className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-surface shadow-rest lg:col-span-8">
          {summaryErrors.length > 0 && (
            <div className="p-6">
              <ErrorSummary
                errors={summaryErrors}
                focusSignal={errorFocusSignal}
              />
            </div>
          )}

          {/* Abschnitt 1: Sparte, Tarif & Zahlungsweise */}
          <section className="p-6">
            <h2 className="text-base font-semibold text-ink">
              1. Versicherungssparte, Tarif und Zahlungsweise
            </h2>

            <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {availableSparten.map((item) => {
                const active = sparte === item.key
                const cardTarif =
                  item.key === "KFZ"
                    ? getDirectTarif(
                        dbTarife,
                        "KFZ",
                        availableKfzDeckungen[0]?.value
                      )
                    : getDirectTarif(dbTarife, item.key)
                const cardBasis =
                  item.key === "KFZ"
                    ? minimumKfzBasisJahr
                    : getTarifBasisJahr(cardTarif)
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setSparte(item.key)}
                    className={cn(
                      "cursor-pointer rounded-md border p-3.5 text-left transition-colors",
                      active
                        ? "border-emerald bg-emerald-tint/50 dark:bg-emerald-tint"
                        : "border-line bg-paper hover:border-line-strong"
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={cn(
                          "text-sm font-semibold",
                          active
                            ? "text-ink dark:text-emerald-tint-fg"
                            : "text-ink"
                        )}
                      >
                        {item.label}
                      </span>
                      <span className="font-mono text-[0.65rem] text-slate">
                        {item.kategorie}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-medium text-slate">
                      {cardTarif?.tarifName}
                    </p>
                    <p className="mt-1 text-xs text-slate">
                      {formatAbJahr(cardBasis)}
                    </p>
                  </button>
                )
              })}
            </div>

            {sparte === "KFZ" ? (
              <div className="mt-5">
                <p className="text-sm font-medium text-ink">Deckungsart</p>
                <div className="mt-2 grid gap-2.5 sm:grid-cols-3">
                  {availableKfzDeckungen.map((d) => {
                    const active = selectedKfzDeckung === d.value
                    return (
                      <button
                        key={d.value}
                        type="button"
                        onClick={() => setKfzDeckung(d.value)}
                        className={cn(
                          "cursor-pointer rounded-md border p-3 text-left transition-colors",
                          active
                            ? "border-emerald bg-emerald-tint/50 dark:bg-emerald-tint"
                            : "border-line bg-paper hover:border-line-strong"
                        )}
                      >
                        <span className="block text-sm font-semibold text-ink">
                          {d.label}
                        </span>
                        <span className="mt-0.5 block text-xs text-slate">
                          {d.hint}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>
            ) : (
              <div className="mt-4 rounded-md border border-line bg-paper px-4 py-3 text-xs text-slate">
                <span className="font-semibold text-ink">
                  {activeTarifLabel}:
                </span>{" "}
                {selectedTarifDb?.beschreibung ?? sparteMeta.shortDesc}{" "}
                {isHealthSparte &&
                  "Fester Standard-Grundtarif ohne Stufenwahl – der Gesamtbeitrag ergibt sich transparent aus Grundtarif und individuellen Tarifmerkmalen."}
              </div>
            )}

            <div className="mt-5">
              <p className="text-sm font-medium text-ink">Zahlungsweise</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {ZAHLUNGSWEISEN.map((zw) => (
                  <Button
                    key={zw.value}
                    type="button"
                    size="sm"
                    variant={zahlungsweise === zw.value ? "spot" : "outline"}
                    onClick={() => setZahlungsweise(zw.value)}
                  >
                    {zw.label}
                  </Button>
                ))}
              </div>
              <p className="mt-3 text-xs leading-relaxed text-slate">
                {VERTRAGSLAUFZEIT_HINWEIS}
              </p>
            </div>
          </section>

          {/* Abschnitt 2: Personendaten + Bonitäts-PDF-Schnellstart oben */}
          <section className="p-6">
            <h2 className="text-base font-semibold text-ink">
              2. Angaben zur versicherten Person
            </h2>

            {/* DSGVO-konformer Bonitätsnachweis-Schnellstart */}
            <div className="mt-4 rounded-lg border border-dashed border-line-strong bg-paper p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <UploadIcon
                      className="size-4 shrink-0 text-emerald"
                      aria-hidden="true"
                    />
                    <h3 className="text-sm font-semibold text-ink">
                      Schnellstart: Bonitätsnachweis (PDF) hochladen
                    </h3>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate">
                    Optional: Laden Sie Ihre Bonitäts- & Selbstauskunft als
                    PDF hoch. Stammdaten werden automatisch übernommen; der
                    Basisscore wird schreibgeschützt geprüft. Format: PDF,
                    maximale Dateigröße 5 MB.
                  </p>
                  <p className="mt-1.5 text-[0.7rem] leading-relaxed text-slate">
                    Datenminimierung (DSGVO): Ihr PDF wird ausschließlich zur
                    Auslesung der Antragsdaten im Arbeitsspeicher verarbeitet
                    und nicht dauerhaft gespeichert. Bei Abweichungen oder
                    Korrekturwünschen erfolgt immer eine menschliche Prüfung.
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <input
                    ref={schufaFileInputRef}
                    type="file"
                    accept="application/pdf,.pdf"
                    onChange={(e) => void handleSchufaFileChange(e)}
                    className="sr-only"
                    id="bonitaet-pdf-input"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={schufaUploading}
                    onClick={() => schufaFileInputRef.current?.click()}
                  >
                    <UploadIcon className="size-3.5" aria-hidden="true" />
                    {schufaUploading ? "Wird geprüft…" : "PDF auswählen"}
                  </Button>
                  {schufaResult && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label="Nachweis entfernen"
                      onClick={clearSchufaUpload}
                    >
                      <XIcon className="size-4" aria-hidden="true" />
                    </Button>
                  )}
                </div>
              </div>

              {schufaUploadError && (
                <div
                  role="alert"
                  className="mt-3 flex items-start gap-2 rounded-md border border-[var(--status-danger)] bg-risk-red-tint/60 p-3 text-xs text-ink"
                >
                  <CircleXIcon
                    className="mt-0.5 size-4 shrink-0 text-[var(--status-danger)]"
                    aria-hidden="true"
                  />
                  <span>{schufaUploadError}</span>
                </div>
              )}

              {autoFilledFields.length > 0 && !identityCheck.hasMismatch && (
                <p className="mt-3 text-xs font-medium text-emerald">
                  Automatisch übernommen: {autoFilledFields.join(", ")}
                </p>
              )}

              {identityCheck.hasMismatch && (
                <div
                  role="status"
                  className="mt-3 flex items-start gap-2 rounded-md border border-[var(--risk-amber)] bg-risk-amber-tint/70 p-3 text-xs text-ink"
                >
                  <AlertCircleIcon
                    className="mt-0.5 size-4 shrink-0 text-ink"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="font-semibold">
                      Die geänderten Personendaten weichen vom hochgeladenen
                      Nachweis ab – Ihr Antrag wird daher automatisch manuell
                      geprüft.
                    </p>
                    <ul className="mt-1 space-y-0.5 text-slate">
                      {identityCheck.reasons.map((reason, idx) => (
                        <li key={idx}>• {reason}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              {schufaResult &&
                (() => {
                  const scoreMeta = getBonitaetScoreBadge(
                    schufaResult.bonitaetsScore
                  )
                  return (
                    <div className="mt-3 space-y-3">
                      <div className="rounded-lg border border-line-strong bg-surface p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
                          <div className="flex items-center gap-2">
                            <FileSearchIcon
                              className="size-4 text-emerald"
                              aria-hidden="true"
                            />
                            <h4 className="text-sm font-semibold text-ink">
                              Eingelesene Bonitätsdaten
                            </h4>
                          </div>
                          <span className="inline-flex items-center gap-1 rounded-full border border-line bg-paper px-2.5 py-0.5 text-[0.6875rem] font-medium text-slate">
                            <LockIcon className="size-3" aria-hidden="true" />
                            Schreibgeschützt übernommen
                          </span>
                        </div>

                        <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
                          <div>
                            <dt className="text-xs text-slate">
                              Personendaten lt. Nachweis
                            </dt>
                            <dd className="mt-0.5 font-medium text-ink">
                              {schufaResult.vollstaendigerName ||
                                "Nicht erkannt"}
                              {schufaResult.geburtsdatum && (
                                <span className="ml-1.5 font-mono text-xs text-slate">
                                  ({formatBirthDateDE(schufaResult.geburtsdatum)}
                                  )
                                </span>
                              )}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-xs text-slate">
                              Basisscore (automatisch übernommen)
                            </dt>
                            <dd className="mt-1 flex flex-wrap items-center gap-2">
                              <span
                                className={cn(
                                  "inline-flex items-center rounded-full px-2.5 py-0.5 font-mono text-xs font-semibold tabular",
                                  scoreMeta.badgeClass
                                )}
                              >
                                {schufaResult.bonitaetsScore != null
                                  ? `${schufaResult.bonitaetsScore} %`
                                  : "Nicht erkannt"}
                              </span>
                              <span className="text-xs text-slate">
                                {scoreMeta.label}
                              </span>
                            </dd>
                          </div>
                          <div>
                            <dt className="text-xs text-slate">
                              Ausstellungsdatum
                            </dt>
                            <dd className="mt-0.5 font-mono text-xs font-medium tabular text-ink">
                              {schufaResult.ausstellungsdatum ||
                                "Nicht erkannt"}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-xs text-slate">
                              Negativmerkmale
                            </dt>
                            <dd className="mt-0.5 text-xs font-medium text-ink">
                              {schufaResult.negativmerkmale}
                            </dd>
                          </div>
                          <div className="sm:col-span-2">
                            <dt className="text-xs text-slate">Dokument</dt>
                            <dd className="mt-0.5 inline-flex items-center gap-1.5 font-mono text-xs text-slate">
                              <FileTextIcon
                                className="size-3.5"
                                aria-hidden="true"
                              />
                              <span>{schufaResult.dokumentName}</span>
                            </dd>
                          </div>
                        </dl>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() =>
                            setSchufaKorrekturOffen((prev) => !prev)
                          }
                        >
                          {schufaKorrekturOffen
                            ? "Korrekturfeld ausblenden"
                            : "Abweichung melden / Korrekturwunsch äußern"}
                        </Button>
                        {schufaKorrekturHinweis.trim() && (
                          <span className="text-xs font-medium text-emerald">
                            Korrekturwunsch erfasst (wird manuell geprüft)
                          </span>
                        )}
                      </div>

                      {schufaKorrekturOffen && (
                        <div className="rounded-lg border border-line bg-surface p-4">
                          <FormField
                            id="schufaKorrekturHinweis"
                            label="Korrekturwunsch zu den eingelesenen Bonitätsdaten"
                            hint="Bei einem Korrekturwunsch prüft ein Mitarbeiter Ihren Antrag manuell."
                          >
                            {({ id, describedBy, className }) => (
                              <textarea
                                id={id}
                                rows={3}
                                aria-describedby={describedBy}
                                value={schufaKorrekturHinweis}
                                onChange={(e) =>
                                  setSchufaKorrekturHinweis(e.target.value)
                                }
                                className={cn(className, "min-h-20")}
                              />
                            )}
                          </FormField>
                        </div>
                      )}
                    </div>
                  )
                })()}
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <FormField
                id="vorname"
                label="Vorname"
                required
                error={fieldErrors.vorname}
              >
                {({ id, describedBy, invalid, className }) => (
                  <input
                    id={id}
                    type="text"
                    autoComplete="given-name"
                    required
                    aria-invalid={invalid || undefined}
                    aria-describedby={describedBy}
                    value={vorname}
                    onChange={(e) =>
                      handleFieldChange("vorname", e.target.value, setVorname)
                    }
                    className={className}
                  />
                )}
              </FormField>

              <FormField
                id="nachname"
                label="Nachname"
                required
                error={fieldErrors.nachname}
              >
                {({ id, describedBy, invalid, className }) => (
                  <input
                    id={id}
                    type="text"
                    autoComplete="family-name"
                    required
                    aria-invalid={invalid || undefined}
                    aria-describedby={describedBy}
                    value={nachname}
                    onChange={(e) =>
                      handleFieldChange("nachname", e.target.value, setNachname)
                    }
                    className={className}
                  />
                )}
              </FormField>

              <FormField
                id="geburtsdatum"
                label="Geburtsdatum"
                required
                error={fieldErrors.geburtsdatum}
              >
                {({ id, describedBy, invalid, className }) => (
                  <input
                    id={id}
                    type="date"
                    autoComplete="bday"
                    required
                    aria-invalid={invalid || undefined}
                    aria-describedby={describedBy}
                    value={geburtsdatum}
                    onChange={(e) =>
                      handleFieldChange(
                        "geburtsdatum",
                        e.target.value,
                        setGeburtsdatum
                      )
                    }
                    className={cn(className, "font-mono tabular")}
                  />
                )}
              </FormField>

              <FormField
                id="email"
                label="E-Mail-Adresse"
                required
                error={fieldErrors.email}
              >
                {({ id, describedBy, invalid, className }) => (
                  <input
                    id={id}
                    type="email"
                    autoComplete="email"
                    required
                    aria-invalid={invalid || undefined}
                    aria-describedby={describedBy}
                    value={email}
                    onChange={(e) =>
                      handleFieldChange("email", e.target.value, setEmail)
                    }
                    onBlur={(e) =>
                      handleFixedFormatBlur("email", e.currentTarget.value)
                    }
                    className={className}
                  />
                )}
              </FormField>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-12">
              <div className="sm:col-span-8">
                <FormField id="strasse" label="Straße">
                  {({ id, className }) => (
                    <input
                      id={id}
                      type="text"
                      value={strasse}
                      onChange={(e) => setStrasse(e.target.value)}
                      className={className}
                    />
                  )}
                </FormField>
              </div>
              <div className="sm:col-span-4">
                <FormField id="hausnummer" label="Hausnummer">
                  {({ id, className }) => (
                    <input
                      id={id}
                      type="text"
                      value={hausnummer}
                      onChange={(e) => setHausnummer(e.target.value)}
                      className={className}
                    />
                  )}
                </FormField>
              </div>
              <div className="sm:col-span-4">
                <FormField id="plz" label="Postleitzahl" error={fieldErrors.plz}>
                  {({ id, invalid, className }) => (
                    <input
                      id={id}
                      type="text"
                      inputMode="numeric"
                      aria-invalid={invalid || undefined}
                      value={plz}
                      onChange={(e) =>
                        handleFieldChange("plz", e.target.value, setPlz)
                      }
                      onBlur={(e) =>
                        handleFixedFormatBlur("plz", e.currentTarget.value)
                      }
                      className={cn(className, "font-mono tabular")}
                    />
                  )}
                </FormField>
              </div>
              <div className="sm:col-span-8">
                <FormField id="ort" label="Ort">
                  {({ id, className }) => (
                    <input
                      id={id}
                      type="text"
                      value={ort}
                      onChange={(e) => setOrt(e.target.value)}
                      className={className}
                    />
                  )}
                </FormField>
              </div>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <FormField id="berufsgruppe" label="Berufsgruppe">
                {({ id, className }) => (
                  <input
                    id={id}
                    type="text"
                    value={berufsgruppe}
                    onChange={(e) => setBerufsgruppe(e.target.value)}
                    className={className}
                  />
                )}
              </FormField>
              <FormField id="iban" label="IBAN" error={fieldErrors.iban}>
                {({ id, invalid, className }) => (
                  <input
                    id={id}
                    type="text"
                    aria-invalid={invalid || undefined}
                    value={iban}
                    onChange={(e) =>
                      handleFieldChange("iban", e.target.value, setIban)
                    }
                    onBlur={(e) =>
                      handleFixedFormatBlur("iban", e.currentTarget.value)
                    }
                    className={cn(className, "font-mono")}
                  />
                )}
              </FormField>
            </div>
          </section>

          {/* Abschnitt 3: Spartenspezifische Fach- & Risikoangaben */}
          <section className="p-6">
            <h2 className="text-base font-semibold text-ink">
              3. Fach- und Risikoangaben ({sparteMeta.label})
            </h2>
            <div className="mt-4">{renderFachdatenFields()}</div>
          </section>
        </div>

        {/* Rechte Sticky-Spalte: Transparente DMN-Vorschau */}
        <aside className="lg:sticky lg:top-22 lg:col-span-4">
          <div className="overflow-hidden rounded-lg border border-line bg-surface shadow-rest">
            <div className="brand-bar h-[3px] w-full" aria-hidden="true" />
            <div className="p-6">
              <h2 className="text-base font-semibold text-ink">Ihre Auswahl</h2>

              <dl className="mt-4 divide-y divide-line border-y border-line text-sm">
                <div className="flex items-baseline justify-between gap-3 py-2.5">
                  <dt className="text-xs text-slate">Sparte</dt>
                  <dd className="font-semibold text-ink">{sparteMeta.label}</dd>
                </div>
                <div className="flex items-baseline justify-between gap-3 py-2.5">
                  <dt className="text-xs text-slate">Tarif</dt>
                  <dd className="text-xs font-medium text-ink">
                    {activeTarifLabel}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-3 py-2.5">
                  <dt className="text-xs text-slate">Deckungssumme</dt>
                  <dd className="font-mono text-xs font-semibold tabular text-ink">
                    {activeDeckungEur == null
                      ? "—"
                      : EUR_INTEGER_FORMATTER.format(activeDeckungEur)}
                  </dd>
                </div>
                {canContinueWithDbData ? (
                  <div className="flex items-baseline justify-between gap-3 py-2.5">
                    <dt className="text-xs text-slate">
                      {sparte === "KFZ"
                        ? "Fahrzeugbasis / Jahr"
                        : "DB-Grundpreis / Jahr"}
                    </dt>
                    <dd className="font-mono text-xs tabular text-ink">
                      {EUR_FORMATTER.format(preview.basisJahr)}
                    </dd>
                  </div>
                ) : null}
                {canContinueWithDbData && (
                  <div className="flex items-baseline justify-between gap-3 py-2.5">
                    <dt className="text-xs text-slate">
                      DMN-Zuschlag / Jahr (Schätzung)
                    </dt>
                    <dd className="font-mono text-xs tabular text-ink">
                      {preview.dmnZuschlagJahr >= 0
                        ? `+ ${EUR_FORMATTER.format(preview.dmnZuschlagJahr)}`
                        : EUR_FORMATTER.format(preview.dmnZuschlagJahr)}
                    </dd>
                  </div>
                )}
                {canContinueWithDbData && (
                  <div className="flex items-baseline justify-between gap-3 py-3">
                    <dt className="text-xs font-medium text-ink">
                      Unverbindlicher Intervallbetrag
                    </dt>
                    <dd className="font-mono text-sm font-semibold tabular text-emerald">
                      {EUR_FORMATTER.format(intervalEur)} /{" "}
                      {selectedZahlung.unitLabel}
                    </dd>
                  </div>
                )}
              </dl>

              <p className="mt-3 text-xs leading-relaxed text-slate">
                {canContinueWithDbData
                  ? "Unverbindliche DMN-Schätzung auf Basis des geladenen Datenbank-Grundpreises und der gewählten Zahlungsweise. Verbindlich sind die vom Backend berechnete Jahresprämie und Monatsprämie."
                  : catalogSelectionError}
              </p>

              <Button
                type="submit"
                variant="spot"
                size="lg"
                className="mt-5 w-full"
                disabled={!canContinueWithDbData}
              >
                Weiter zu Angaben prüfen
                <ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
              </Button>
            </div>
          </div>
        </aside>
      </form>
    </div>
  )
}

function AntragPageInner() {
  const searchParams = useSearchParams()
  const requestedKfzDeckung =
    KFZ_DECKUNGEN.find(
      (deckung) => deckung.value === searchParams.get("tarif")
    )?.value ?? null
  const initialSparte = parseInitialSparte(
    searchParams.get("sparte"),
    searchParams.get("tarif")
  )
  return (
    <AntragForm
      key={`${initialSparte}-${requestedKfzDeckung ?? ""}`}
      initialSparte={initialSparte}
      initialKfzDeckung={requestedKfzDeckung}
    />
  )
}

export default function AntragPage() {
  return (
    <Suspense
      fallback={
        <div className="wrap py-10 md:py-14">
          <div className="h-10 max-w-md rounded-md bg-tint" />
        </div>
      }
    >
      <AntragPageInner />
    </Suspense>
  )
}
