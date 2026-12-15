"use client"

import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { Suspense, useEffect, useRef, useState } from "react"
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
import { cn } from "@/lib/utils"

type TarifName = "Zahnzusatz" | "Pflegezusatz"
type TarifVariante = "Basis" | "Komfort" | "Premium"
type Zahlungsweise = "MONATLICH" | "VIERTELJAEHRLICH" | "JAEHRLICH"
type AntragStep = "eingaben" | "pruefen" | "bestaetigung"
type ReviewSectionId = "tarif" | "person" | "gesundheit"

interface TarifDraft {
  tarifName: TarifName
  tarifvariante: TarifVariante
  zahlungsweise: Zahlungsweise
}

interface PersonDraft {
  vorname: string
  nachname: string
  geburtsdatum: string
  email: string
  strasse: string
  hausnummer: string
  plz: string
  ort: string
  berufsgruppe: string
  iban: string
}

interface GesundheitDraft {
  koerpergroesseCm: string
  gewichtKg: string
  raucher: boolean
  vorerkrankungen: boolean
  vorerkrankungenDetails: string
}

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

function normalizeTextToken(raw: string | null | undefined): string {
  return (raw ?? "").trim().replace(/\s+/g, " ").toLowerCase()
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

function getSchufaScoreBadge(score: number | null | undefined) {
  if (score == null) {
    return {
      label: "Nicht erkannt",
      badgeClass: "bg-tint text-slate",
    }
  }
  if (score >= 80) {
    return {
      label: "Sehr gute Bonität",
      badgeClass: "bg-risk-green-tint text-risk-green",
    }
  }
  if (score >= 50) {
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

type FieldKey =
  | "vorname"
  | "nachname"
  | "geburtsdatum"
  | "email"
  | "plz"
  | "iban"
  | "koerpergroesseCm"
  | "gewichtKg"

interface VarianteOption {
  monthlyEur: number
  coverageEur: number
  scope: string
}

const TARIFE: Record<TarifName, Record<TarifVariante, VarianteOption>> = {
  Zahnzusatz: {
    Basis: {
      monthlyEur: 14.9,
      coverageEur: 2500,
      scope: "Zahnbehandlung und Prophylaxe",
    },
    Komfort: {
      monthlyEur: 24.9,
      coverageEur: 5000,
      scope: "Inklusive Zahnersatz und Inlays",
    },
    Premium: {
      monthlyEur: 39.9,
      coverageEur: 10000,
      scope: "Zahnbehandlung, Zahnersatz und Kieferorthopädie",
    },
  },
  Pflegezusatz: {
    Basis: {
      monthlyEur: 29.9,
      coverageEur: 1500,
      scope: "Pflegetagegeld ab Pflegegrad 2",
    },
    Komfort: {
      monthlyEur: 49.9,
      coverageEur: 2500,
      scope: "Ambulante und stationäre Pflege",
    },
    Premium: {
      monthlyEur: 74.9,
      coverageEur: 4000,
      scope: "Pflegeschutz ab Pflegegrad 1 ohne Wartezeit",
    },
  },
}

const VARIANTEN: TarifVariante[] = ["Basis", "Komfort", "Premium"]

const ZAHLUNGSWEISEN: {
  label: string
  unitLabel: string
  factor: number
  value: Zahlungsweise
}[] = [
  { label: "Monatlich", unitLabel: "Monat", factor: 1, value: "MONATLICH" },
  {
    label: "Vierteljährlich",
    unitLabel: "Quartal",
    factor: 3,
    value: "VIERTELJAEHRLICH",
  },
  { label: "Jährlich", unitLabel: "Jahr", factor: 12, value: "JAEHRLICH" },
]

const VERTRAGSLAUFZEIT_HINWEIS =
  "Unbefristet · 12 Monate Mindestlaufzeit, danach monatlich kündbar (zusätzlich 14 Tage gesetzliches Widerrufsrecht)."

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

const FIELD_ORDER: FieldKey[] = [
  "vorname",
  "nachname",
  "geburtsdatum",
  "email",
  "plz",
  "iban",
  "koerpergroesseCm",
  "gewichtKg",
]

function parseInitialTarif(raw: string | null): TarifName {
  return raw?.toLowerCase() === "pflegezusatz" ? "Pflegezusatz" : "Zahnzusatz"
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

function AntragForm({ initialTarif }: { initialTarif: TarifName }) {
  const [step, setStep] = useState<AntragStep>("eingaben")

  const [tarifName, setTarifName] = useState<TarifName>(initialTarif)
  const [tarifvariante, setTarifvariante] = useState<TarifVariante>("Komfort")
  const [zahlungsweise, setZahlungsweise] =
    useState<Zahlungsweise>("MONATLICH")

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

  const [koerpergroesseCm, setKoerpergroesseCm] = useState<string>(
    DEMO_CUSTOMER.heightCm
  )
  const [gewichtKg, setGewichtKg] = useState<string>(DEMO_CUSTOMER.weightKg)
  const [raucher, setRaucher] = useState<boolean>(false)
  const [vorerkrankungen, setVorerkrankungen] = useState<boolean>(false)
  const [vorerkrankungenDetails, setVorerkrankungenDetails] =
    useState<string>("")

  const [schufaUploading, setSchufaUploading] = useState<boolean>(false)
  const [schufaUploadError, setSchufaUploadError] = useState<string | null>(
    null
  )
  const [schufaResult, setSchufaResult] =
    useState<SchufaExtraktionResult | null>(null)
  const [schufaKorrekturOffen, setSchufaKorrekturOffen] =
    useState<boolean>(false)
  const [schufaKorrekturHinweis, setSchufaKorrekturHinweis] =
    useState<string>("")
  const [autoFilledFields, setAutoFilledFields] = useState<string[]>([])
  const schufaFileInputRef = useRef<HTMLInputElement>(null)

  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<FieldKey, string>>
  >({})
  const [errorFocusSignal, setErrorFocusSignal] = useState<number>(0)

  const [declarationAccepted, setDeclarationAccepted] = useState<boolean>(false)
  const [declarationError, setDeclarationError] = useState<string | null>(null)
  const [reviewFocusSignal, setReviewFocusSignal] = useState<number>(0)

  const [editingSection, setEditingSection] = useState<ReviewSectionId | null>(
    null
  )
  const [tarifDraft, setTarifDraft] = useState<TarifDraft>({
    tarifName: initialTarif,
    tarifvariante: "Komfort",
    zahlungsweise: "MONATLICH",
  })
  const [personDraft, setPersonDraft] = useState<PersonDraft>({
    vorname: DEMO_CUSTOMER.firstName,
    nachname: DEMO_CUSTOMER.lastName,
    geburtsdatum: DEMO_CUSTOMER.birthDate,
    email: DEMO_CUSTOMER.email,
    strasse: DEMO_CUSTOMER.street,
    hausnummer: DEMO_CUSTOMER.houseNumber,
    plz: DEMO_CUSTOMER.postalCode,
    ort: DEMO_CUSTOMER.city,
    berufsgruppe: DEMO_CUSTOMER.berufsgruppe,
    iban: DEMO_CUSTOMER.iban,
  })
  const [gesundheitDraft, setGesundheitDraft] = useState<GesundheitDraft>({
    koerpergroesseCm: DEMO_CUSTOMER.heightCm,
    gewichtKg: DEMO_CUSTOMER.weightKg,
    raucher: false,
    vorerkrankungen: false,
    vorerkrankungenDetails: "",
  })
  const [inlineErrors, setInlineErrors] = useState<
    Partial<Record<FieldKey, string>>
  >({})

  const [isSubmitting, setIsSubmitting] = useState<boolean>(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [submittedInstanceKey, setSubmittedInstanceKey] = useState<
    number | null
  >(null)
  const [copiedReference, setCopiedReference] = useState<boolean>(false)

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

  const selectedOption = TARIFE[tarifName][tarifvariante]
  const selectedZahlung =
    ZAHLUNGSWEISEN.find((z) => z.value === zahlungsweise) ?? ZAHLUNGSWEISEN[0]
  const intervalEur = selectedOption.monthlyEur * selectedZahlung.factor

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
    setVorerkrankungen(false)
    setVorerkrankungenDetails("")
    setFieldErrors({})
    setSubmitError(null)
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
        {
          method: "POST",
          body: formData,
        }
      )

      const rawText = await response.text()
      let payload: Record<string, unknown> | null = null
      if (rawText) {
        try {
          payload = JSON.parse(rawText) as Record<string, unknown>
        } catch {
          payload = null
        }
      }

      if (!response.ok || !payload) {
        const msg =
          (typeof payload?.error === "string" && payload.error.trim()) ||
          (typeof payload?.message === "string" && payload.message.trim()) ||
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
          for (const key of keysToClear) {
            delete next[key]
          }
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
      setSchufaUploadError(
        "Der PDF-Prüfservice ist derzeit nicht erreichbar."
      )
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
    setKoerpergroesseCm("")
    setGewichtKg("")
    setRaucher(false)
    setVorerkrankungen(false)
    setVorerkrankungenDetails("")
    clearSchufaUpload()
    setFieldErrors({})
    setDeclarationAccepted(false)
    setDeclarationError(null)
    setSubmitError(null)
  }

  function startNewApplication() {
    setStep("eingaben")
    setEditingSection(null)
    setInlineErrors({})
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

    const nextErrors: Partial<Record<FieldKey, string>> = {}
    for (const key of FIELD_ORDER) {
      const err = validateFieldValue(key, getValueByKey(key))
      if (err) {
        nextErrors[key] = err
      }
    }

    setFieldErrors(nextErrors)

    if (Object.keys(nextErrors).length > 0) {
      setErrorFocusSignal((prev) => prev + 1)
      return
    }

    setEditingSection(null)
    setInlineErrors({})
    setSubmitError(null)
    setDeclarationError(null)
    setStep("pruefen")
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  function jumpToFormStep() {
    setEditingSection(null)
    setInlineErrors({})
    setStep("eingaben")
    setSubmitError(null)
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  function openInlineEdit(section: ReviewSectionId, focusFieldId?: string) {
    if (section === "tarif") {
      setTarifDraft({ tarifName, tarifvariante, zahlungsweise })
    } else if (section === "person") {
      setPersonDraft({
        vorname,
        nachname,
        geburtsdatum,
        email,
        strasse,
        hausnummer,
        plz,
        ort,
        berufsgruppe,
        iban,
      })
    } else {
      setGesundheitDraft({
        koerpergroesseCm,
        gewichtKg,
        raucher,
        vorerkrankungen,
        vorerkrankungenDetails,
      })
    }
    setInlineErrors({})
    setSubmitError(null)
    setEditingSection(section)
    if (focusFieldId) {
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          focusControl(`edit-${focusFieldId}`)
        })
      })
    }
  }

  function cancelInlineEdit() {
    setEditingSection(null)
    setInlineErrors({})
  }

  function handleInlineFieldChange(
    key: FieldKey,
    nextValue: string,
    updater: (value: string) => void
  ) {
    updater(nextValue)
    if (inlineErrors[key]) {
      const nextErr = validateFieldValue(key, nextValue)
      if (!nextErr) {
        setInlineErrors((prev) => {
          const copy = { ...prev }
          delete copy[key]
          return copy
        })
      }
    }
  }

  function handleInlineFixedFormatBlur(
    key: "email" | "plz" | "iban",
    value: string
  ) {
    if (!value.trim()) return
    const nextErr = validateFieldValue(key, value)
    setInlineErrors((prev) => {
      if (!nextErr) {
        if (!prev[key]) return prev
        const copy = { ...prev }
        delete copy[key]
        return copy
      }
      return { ...prev, [key]: nextErr }
    })
  }

  function applyInlineEdit(section: ReviewSectionId) {
    if (section === "tarif") {
      setTarifName(tarifDraft.tarifName)
      setTarifvariante(tarifDraft.tarifvariante)
      setZahlungsweise(tarifDraft.zahlungsweise)
      setEditingSection(null)
      setInlineErrors({})
      return
    }

    if (section === "person") {
      const keys: (keyof PersonDraft & FieldKey)[] = [
        "vorname",
        "nachname",
        "geburtsdatum",
        "email",
        "plz",
        "iban",
      ]
      const nextErrors: Partial<Record<FieldKey, string>> = {}
      for (const key of keys) {
        const err = validateFieldValue(key, personDraft[key])
        if (err) nextErrors[key] = err
      }
      setInlineErrors(nextErrors)
      if (Object.keys(nextErrors).length > 0) {
        const firstInvalid = keys.find((k) => Boolean(nextErrors[k]))
        if (firstInvalid) focusControl(`edit-${firstInvalid}`)
        return
      }
      setVorname(personDraft.vorname)
      setNachname(personDraft.nachname)
      setGeburtsdatum(personDraft.geburtsdatum)
      setEmail(personDraft.email)
      setStrasse(personDraft.strasse)
      setHausnummer(personDraft.hausnummer)
      setPlz(personDraft.plz)
      setOrt(personDraft.ort)
      setBerufsgruppe(personDraft.berufsgruppe)
      setIban(personDraft.iban)
      setEditingSection(null)
      setInlineErrors({})
      return
    }

    const healthKeys: (keyof GesundheitDraft & FieldKey)[] = [
      "koerpergroesseCm",
      "gewichtKg",
    ]
    const nextErrors: Partial<Record<FieldKey, string>> = {}
    for (const key of healthKeys) {
      const err = validateFieldValue(key, gesundheitDraft[key])
      if (err) nextErrors[key] = err
    }
    setInlineErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      const firstInvalid = healthKeys.find((k) => Boolean(nextErrors[k]))
      if (firstInvalid) focusControl(`edit-${firstInvalid}`)
      return
    }
    setKoerpergroesseCm(gesundheitDraft.koerpergroesseCm)
    setGewichtKg(gesundheitDraft.gewichtKg)
    setRaucher(gesundheitDraft.raucher)
    setVorerkrankungen(gesundheitDraft.vorerkrankungen)
    setVorerkrankungenDetails(gesundheitDraft.vorerkrankungenDetails)
    setEditingSection(null)
    setInlineErrors({})
  }

  async function handleFinalSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (editingSection !== null) {
      setSubmitError(
        "Bitte übernehmen oder verwerfen Sie zuerst Ihre offenen Änderungen."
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

    const cleanVorname = vorname.trim()
    const cleanNachname = nachname.trim()
    const cleanGeburtsdatum = geburtsdatum.trim()
    const parsedHeight = Number.parseInt(koerpergroesseCm, 10)
    const parsedWeight = Number.parseFloat(gewichtKg.replace(",", "."))

    setIsSubmitting(true)
    setSubmitError(null)
    setDeclarationError(null)

    try {
      const response = await fetch(
        `${BACKEND_SLOTS.baseUrl}${BACKEND_SLOTS.startAntragPath}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sparte: "Gesundheit",
            mitarbeiter: "SELF_SERVICE",
            bestandskunde: false,
            tarifName,
            tarifvariante,
            zahlungsweise,
            vorname: cleanVorname,
            nachname: cleanNachname,
            geburtsdatum: cleanGeburtsdatum,
            email: email.trim() || undefined,
            strasse: strasse.trim() || undefined,
            hausnummer: hausnummer.trim() || undefined,
            plz: plz.trim() || undefined,
            ort: ort.trim() || undefined,
            berufsgruppe: berufsgruppe.trim() || undefined,
            iban: iban.trim() || undefined,
            koerpergroesseCm: parsedHeight,
            gewichtKg: parsedWeight,
            koerpergewichtKg: parsedWeight,
            raucher,
            vorerkrankungen,
            vorerkrankungenDetails: vorerkrankungen
              ? vorerkrankungenDetails.trim() || undefined
              : undefined,
            bonitaetsScore: schufaResult?.bonitaetsScore ?? undefined,
            bonitaetNachweisToken: schufaResult?.nachweisToken || undefined,
            bonitaetDokumentName: schufaResult?.dokumentName || undefined,
            bonitaetPdfVorname: schufaResult?.vorname || undefined,
            bonitaetPdfNachname: schufaResult?.nachname || undefined,
            bonitaetPdfGeburtsdatum: schufaResult?.geburtsdatum || undefined,
            schufaDokumentName: schufaResult?.dokumentName || undefined,
            schufaAusstellungsdatum:
              schufaResult?.ausstellungsdatum || undefined,
            schufaNegativmerkmale: schufaResult?.negativmerkmale || undefined,
            schufaKorrekturHinweis:
              schufaKorrekturHinweis.trim() || undefined,
          }),
        }
      )

      const rawText = await response.text()
      let payload: Record<string, unknown> | null = null
      if (rawText) {
        try {
          payload = JSON.parse(rawText) as Record<string, unknown>
        } catch {
          payload = null
        }
      }

      if (!response.ok) {
        const errorText =
          typeof payload?.error === "string" && payload.error.trim()
            ? payload.error.trim()
            : null
        const detailText =
          typeof payload?.message === "string" && payload.message.trim()
            ? payload.message.trim()
            : null
        const codeText =
          typeof payload?.code === "string" && payload.code.trim()
            ? payload.code.trim()
            : null
        const message =
          errorText ??
          (detailText
            ? codeText
              ? `${codeText}: ${detailText}`
              : detailText
            : `Fehler beim Absenden (HTTP ${response.status}).`)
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
        tarifName,
        tarifvariante,
        zahlungsweise,
        grundpraemieMonatlich: selectedOption.monthlyEur,
        deckungssumme: selectedOption.coverageEur,
        vorname: cleanVorname,
        nachname: cleanNachname,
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
        description: `Vorgangsnummer ${instanceKey}`,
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
    let copied = false
    try {
      await navigator.clipboard.writeText(value)
      copied = true
    } catch {
      const textarea = document.createElement("textarea")
      textarea.value = value
      textarea.setAttribute("readonly", "")
      textarea.style.position = "fixed"
      textarea.style.opacity = "0"
      document.body.appendChild(textarea)
      textarea.select()
      try {
        copied = document.execCommand("copy")
      } finally {
        document.body.removeChild(textarea)
      }
    }

    if (copied) {
      setCopiedReference(true)
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current)
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedReference(false)
      }, 2000)
    } else {
      toast.error("Kopieren fehlgeschlagen", {
        description: "Bitte markieren Sie die Vorgangsnummer manuell.",
      })
    }
  }

  const summaryErrors: ErrorSummaryItem[] = FIELD_ORDER.flatMap((key) => {
    const message = fieldErrors[key]
    return message ? [{ id: key, message }] : []
  })

  const reviewErrors: ErrorSummaryItem[] = declarationError
    ? [{ id: "antrag-erklaerung", message: declarationError }]
    : []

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
                  Vielen Dank für Ihren Antrag auf {tarifName} ({tarifvariante})
                  bei der Secure4You AG. Ihr Vorgang wurde direkt an die
                  Prüfung übergeben.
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
                Zusammenfassung Ihres Antrags
              </h2>
            </div>
            <dl className="divide-y divide-line px-6 text-sm">
              <div className="flex flex-wrap items-baseline justify-between gap-2 py-3.5">
                <dt className="text-xs text-slate">Tarif und Leistungsstufe</dt>
                <dd className="font-semibold text-ink">
                  {tarifName}, {tarifvariante}
                </dd>
              </div>
              <div className="flex flex-wrap items-baseline justify-between gap-2 py-3.5">
                <dt className="text-xs text-slate">Beitrag und Zahlweise</dt>
                <dd className="font-mono text-xs font-semibold tabular text-ink">
                  {EUR_FORMATTER.format(intervalEur)} /{" "}
                  {selectedZahlung.unitLabel} ({selectedZahlung.label})
                </dd>
              </div>
              <div className="flex flex-wrap items-baseline justify-between gap-2 py-3.5">
                <dt className="text-xs text-slate">Versicherte Person</dt>
                <dd className="text-ink">{fullName}</dd>
              </div>
              <div className="flex flex-wrap items-baseline justify-between gap-2 py-3.5">
                <dt className="text-xs text-slate">E-Mail-Adresse</dt>
                <dd className="text-ink">{email.trim()}</dd>
              </div>
            </dl>
          </section>

          <section className="mt-6 rounded-lg border border-line bg-surface p-6 shadow-rest">
            <h2 className="text-base font-semibold text-ink">
              Wie geht es weiter?
            </h2>
            <ol className="mt-4 flex flex-col gap-3 text-sm text-slate">
              <li className="flex items-start gap-3">
                <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-tint font-mono text-xs font-semibold text-ink">
                  1
                </span>
                <div>
                  <p className="font-medium text-ink">
                    Automatische Tarif- und Risikoprüfung
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate">
                    Unsere Entscheidungsregeln bewerten Ihre Tarif- und
                    Gesundheitsangaben direkt im Hintergrund.
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-tint font-mono text-xs font-semibold text-ink">
                  2
                </span>
                <div>
                  <p className="font-medium text-ink">
                    Fachprüfung bei Rückfragen
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate">
                    Falls eine manuelle Prüfung nötig ist, übernimmt unser
                    Fachteam Ihren Vorgang automatisch.
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-tint font-mono text-xs font-semibold text-ink">
                  3
                </span>
                <div>
                  <p className="font-medium text-ink">
                    Ergebnis im Live-Status
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate">
                    Auf der Statusseite sehen Sie jeden Fortschritt in
                    Echtzeit.
                  </p>
                </div>
              </li>
            </ol>
          </section>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button
              variant="spot"
              size="lg"
              nativeButton={false}
              render={<Link href={`/status?instanceKey=${submittedInstanceKey}`} />}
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

  const identityCheck = computeIdentityMismatch(
    schufaResult,
    vorname,
    nachname,
    geburtsdatum
  )

  if (step === "pruefen") {
    const addressSummary = formatAddress(strasse, hausnummer, plz, ort)
    const reviewSections: {
      id: ReviewSectionId
      title: string
      rows: {
        id: string
        label: string
        value: string
        targetFieldId?: string
      }[]
    }[] = [
      {
        id: "tarif",
        title: "Tarif und Zahlungsweise",
        rows: [
          {
            id: "tarifName",
            label: "Tarif",
            value: tarifName,
          },
          {
            id: "tarifvariante",
            label: "Leistungsstufe",
            value: `${tarifvariante} (${selectedOption.scope})`,
          },
          {
            id: "deckungssumme",
            label: "Deckungssumme",
            value: EUR_INTEGER_FORMATTER.format(selectedOption.coverageEur),
          },
          {
            id: "zahlungsweise",
            label: "Zahlungsweise",
            value: selectedZahlung.label,
          },
          {
            id: "beitrag",
            label: "Beitrag",
            value: `${EUR_FORMATTER.format(intervalEur)} / ${selectedZahlung.unitLabel}`,
          },
        ],
      },
      {
        id: "person",
        title: "Angaben zur versicherten Person",
        rows: [
          {
            id: "vorname",
            label: "Vorname",
            value: vorname.trim(),
            targetFieldId: "vorname",
          },
          {
            id: "nachname",
            label: "Nachname",
            value: nachname.trim(),
            targetFieldId: "nachname",
          },
          {
            id: "geburtsdatum",
            label: "Geburtsdatum",
            value: formatBirthDateDE(geburtsdatum),
            targetFieldId: "geburtsdatum",
          },
          {
            id: "email",
            label: "E-Mail-Adresse",
            value: email.trim(),
            targetFieldId: "email",
          },
          {
            id: "adresse",
            label: "Anschrift",
            value: addressSummary,
            targetFieldId: "strasse",
          },
          {
            id: "berufsgruppe",
            label: "Berufsgruppe",
            value: berufsgruppe.trim() || "Nicht angegeben",
            targetFieldId: "berufsgruppe",
          },
          {
            id: "iban",
            label: "IBAN",
            value: iban.trim() || "Nicht angegeben",
            targetFieldId: "iban",
          },
        ],
      },
      {
        id: "gesundheit",
        title: "Gesundheitsangaben",
        rows: [
          {
            id: "koerpergroesseCm",
            label: "Körpergröße",
            value: `${koerpergroesseCm.trim()} cm`,
            targetFieldId: "koerpergroesseCm",
          },
          {
            id: "gewichtKg",
            label: "Gewicht",
            value: `${gewichtKg.trim()} kg`,
            targetFieldId: "gewichtKg",
          },
          {
            id: "raucher",
            label: "Raucher",
            value: raucher ? "Ja" : "Nein",
            targetFieldId: "raucher-checkbox",
          },
          {
            id: "vorerkrankungen",
            label: "Vorerkrankungen vorhanden",
            value: vorerkrankungen ? "Ja" : "Nein",
            targetFieldId: "vorerkrankungen-checkbox",
          },
          ...(vorerkrankungen
            ? [
                {
                  id: "vorerkrankungenDetails",
                  label: "Details zu Vorerkrankungen",
                  value:
                    vorerkrankungenDetails.trim() || "Nicht angegeben",
                  targetFieldId: "vorerkrankungenDetails",
                },
              ]
            : []),
          ...(schufaResult
            ? [
                {
                  id: "schufaDokument",
                  label: "Bonitätsnachweis (eingelesen)",
                  value: schufaResult.dokumentName,
                },
                {
                  id: "schufaScore",
                  label: "Bonitäts-Basisscore (schreibgeschützt)",
                  value:
                    schufaResult.bonitaetsScore != null
                      ? `${schufaResult.bonitaetsScore} %`
                      : "Nicht erkannt",
                },
                {
                  id: "schufaDatum",
                  label: "Ausstellungsdatum",
                  value: schufaResult.ausstellungsdatum || "Nicht erkannt",
                },
                {
                  id: "schufaNegativ",
                  label: "Negativmerkmale",
                  value: schufaResult.negativmerkmale,
                },
                {
                  id: "schufaIdentitaet",
                  label: "Identitätsabgleich (Bonitätsnachweis)",
                  value: identityCheck.hasMismatch
                    ? "Abweichung erkannt – manuelle Prüfung durch Fachteam"
                    : "Übereinstimmung bestätigt",
                },
              ]
            : []),
          ...(schufaKorrekturHinweis.trim()
            ? [
                {
                  id: "schufaKorrektur",
                  label: "Korrekturwunsch (Bonitätsdaten)",
                  value: schufaKorrekturHinweis.trim(),
                },
              ]
            : []),
        ],
      },
    ]

    return (
      <div className="wrap py-10 md:py-14">
        <div className="mx-auto max-w-3xl">
          <button
            type="button"
            onClick={jumpToFormStep}
            className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 text-sm font-medium text-slate transition-colors hover:text-ink"
          >
            <ArrowLeftIcon className="size-4" aria-hidden="true" />
            Zurück zu den Eingaben
          </button>

          <h1 className="mt-4 font-display text-[length:var(--fs-fluid-h1)] leading-[var(--lh-heading)] text-ink">
            Angaben prüfen
          </h1>
          <p className="mt-1.5 text-sm text-slate">
            Bitte prüfen Sie alle Angaben sorgfältig. Über „Ändern“ passen Sie
            einzelne Bereiche direkt hier an, bevor Sie absenden.
          </p>

          <AntragStepper currentStep="pruefen" />

          <form onSubmit={handleFinalSubmit} noValidate className="mt-8 space-y-6">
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

            {reviewSections.map((section) => {
              const isEditing = editingSection === section.id
              return (
                <section
                  key={section.id}
                  aria-labelledby={`review-${section.id}`}
                  className="overflow-hidden rounded-lg border border-line bg-surface shadow-rest"
                >
                  <div className="flex items-center justify-between gap-4 border-b border-line px-6 py-4">
                    <h2
                      id={`review-${section.id}`}
                      className="text-base font-semibold text-ink"
                    >
                      {section.title}
                    </h2>
                    {isEditing ? (
                      <span className="rounded-full border border-emerald/40 bg-emerald-tint/50 px-2.5 py-0.5 text-xs font-semibold text-ink dark:bg-emerald-tint dark:text-emerald-tint-fg">
                        In Bearbeitung
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => openInlineEdit(section.id)}
                        className="cursor-pointer text-xs font-semibold text-emerald underline decoration-1 underline-offset-2 hover:no-underline"
                      >
                        Ändern
                        <span className="sr-only"> {section.title}</span>
                      </button>
                    )}
                  </div>

                  {isEditing ? (
                    <div className="bg-paper/60 p-6">
                      {section.id === "tarif" && (
                        <div className="space-y-5">
                          <div className="grid gap-3 sm:grid-cols-2">
                            {(Object.keys(TARIFE) as TarifName[]).map(
                              (name) => {
                                const selected = tarifDraft.tarifName === name
                                return (
                                  <button
                                    key={name}
                                    type="button"
                                    aria-pressed={selected}
                                    onClick={() =>
                                      setTarifDraft((prev) => ({
                                        ...prev,
                                        tarifName: name,
                                      }))
                                    }
                                    className={cn(
                                      "flex min-h-11 cursor-pointer items-center justify-between rounded-md border px-4 py-3 text-left transition-colors duration-150",
                                      selected
                                        ? "border-emerald bg-emerald-tint/55 dark:bg-emerald-tint dark:text-emerald-tint-fg"
                                        : "border-line bg-surface hover:border-line-strong"
                                    )}
                                  >
                                    <span
                                      className={cn(
                                        "text-sm font-semibold",
                                        selected
                                          ? "text-ink dark:text-emerald-tint-fg"
                                          : "text-ink"
                                      )}
                                    >
                                      {name}
                                    </span>
                                    <span
                                      className={cn(
                                        "font-mono text-xs tabular",
                                        selected
                                          ? "text-slate dark:text-emerald-tint-fg/90"
                                          : "text-slate"
                                      )}
                                    >
                                      ab{" "}
                                      {EUR_FORMATTER.format(
                                        TARIFE[name].Basis.monthlyEur
                                      )}
                                    </span>
                                  </button>
                                )
                              }
                            )}
                          </div>

                          <div>
                            <p className="text-sm font-medium text-ink">
                              Leistungsstufe
                            </p>
                            <div className="mt-2 grid gap-2.5 sm:grid-cols-3">
                              {VARIANTEN.map((variante) => {
                                const option =
                                  TARIFE[tarifDraft.tarifName][variante]
                                const active =
                                  tarifDraft.tarifvariante === variante
                                return (
                                  <button
                                    key={variante}
                                    type="button"
                                    aria-pressed={active}
                                    onClick={() =>
                                      setTarifDraft((prev) => ({
                                        ...prev,
                                        tarifvariante: variante,
                                      }))
                                    }
                                    className={cn(
                                      "flex min-h-11 cursor-pointer flex-col justify-between rounded-md border p-3.5 text-left transition-colors duration-150",
                                      active
                                        ? "border-emerald bg-emerald-tint/55 dark:bg-emerald-tint"
                                        : "border-line bg-surface hover:border-line-strong"
                                    )}
                                  >
                                    <div className="flex items-baseline justify-between gap-2">
                                      <span
                                        className={cn(
                                          "text-sm font-semibold",
                                          active
                                            ? "text-ink dark:text-emerald-tint-fg"
                                            : "text-ink"
                                        )}
                                      >
                                        {variante}
                                      </span>
                                      <span
                                        className={cn(
                                          "font-mono text-xs font-semibold tabular",
                                          active
                                            ? "text-emerald dark:text-emerald-tint-fg"
                                            : "text-emerald"
                                        )}
                                      >
                                        {EUR_FORMATTER.format(
                                          option.monthlyEur
                                        )}
                                      </span>
                                    </div>
                                    <span
                                      className={cn(
                                        "mt-1.5 text-xs leading-snug",
                                        active
                                          ? "text-slate dark:text-emerald-tint-fg/90"
                                          : "text-slate"
                                      )}
                                    >
                                      {option.scope}
                                    </span>
                                  </button>
                                )
                              })}
                            </div>
                          </div>

                          <div>
                            <p className="text-sm font-medium text-ink">
                              Zahlungsweise
                            </p>
                            <div className="mt-2 flex flex-wrap gap-2">
                              {ZAHLUNGSWEISEN.map((z) => {
                                const active =
                                  tarifDraft.zahlungsweise === z.value
                                return (
                                  <button
                                    key={z.value}
                                    type="button"
                                    aria-pressed={active}
                                    onClick={() =>
                                      setTarifDraft((prev) => ({
                                        ...prev,
                                        zahlungsweise: z.value,
                                      }))
                                    }
                                    className={cn(
                                      "min-h-11 cursor-pointer rounded-full border px-4 text-xs font-medium transition-colors lg:min-h-9",
                                      active
                                        ? "border-emerald bg-primary text-primary-foreground"
                                        : "border-line-strong bg-surface text-ink hover:bg-tint"
                                    )}
                                  >
                                    {z.label}
                                  </button>
                                )
                              })}
                            </div>
                          </div>
                        </div>
                      )}

                      {section.id === "person" && (
                        <div className="space-y-4">
                          <div className="grid gap-4 sm:grid-cols-2">
                            <FormField
                              id="edit-vorname"
                              label="Vorname"
                              required
                              error={inlineErrors.vorname}
                            >
                              {({ id, describedBy, invalid, className }) => (
                                <input
                                  id={id}
                                  type="text"
                                  autoComplete="given-name"
                                  required
                                  aria-required="true"
                                  aria-invalid={invalid || undefined}
                                  aria-describedby={describedBy}
                                  value={personDraft.vorname}
                                  onChange={(e) =>
                                    handleInlineFieldChange(
                                      "vorname",
                                      e.target.value,
                                      (val) =>
                                        setPersonDraft((p) => ({
                                          ...p,
                                          vorname: val,
                                        }))
                                    )
                                  }
                                  className={className}
                                />
                              )}
                            </FormField>

                            <FormField
                              id="edit-nachname"
                              label="Nachname"
                              required
                              error={inlineErrors.nachname}
                            >
                              {({ id, describedBy, invalid, className }) => (
                                <input
                                  id={id}
                                  type="text"
                                  autoComplete="family-name"
                                  required
                                  aria-required="true"
                                  aria-invalid={invalid || undefined}
                                  aria-describedby={describedBy}
                                  value={personDraft.nachname}
                                  onChange={(e) =>
                                    handleInlineFieldChange(
                                      "nachname",
                                      e.target.value,
                                      (val) =>
                                        setPersonDraft((p) => ({
                                          ...p,
                                          nachname: val,
                                        }))
                                    )
                                  }
                                  className={className}
                                />
                              )}
                            </FormField>

                            <FormField
                              id="edit-geburtsdatum"
                              label="Geburtsdatum"
                              required
                              error={inlineErrors.geburtsdatum}
                            >
                              {({ id, describedBy, invalid, className }) => (
                                <input
                                  id={id}
                                  type="date"
                                  autoComplete="bday"
                                  required
                                  aria-required="true"
                                  aria-invalid={invalid || undefined}
                                  aria-describedby={describedBy}
                                  value={personDraft.geburtsdatum}
                                  onChange={(e) =>
                                    handleInlineFieldChange(
                                      "geburtsdatum",
                                      e.target.value,
                                      (val) =>
                                        setPersonDraft((p) => ({
                                          ...p,
                                          geburtsdatum: val,
                                        }))
                                    )
                                  }
                                  className={cn(className, "font-mono tabular")}
                                />
                              )}
                            </FormField>

                            <FormField
                              id="edit-email"
                              label="E-Mail-Adresse"
                              required
                              error={inlineErrors.email}
                            >
                              {({ id, describedBy, invalid, className }) => (
                                <input
                                  id={id}
                                  type="email"
                                  autoComplete="email"
                                  required
                                  aria-required="true"
                                  aria-invalid={invalid || undefined}
                                  aria-describedby={describedBy}
                                  value={personDraft.email}
                                  onChange={(e) =>
                                    handleInlineFieldChange(
                                      "email",
                                      e.target.value,
                                      (val) =>
                                        setPersonDraft((p) => ({
                                          ...p,
                                          email: val,
                                        }))
                                    )
                                  }
                                  onBlur={(e) =>
                                    handleInlineFixedFormatBlur(
                                      "email",
                                      e.currentTarget.value
                                    )
                                  }
                                  className={className}
                                />
                              )}
                            </FormField>
                          </div>

                          <div className="grid gap-4 sm:grid-cols-12">
                            <div className="sm:col-span-8">
                              <FormField id="edit-strasse" label="Straße">
                                {({ id, describedBy, className }) => (
                                  <input
                                    id={id}
                                    type="text"
                                    autoComplete="address-line1"
                                    aria-describedby={describedBy}
                                    value={personDraft.strasse}
                                    onChange={(e) =>
                                      setPersonDraft((p) => ({
                                        ...p,
                                        strasse: e.target.value,
                                      }))
                                    }
                                    className={className}
                                  />
                                )}
                              </FormField>
                            </div>
                            <div className="sm:col-span-4">
                              <FormField
                                id="edit-hausnummer"
                                label="Hausnummer"
                              >
                                {({ id, describedBy, className }) => (
                                  <input
                                    id={id}
                                    type="text"
                                    aria-describedby={describedBy}
                                    value={personDraft.hausnummer}
                                    onChange={(e) =>
                                      setPersonDraft((p) => ({
                                        ...p,
                                        hausnummer: e.target.value,
                                      }))
                                    }
                                    className={className}
                                  />
                                )}
                              </FormField>
                            </div>
                            <div className="sm:col-span-4">
                              <FormField
                                id="edit-plz"
                                label="Postleitzahl"
                                error={inlineErrors.plz}
                              >
                                {({ id, describedBy, invalid, className }) => (
                                  <input
                                    id={id}
                                    type="text"
                                    inputMode="numeric"
                                    autoComplete="postal-code"
                                    aria-invalid={invalid || undefined}
                                    aria-describedby={describedBy}
                                    value={personDraft.plz}
                                    onChange={(e) =>
                                      handleInlineFieldChange(
                                        "plz",
                                        e.target.value,
                                        (val) =>
                                          setPersonDraft((p) => ({
                                            ...p,
                                            plz: val,
                                          }))
                                      )
                                    }
                                    onBlur={(e) =>
                                      handleInlineFixedFormatBlur(
                                        "plz",
                                        e.currentTarget.value
                                      )
                                    }
                                    className={cn(
                                      className,
                                      "font-mono tabular"
                                    )}
                                  />
                                )}
                              </FormField>
                            </div>
                            <div className="sm:col-span-8">
                              <FormField id="edit-ort" label="Ort">
                                {({ id, describedBy, className }) => (
                                  <input
                                    id={id}
                                    type="text"
                                    autoComplete="address-level2"
                                    aria-describedby={describedBy}
                                    value={personDraft.ort}
                                    onChange={(e) =>
                                      setPersonDraft((p) => ({
                                        ...p,
                                        ort: e.target.value,
                                      }))
                                    }
                                    className={className}
                                  />
                                )}
                              </FormField>
                            </div>
                          </div>

                          <div className="grid gap-4 sm:grid-cols-2">
                            <FormField
                              id="edit-berufsgruppe"
                              label="Berufsgruppe"
                            >
                              {({ id, describedBy, className }) => (
                                <input
                                  id={id}
                                  type="text"
                                  aria-describedby={describedBy}
                                  value={personDraft.berufsgruppe}
                                  onChange={(e) =>
                                    setPersonDraft((p) => ({
                                      ...p,
                                      berufsgruppe: e.target.value,
                                    }))
                                  }
                                  className={className}
                                />
                              )}
                            </FormField>
                            <FormField
                              id="edit-iban"
                              label="IBAN"
                              error={inlineErrors.iban}
                            >
                              {({ id, describedBy, invalid, className }) => (
                                <input
                                  id={id}
                                  type="text"
                                  aria-invalid={invalid || undefined}
                                  aria-describedby={describedBy}
                                  value={personDraft.iban}
                                  onChange={(e) =>
                                    handleInlineFieldChange(
                                      "iban",
                                      e.target.value,
                                      (val) =>
                                        setPersonDraft((p) => ({
                                          ...p,
                                          iban: val,
                                        }))
                                    )
                                  }
                                  onBlur={(e) =>
                                    handleInlineFixedFormatBlur(
                                      "iban",
                                      e.currentTarget.value
                                    )
                                  }
                                  className={cn(className, "font-mono")}
                                />
                              )}
                            </FormField>
                          </div>
                        </div>
                      )}

                      {section.id === "gesundheit" && (
                        <div className="space-y-4">
                          <div className="grid gap-4 sm:grid-cols-2">
                            <FormField
                              id="edit-koerpergroesseCm"
                              label="Körpergröße in cm"
                              required
                              error={inlineErrors.koerpergroesseCm}
                            >
                              {({ id, describedBy, invalid, className }) => (
                                <input
                                  id={id}
                                  type="number"
                                  inputMode="numeric"
                                  min={50}
                                  max={250}
                                  required
                                  aria-required="true"
                                  aria-invalid={invalid || undefined}
                                  aria-describedby={describedBy}
                                  value={gesundheitDraft.koerpergroesseCm}
                                  onChange={(e) =>
                                    handleInlineFieldChange(
                                      "koerpergroesseCm",
                                      e.target.value,
                                      (val) =>
                                        setGesundheitDraft((g) => ({
                                          ...g,
                                          koerpergroesseCm: val,
                                        }))
                                    )
                                  }
                                  className={cn(
                                    className,
                                    "font-mono tabular"
                                  )}
                                />
                              )}
                            </FormField>

                            <FormField
                              id="edit-gewichtKg"
                              label="Gewicht in kg"
                              required
                              error={inlineErrors.gewichtKg}
                            >
                              {({ id, describedBy, invalid, className }) => (
                                <input
                                  id={id}
                                  type="number"
                                  inputMode="decimal"
                                  min={20}
                                  max={300}
                                  step="0.5"
                                  required
                                  aria-required="true"
                                  aria-invalid={invalid || undefined}
                                  aria-describedby={describedBy}
                                  value={gesundheitDraft.gewichtKg}
                                  onChange={(e) =>
                                    handleInlineFieldChange(
                                      "gewichtKg",
                                      e.target.value,
                                      (val) =>
                                        setGesundheitDraft((g) => ({
                                          ...g,
                                          gewichtKg: val,
                                        }))
                                    )
                                  }
                                  className={cn(
                                    className,
                                    "font-mono tabular"
                                  )}
                                />
                              )}
                            </FormField>
                          </div>

                          <div className="grid gap-3 sm:grid-cols-2">
                            <label
                              htmlFor="edit-raucher-checkbox"
                              className="flex min-h-11 cursor-pointer items-center justify-between rounded-md border border-[var(--border-control)] bg-surface px-4 py-2.5 text-sm text-ink"
                            >
                              <span>Raucher</span>
                              <input
                                id="edit-raucher-checkbox"
                                type="checkbox"
                                checked={gesundheitDraft.raucher}
                                onChange={(e) =>
                                  setGesundheitDraft((g) => ({
                                    ...g,
                                    raucher: e.target.checked,
                                  }))
                                }
                                className="size-4 accent-[var(--accent-primary)]"
                              />
                            </label>

                            <label
                              htmlFor="edit-vorerkrankungen-checkbox"
                              className="flex min-h-11 cursor-pointer items-center justify-between rounded-md border border-[var(--border-control)] bg-surface px-4 py-2.5 text-sm text-ink"
                            >
                              <span>Vorerkrankungen vorhanden</span>
                              <input
                                id="edit-vorerkrankungen-checkbox"
                                type="checkbox"
                                checked={gesundheitDraft.vorerkrankungen}
                                onChange={(e) =>
                                  setGesundheitDraft((g) => ({
                                    ...g,
                                    vorerkrankungen: e.target.checked,
                                  }))
                                }
                                className="size-4 accent-[var(--accent-primary)]"
                              />
                            </label>
                          </div>

                          {gesundheitDraft.vorerkrankungen && (
                            <FormField
                              id="edit-vorerkrankungenDetails"
                              label="Details zu Vorerkrankungen"
                            >
                              {({ id, describedBy, className }) => (
                                <textarea
                                  id={id}
                                  rows={3}
                                  aria-describedby={describedBy}
                                  value={
                                    gesundheitDraft.vorerkrankungenDetails
                                  }
                                  onChange={(e) =>
                                    setGesundheitDraft((g) => ({
                                      ...g,
                                      vorerkrankungenDetails: e.target.value,
                                    }))
                                  }
                                  className={cn(className, "min-h-20")}
                                />
                              )}
                            </FormField>
                          )}
                        </div>
                      )}

                      <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-line pt-4">
                        <Button
                          type="button"
                          variant="default"
                          size="sm"
                          onClick={() => applyInlineEdit(section.id)}
                        >
                          Änderungen übernehmen
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={cancelInlineEdit}
                        >
                          Abbrechen
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <dl className="divide-y divide-line px-6 text-sm">
                      {section.rows.map((row) => {
                        const isEmpty = row.value === "Nicht angegeben"
                        return (
                          <div
                            key={row.id}
                            className="grid items-baseline gap-2 py-3.5 sm:grid-cols-12 sm:gap-4"
                          >
                            <dt className="text-xs font-medium text-slate sm:col-span-4">
                              {row.label}
                            </dt>
                            <dd
                              className={cn(
                                "sm:col-span-6",
                                isEmpty ? "text-slate" : "font-medium text-ink"
                              )}
                            >
                              {row.value}
                            </dd>
                            <dd className="sm:col-span-2 sm:text-right">
                              <button
                                type="button"
                                onClick={() =>
                                  openInlineEdit(section.id, row.targetFieldId)
                                }
                                className="cursor-pointer text-xs font-semibold text-emerald underline decoration-1 underline-offset-2 hover:no-underline"
                              >
                                {isEmpty ? "Angeben" : "Ändern"}
                                <span className="sr-only"> {row.label}</span>
                              </button>
                            </dd>
                          </div>
                        )
                      })}
                    </dl>
                  )}
                  {section.id === "tarif" && !isEditing && (
                    <p className="border-t border-line bg-paper/60 px-6 py-3.5 text-xs leading-relaxed text-slate">
                      <span className="font-semibold text-ink">
                        Vertragslaufzeit:
                      </span>{" "}
                      {VERTRAGSLAUFZEIT_HINWEIS}
                    </p>
                  )}
                </section>
              )
            })}

            <fieldset className="rounded-lg border border-line bg-surface p-6 shadow-rest">
              <legend className="px-1 text-sm font-semibold text-ink">
                Erklärung
              </legend>
              <label
                htmlFor="antrag-erklaerung"
                className="mt-2 flex cursor-pointer items-start gap-3 text-sm leading-relaxed text-ink"
              >
                <input
                  id="antrag-erklaerung"
                  type="checkbox"
                  checked={declarationAccepted}
                  onChange={(event) => {
                    setDeclarationAccepted(event.target.checked)
                    if (event.target.checked) {
                      setDeclarationError(null)
                    }
                  }}
                  aria-invalid={declarationError ? true : undefined}
                  aria-describedby={
                    declarationError ? "antrag-erklaerung-error" : undefined
                  }
                  className="mt-1 size-4 shrink-0 accent-[var(--accent-primary)]"
                />
                <span>
                  Ich bestätige, dass meine Angaben vollständig und
                  wahrheitsgemäß sind und beantrage den ausgewählten
                  Versicherungsschutz bei der Secure4You AG.
                </span>
              </label>

              {declarationError && (
                <p
                  id="antrag-erklaerung-error"
                  className="mt-3 flex items-start gap-1.5 text-xs font-medium text-risk-red"
                >
                  <CircleXIcon
                    className="mt-0.5 size-4 shrink-0 text-[var(--status-danger)]"
                    aria-hidden="true"
                  />
                  <span>{declarationError}</span>
                </p>
              )}
            </fieldset>

            <div className="flex flex-wrap items-center gap-3">
              <Button
                type="submit"
                variant="spot"
                size="lg"
                aria-busy={isSubmitting}
                onClick={(event) => {
                  if (isSubmitting) event.preventDefault()
                }}
              >
                {isSubmitting
                  ? "Antrag wird übermittelt"
                  : "Antrag verbindlich absenden"}
                <ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
              </Button>
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={jumpToFormStep}
              >
                Zum gesamten Formular
              </Button>
            </div>
          </form>
        </div>
      </div>
    )
  }

  return (
    <div className="wrap py-10 md:py-14">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
        <div>
          <h1 className="font-display text-[length:var(--fs-fluid-h1)] leading-[var(--lh-heading)] text-ink">
            Gesundheitstarif beantragen
          </h1>
          <p className="mt-1.5 text-sm text-slate">
            Wählen Sie Ihren Tarif, ergänzen Sie Ihre Daten und prüfen Sie
            alles vor dem Absenden.
          </p>
        </div>
        <div className="flex items-center gap-2">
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

      <p className="mt-6 text-xs text-slate">
        Felder mit{" "}
        <span className="font-semibold text-[var(--status-danger)]">*</span>{" "}
        sind Pflichtfelder.
      </p>

      <ErrorSummary
        errors={summaryErrors}
        focusSignal={errorFocusSignal}
        className="mt-4"
      />

      <form
        onSubmit={handleContinueToReview}
        noValidate
        className="mt-6 grid items-start gap-8 lg:grid-cols-12"
      >
        <div className="divide-y divide-line overflow-hidden rounded-lg border border-line bg-surface shadow-rest lg:col-span-8">
          {/* Abschnitt 1: Tarif und Zahlungsweise */}
          <section className="p-6">
            <h2 className="text-base font-semibold text-ink">
              Tarif und Zahlungsweise
            </h2>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {(Object.keys(TARIFE) as TarifName[]).map((name) => {
                const selected = tarifName === name
                return (
                  <button
                    key={name}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setTarifName(name)}
                    className={cn(
                      "flex min-h-11 cursor-pointer items-center justify-between rounded-md border px-4 py-3 text-left transition-colors duration-150",
                      selected
                        ? "border-emerald bg-emerald-tint/55 dark:bg-emerald-tint dark:text-emerald-tint-fg"
                        : "border-line bg-paper hover:border-line-strong"
                    )}
                  >
                    <span
                      className={cn(
                        "text-sm font-semibold",
                        selected ? "text-ink dark:text-emerald-tint-fg" : "text-ink"
                      )}
                    >
                      {name}
                    </span>
                    <span
                      className={cn(
                        "font-mono text-xs tabular",
                        selected
                          ? "text-slate dark:text-emerald-tint-fg/90"
                          : "text-slate"
                      )}
                    >
                      ab {EUR_FORMATTER.format(TARIFE[name].Basis.monthlyEur)}
                    </span>
                  </button>
                )
              })}
            </div>

            <div className="mt-5">
              <p className="text-sm font-medium text-ink">Leistungsstufe</p>
              <div className="mt-2 grid gap-2.5 sm:grid-cols-3">
                {VARIANTEN.map((variante) => {
                  const option = TARIFE[tarifName][variante]
                  const active = tarifvariante === variante
                  return (
                    <button
                      key={variante}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setTarifvariante(variante)}
                      className={cn(
                        "flex min-h-11 cursor-pointer flex-col justify-between rounded-md border p-3.5 text-left transition-colors duration-150",
                        active
                          ? "border-emerald bg-emerald-tint/55 dark:bg-emerald-tint"
                          : "border-line bg-paper hover:border-line-strong"
                      )}
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span
                          className={cn(
                            "text-sm font-semibold",
                            active
                              ? "text-ink dark:text-emerald-tint-fg"
                              : "text-ink"
                          )}
                        >
                          {variante}
                        </span>
                        <span
                          className={cn(
                            "font-mono text-xs font-semibold tabular",
                            active
                              ? "text-emerald dark:text-emerald-tint-fg"
                              : "text-emerald"
                          )}
                        >
                          {EUR_FORMATTER.format(option.monthlyEur)}
                        </span>
                      </div>
                      <span
                        className={cn(
                          "mt-1.5 text-xs leading-snug",
                          active
                            ? "text-slate dark:text-emerald-tint-fg/90"
                            : "text-slate"
                        )}
                      >
                        {option.scope}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="mt-5">
              <p className="text-sm font-medium text-ink">Zahlungsweise</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {ZAHLUNGSWEISEN.map((z) => {
                  const active = zahlungsweise === z.value
                  return (
                    <button
                      key={z.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setZahlungsweise(z.value)}
                      className={cn(
                        "min-h-11 cursor-pointer rounded-full border px-4 text-xs font-medium transition-colors lg:min-h-9",
                        active
                          ? "border-emerald bg-primary text-primary-foreground"
                          : "border-line-strong bg-surface text-ink hover:bg-tint"
                      )}
                    >
                      {z.label}
                    </button>
                  )
                })}
              </div>
            </div>

            <p className="mt-5 rounded-md border border-line bg-paper px-3.5 py-2.5 text-xs leading-relaxed text-slate">
              <span className="font-semibold text-ink">Vertragslaufzeit:</span>{" "}
              {VERTRAGSLAUFZEIT_HINWEIS}
            </p>
          </section>

          {/* Abschnitt 2: Angaben zur versicherten Person */}
          <section className="p-6">
            <h2 className="text-base font-semibold text-ink">
              Angaben zur versicherten Person
            </h2>

            {/* Schnellstart: Bonitätsnachweis (PDF) ganz oben */}
            <div className="mt-4 rounded-lg border border-line bg-paper p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-ink">
                    Schnellstart: Bonitätsnachweis (PDF) hochladen
                  </h3>
                  <p className="mt-0.5 text-xs text-slate">
                    Laden Sie Ihre Bonitäts- bzw. Selbstauskunft als PDF (max.
                    5 MB) hoch. Name, Geburtsdatum und Anschrift werden direkt
                    in die Felder übernommen; Bonitätswerte bleiben
                    schreibgeschützt.
                  </p>
                </div>
                {schufaResult && (
                  <button
                    type="button"
                    onClick={clearSchufaUpload}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-line-strong bg-surface px-3 py-1 text-xs font-medium text-slate transition-colors hover:bg-tint hover:text-ink"
                  >
                    <XIcon className="size-3.5" aria-hidden="true" />
                    Dokument entfernen
                  </button>
                )}
              </div>

              <div className="mt-3">
                <label
                  htmlFor="schufa-upload-input"
                  className={cn(
                    "flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed border-line-strong bg-surface px-4 py-4 text-center transition-colors hover:border-emerald/60 hover:bg-tint/50",
                    schufaUploading && "pointer-events-none opacity-65"
                  )}
                >
                  <UploadIcon
                    className="size-5 text-emerald"
                    aria-hidden="true"
                  />
                  <span className="text-sm font-medium text-ink">
                    {schufaUploading
                      ? "Bonitätsnachweis wird analysiert…"
                      : schufaResult
                        ? "Anderen Bonitätsnachweis (PDF) auswählen"
                        : "Bonitätsnachweis als PDF hier auswählen und automatisch auslesen"}
                  </span>
                  <span className="text-xs text-slate">
                    Format: PDF, maximale Dateigröße 5 MB
                  </span>
                  <input
                    ref={schufaFileInputRef}
                    id="schufa-upload-input"
                    type="file"
                    accept="application/pdf,.pdf"
                    disabled={schufaUploading}
                    onChange={(e) => void handleSchufaFileChange(e)}
                    className="sr-only"
                  />
                </label>
                <p className="mt-2.5 flex items-start gap-1.5 text-[0.6875rem] leading-relaxed text-slate">
                  <LockIcon
                    className="mt-0.5 size-3 shrink-0 text-emerald"
                    aria-hidden="true"
                  />
                  <span>
                    Datenminimierung (DSGVO): Ihr PDF wird ausschließlich zur
                    Auslesung der Antragsdaten im Arbeitsspeicher verarbeitet
                    und nicht dauerhaft gespeichert. Bei Abweichungen oder
                    Korrekturwünschen erfolgt immer eine menschliche Prüfung.
                  </span>
                </p>
              </div>

              {schufaUploadError && (
                <div
                  role="alert"
                  className="mt-3 flex items-start gap-2.5 rounded-md border border-[var(--status-danger)] bg-risk-red-tint/60 p-3 text-xs text-ink"
                >
                  <AlertCircleIcon
                    className="mt-0.5 size-4 shrink-0 text-[var(--status-danger)]"
                    aria-hidden="true"
                  />
                  <span>{schufaUploadError}</span>
                </div>
              )}

              {schufaResult && autoFilledFields.length > 0 && (
                <div className="mt-3 flex items-start gap-2 rounded-md border border-emerald/30 bg-emerald-tint/45 px-3 py-2 text-xs text-ink">
                  <CheckCircle2Icon
                    className="mt-0.5 size-3.5 shrink-0 text-emerald"
                    aria-hidden="true"
                  />
                  <span>
                    Automatisch in die Eingabefelder übernommen (frei
                    bearbeitbar):{" "}
                    <span className="font-medium">
                      {autoFilledFields.join(", ")}
                    </span>
                    .
                  </span>
                </div>
              )}

              {schufaResult && identityCheck.hasMismatch && (
                <div
                  role="status"
                  className="mt-3 flex items-start gap-2.5 rounded-md border border-line-strong bg-risk-amber-tint/70 p-3 text-xs text-ink"
                >
                  <AlertCircleIcon
                    className="mt-0.5 size-4 shrink-0 text-ink"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="font-semibold text-ink">
                      Die geänderten Personendaten weichen vom hochgeladenen
                      Nachweis ab – Ihr Antrag wird daher automatisch manuell
                      geprüft.
                    </p>
                    {identityCheck.reasons.length > 0 && (
                      <ul className="mt-1 space-y-0.5 text-slate">
                        {identityCheck.reasons.map((reason, idx) => (
                          <li key={idx}>• {reason}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              )}

              {schufaResult &&
                (() => {
                  const scoreMeta = getSchufaScoreBadge(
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
                            <LockIcon
                              className="size-3"
                              aria-hidden="true"
                            />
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
                                  ({formatBirthDateDE(schufaResult.geburtsdatum)})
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
                                {schufaResult.bonitaetsScoreBasis != null &&
                                schufaResult.bonitaetsScoreBasis !==
                                  schufaResult.bonitaetsScore
                                  ? ` (${schufaResult.bonitaetsScoreBasis.toFixed(1).replace(".", ",")} %)`
                                  : ""}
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

                        {schufaResult.hinweise.length > 0 && (
                          <ul className="mt-3 space-y-1 border-t border-line pt-3 text-xs text-slate">
                            {schufaResult.hinweise.map((hinweis, idx) => (
                              <li key={idx}>• {hinweis}</li>
                            ))}
                          </ul>
                        )}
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
                            hint="Beschreiben Sie kurz, welche Angabe falsch ausgelesen wurde. Bei einem Korrekturwunsch prüft ein Mitarbeiter Ihren Antrag manuell."
                          >
                            {({ id, describedBy, className }) => (
                              <textarea
                                id={id}
                                rows={3}
                                aria-describedby={describedBy}
                                placeholder="z. B. Mein Basisscore liegt laut aktuellem Schreiben bei 94 %, oder der Nachname wurde verwechselt..."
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
                    name="vorname"
                    type="text"
                    autoComplete="given-name"
                    required
                    aria-required="true"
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
                    name="nachname"
                    type="text"
                    autoComplete="family-name"
                    required
                    aria-required="true"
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
                    name="geburtsdatum"
                    type="date"
                    autoComplete="bday"
                    required
                    aria-required="true"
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
                hint="Für die Bestätigung und Rückfragen zum Antrag."
                error={fieldErrors.email}
              >
                {({ id, describedBy, invalid, className }) => (
                  <input
                    id={id}
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="name@beispiel.de"
                    required
                    aria-required="true"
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
                  {({ id, describedBy, className }) => (
                    <input
                      id={id}
                      name="strasse"
                      type="text"
                      autoComplete="address-line1"
                      aria-describedby={describedBy}
                      value={strasse}
                      onChange={(e) => setStrasse(e.target.value)}
                      className={className}
                    />
                  )}
                </FormField>
              </div>

              <div className="sm:col-span-4">
                <FormField id="hausnummer" label="Hausnummer">
                  {({ id, describedBy, className }) => (
                    <input
                      id={id}
                      name="hausnummer"
                      type="text"
                      aria-describedby={describedBy}
                      value={hausnummer}
                      onChange={(e) => setHausnummer(e.target.value)}
                      className={className}
                    />
                  )}
                </FormField>
              </div>

              <div className="sm:col-span-4">
                <FormField
                  id="plz"
                  label="Postleitzahl"
                  hint="5 Ziffern, z. B. 50678"
                  error={fieldErrors.plz}
                >
                  {({ id, describedBy, invalid, className }) => (
                    <input
                      id={id}
                      name="plz"
                      type="text"
                      inputMode="numeric"
                      autoComplete="postal-code"
                      aria-invalid={invalid || undefined}
                      aria-describedby={describedBy}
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
                  {({ id, describedBy, className }) => (
                    <input
                      id={id}
                      name="ort"
                      type="text"
                      autoComplete="address-level2"
                      aria-describedby={describedBy}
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
                {({ id, describedBy, className }) => (
                  <input
                    id={id}
                    name="berufsgruppe"
                    type="text"
                    aria-describedby={describedBy}
                    value={berufsgruppe}
                    onChange={(e) => setBerufsgruppe(e.target.value)}
                    className={className}
                  />
                )}
              </FormField>

              <FormField
                id="iban"
                label="IBAN"
                hint="Für das SEPA-Lastschriftmandat, z. B. DE89 3704 0044 0532 0130 00"
                error={fieldErrors.iban}
              >
                {({ id, describedBy, invalid, className }) => (
                  <input
                    id={id}
                    name="iban"
                    type="text"
                    aria-invalid={invalid || undefined}
                    aria-describedby={describedBy}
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

          {/* Abschnitt 3: Gesundheitsangaben */}
          <section className="p-6">
            <h2 className="text-base font-semibold text-ink">
              Gesundheitsangaben
            </h2>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <FormField
                id="koerpergroesseCm"
                label="Körpergröße in cm"
                required
                hint="Gültiger Bereich: 50 bis 250 cm"
                error={fieldErrors.koerpergroesseCm}
              >
                {({ id, describedBy, invalid, className }) => (
                  <input
                    id={id}
                    name="koerpergroesseCm"
                    type="number"
                    inputMode="numeric"
                    min={50}
                    max={250}
                    required
                    aria-required="true"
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
                label="Gewicht in kg"
                required
                hint="Gültiger Bereich: 20 bis 300 kg"
                error={fieldErrors.gewichtKg}
              >
                {({ id, describedBy, invalid, className }) => (
                  <input
                    id={id}
                    name="gewichtKg"
                    type="number"
                    inputMode="decimal"
                    min={20}
                    max={300}
                    step="0.5"
                    required
                    aria-required="true"
                    aria-invalid={invalid || undefined}
                    aria-describedby={describedBy}
                    value={gewichtKg}
                    onChange={(e) =>
                      handleFieldChange(
                        "gewichtKg",
                        e.target.value,
                        setGewichtKg
                      )
                    }
                    className={cn(className, "font-mono tabular")}
                  />
                )}
              </FormField>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <label
                htmlFor="raucher-checkbox"
                className="flex min-h-11 cursor-pointer items-center justify-between rounded-md border border-[var(--border-control)] bg-paper px-4 py-2.5 text-sm text-ink"
              >
                <span>Raucher</span>
                <input
                  id="raucher-checkbox"
                  type="checkbox"
                  checked={raucher}
                  onChange={(e) => setRaucher(e.target.checked)}
                  className="size-4 accent-[var(--accent-primary)]"
                />
              </label>

              <label
                htmlFor="vorerkrankungen-checkbox"
                className="flex min-h-11 cursor-pointer items-center justify-between rounded-md border border-[var(--border-control)] bg-paper px-4 py-2.5 text-sm text-ink"
              >
                <span>Vorerkrankungen vorhanden</span>
                <input
                  id="vorerkrankungen-checkbox"
                  type="checkbox"
                  checked={vorerkrankungen}
                  onChange={(e) => setVorerkrankungen(e.target.checked)}
                  className="size-4 accent-[var(--accent-primary)]"
                />
              </label>
            </div>

            {vorerkrankungen && (
              <div className="mt-4">
                <FormField
                  id="vorerkrankungenDetails"
                  label="Details zu Vorerkrankungen"
                  hint="Nennen Sie kurz Art und Zeitraum der Vorerkrankungen."
                >
                  {({ id, describedBy, className }) => (
                    <textarea
                      id={id}
                      rows={3}
                      aria-describedby={describedBy}
                      value={vorerkrankungenDetails}
                      onChange={(e) =>
                        setVorerkrankungenDetails(e.target.value)
                      }
                      className={cn(className, "min-h-20")}
                    />
                  )}
                </FormField>
              </div>
            )}
          </section>
        </div>

        {/* Rechte Spalte: Zusammenfassung & Weiter zu Angaben pruefen */}
        <aside className="lg:sticky lg:top-22 lg:col-span-4">
          <div className="overflow-hidden rounded-lg border border-line bg-surface shadow-rest">
            <div className="brand-bar h-[3px] w-full" aria-hidden="true" />
            <div className="p-6">
              <h2 className="text-base font-semibold text-ink">Ihre Auswahl</h2>

              <dl className="mt-4 divide-y divide-line border-y border-line text-sm">
                <div className="flex items-baseline justify-between gap-3 py-3">
                  <dt className="text-xs text-slate">Tarif</dt>
                  <dd className="font-semibold text-ink">{tarifName}</dd>
                </div>
                <div className="flex items-baseline justify-between gap-3 py-3">
                  <dt className="text-xs text-slate">Leistungsstufe</dt>
                  <dd className="font-medium text-ink">{tarifvariante}</dd>
                </div>
                <div className="flex items-baseline justify-between gap-3 py-3">
                  <dt className="text-xs text-slate">Deckungssumme</dt>
                  <dd className="font-mono text-xs font-semibold tabular text-ink">
                    {EUR_INTEGER_FORMATTER.format(selectedOption.coverageEur)}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-3 py-3">
                  <dt className="text-xs text-slate">Zahlungsweise</dt>
                  <dd className="text-ink">{selectedZahlung.label}</dd>
                </div>
                <div className="flex items-baseline justify-between gap-3 py-3">
                  <dt className="text-xs text-slate">Beitrag</dt>
                  <dd className="font-mono text-sm font-semibold tabular text-emerald">
                    {EUR_FORMATTER.format(intervalEur)} /{" "}
                    {selectedZahlung.unitLabel}
                  </dd>
                </div>
              </dl>

              <p className="mt-3 text-xs leading-relaxed text-slate">
                {selectedOption.scope}
              </p>

              <Button
                type="submit"
                variant="spot"
                size="lg"
                className="mt-5 w-full"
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
  const initialTarif = parseInitialTarif(searchParams.get("tarif"))
  return <AntragForm key={initialTarif} initialTarif={initialTarif} />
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
