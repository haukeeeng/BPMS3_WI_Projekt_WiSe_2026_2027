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
} from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  ErrorSummary,
  FormField,
  focusControl,
  type ErrorSummaryItem,
} from "@/components/ui/form-field"
import {
  BACKEND_SLOTS,
  DEMO_CUSTOMER,
  RECENT_INSTANCES_STORAGE_KEY,
} from "@/lib/backend-slots"
import { cn } from "@/lib/utils"

type TarifName = "Zahnzusatz" | "Pflegezusatz"
type TarifVariante = "Basis" | "Komfort" | "Premium"
type Zahlungsweise = "MONATLICH" | "VIERTELJAEHRLICH" | "JAEHRLICH"
type AntragStep = "eingaben" | "pruefen" | "bestaetigung"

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

function rememberRecentInstance(instanceKey: number) {
  try {
    const raw = window.localStorage.getItem(RECENT_INSTANCES_STORAGE_KEY)
    const parsed = raw ? (JSON.parse(raw) as unknown) : []
    const existing = Array.isArray(parsed)
      ? parsed.filter((entry): entry is number => typeof entry === "number")
      : []
    const next = [instanceKey, ...existing.filter((k) => k !== instanceKey)].slice(
      0,
      20
    )
    window.localStorage.setItem(
      RECENT_INSTANCES_STORAGE_KEY,
      JSON.stringify(next)
    )
  } catch {
    // localStorage kann im privaten Modus deaktiviert sein
  }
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

  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<FieldKey, string>>
  >({})
  const [errorFocusSignal, setErrorFocusSignal] = useState<number>(0)

  const [declarationAccepted, setDeclarationAccepted] = useState<boolean>(false)
  const [declarationError, setDeclarationError] = useState<string | null>(null)
  const [reviewFocusSignal, setReviewFocusSignal] = useState<number>(0)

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
    setFieldErrors({})
    setDeclarationAccepted(false)
    setDeclarationError(null)
    setSubmitError(null)
  }

  function startNewApplication() {
    setStep("eingaben")
    setSubmittedInstanceKey(null)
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

    setSubmitError(null)
    setDeclarationError(null)
    setStep("pruefen")
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  function jumpToField(targetId?: string) {
    setStep("eingaben")
    setSubmitError(null)
    if (targetId) {
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          focusControl(targetId)
        })
      })
    } else {
      window.scrollTo({ top: 0, behavior: "smooth" })
    }
  }

  async function handleFinalSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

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

      rememberRecentInstance(instanceKey)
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

  if (step === "pruefen") {
    const addressSummary = formatAddress(strasse, hausnummer, plz, ort)
    const reviewSections = [
      {
        id: "tarif",
        title: "Tarif und Zahlungsweise",
        rows: [
          {
            id: "tarifName",
            label: "Tarif",
            value: tarifName,
            targetFieldId: undefined,
          },
          {
            id: "tarifvariante",
            label: "Leistungsstufe",
            value: `${tarifvariante} (${selectedOption.scope})`,
            targetFieldId: undefined,
          },
          {
            id: "deckungssumme",
            label: "Deckungssumme",
            value: EUR_INTEGER_FORMATTER.format(selectedOption.coverageEur),
            targetFieldId: undefined,
          },
          {
            id: "zahlungsweise",
            label: "Zahlungsweise",
            value: selectedZahlung.label,
            targetFieldId: undefined,
          },
          {
            id: "beitrag",
            label: "Beitrag",
            value: `${EUR_FORMATTER.format(intervalEur)} / ${selectedZahlung.unitLabel}`,
            targetFieldId: undefined,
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
        ],
      },
    ]

    return (
      <div className="wrap py-10 md:py-14">
        <div className="mx-auto max-w-3xl">
          <button
            type="button"
            onClick={() => jumpToField()}
            className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 text-sm font-medium text-slate transition-colors hover:text-ink"
          >
            <ArrowLeftIcon className="size-4" aria-hidden="true" />
            Zurück zu den Eingaben
          </button>

          <h1 className="mt-4 font-display text-[length:var(--fs-fluid-h1)] leading-[var(--lh-heading)] text-ink">
            Angaben prüfen
          </h1>
          <p className="mt-1.5 text-sm text-slate">
            Bitte prüfen Sie alle Angaben sorgfältig, bevor Sie Ihren Antrag
            verbindlich an die Secure4You AG absenden.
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

            {reviewSections.map((section) => (
              <section
                key={section.id}
                aria-labelledby={`review-${section.id}`}
                className="overflow-hidden rounded-lg border border-line bg-surface shadow-rest"
              >
                <div className="flex items-center justify-between border-b border-line px-6 py-4">
                  <h2
                    id={`review-${section.id}`}
                    className="text-base font-semibold text-ink"
                  >
                    {section.title}
                  </h2>
                </div>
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
                            onClick={() => jumpToField(row.targetFieldId)}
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
              </section>
            ))}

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
                onClick={() => jumpToField()}
              >
                Angaben korrigieren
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
          </section>

          {/* Abschnitt 2: Angaben zur versicherten Person */}
          <section className="p-6">
            <h2 className="text-base font-semibold text-ink">
              Angaben zur versicherten Person
            </h2>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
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
