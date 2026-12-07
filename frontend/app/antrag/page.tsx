"use client"

import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { Suspense, useState } from "react"
import {
  AlertCircleIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  CarFrontIcon,
  CheckCircle2Icon,
  CheckIcon,
  FileCode2Icon,
  HeartPulseIcon,
  HomeIcon,
  SendIcon,
} from "lucide-react"
import { toast } from "sonner"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { BACKEND_SLOTS, CAMUNDA_SLOTS, DEMO_CUSTOMER } from "@/lib/backend-slots"
import { cn } from "@/lib/utils"

const STEPS = [
  {
    nr: 1,
    title: "Sparte & Tarif",
    subtitle: "Risikosparte und Tarifstufe wählen",
    formKey: "camunda-form:sparte-tarif-v1",
  },
  {
    nr: 2,
    title: "Persönliche Daten",
    subtitle: "Antragsteller & Risiko-Merkmale",
    formKey: "camunda-form:antragsteller-daten-v1",
  },
  {
    nr: 3,
    title: "Prüfung & Abschluss",
    subtitle: "Zusammenfassung & Prozessstart",
    formKey: "camunda-form:antrag-abschluss-v1",
  },
] as const

const SPARTEN_CONFIG = {
  sach: {
    id: "sach",
    backendName: "Sach",
    label: "Sach & Hausrat",
    icon: HomeIcon,
    startingPrice: "ab 12,90 € / Monat",
    tariffs: [
      {
        name: "Basis",
        monthlyPrice: "12,90 € / Monat",
        highlights: [
          "Hausrat bis 50.000 € pauschal versichert",
          "Privathaftpflicht bis 25 Mio. € inklusive",
          "Überspannungsschutz durch Blitzschlag",
        ],
      },
      {
        name: "Komfort",
        monthlyPrice: "18,40 € / Monat",
        highlights: [
          "Hausrat bis 75.000 € inklusive Glasbruch",
          "Privathaftpflicht bis 50 Mio. € Pauschaldeckung",
          "Fahrraddiebstahl bis 2.500 € rund um die Uhr",
        ],
      },
      {
        name: "Premium",
        monthlyPrice: "24,80 € / Monat",
        highlights: [
          "Allgefahrendeckung ohne feste Summengrenze",
          "Elementarschäden und grobe Fahrlässigkeit inklusive",
          "Best-Leistungs-Garantie im Schadenfall",
        ],
      },
    ],
    formKey: "camunda-form:sach-risiko-v1",
    placeholderFields: [
      { label: "Wohnfläche in m²", key: "wohnflaecheQm", type: "Zahl (m²)", sample: "94 m²" },
      { label: "Postleitzahl & Risikoort", key: "plzOrt", type: "Text", sample: "50678 Köln" },
      { label: "Deckungssumme Hausrat", key: "deckungssummeEur", type: "Betrag (€)", sample: "75.000 €" },
      { label: "Vorschäden letzte 5 Jahre", key: "vorschaedenAnzahl", type: "Auswahl (0 / 1 / 2+)", sample: "0 Vorschäden" },
    ],
  },
  kfz: {
    id: "kfz",
    backendName: "KFZ",
    label: "KFZ-Versicherung",
    icon: CarFrontIcon,
    startingPrice: "ab 39,50 € / Monat",
    tariffs: [
      {
        name: "Haftpflicht",
        monthlyPrice: "39,50 € / Monat",
        highlights: [
          "Kfz-Haftpflicht mit 100 Mio. € Deckungssumme",
          "Mallorca-Police für Mietwagen im Ausland",
          "Digitale eVB-Nummer sofort nach Prüfung",
        ],
      },
      {
        name: "Teilkasko",
        monthlyPrice: "51,20 € / Monat",
        highlights: [
          "Schutz bei Diebstahl, Brand, Glasbruch und Sturm",
          "Tierbiss inklusive Folgeschäden bis 10.000 €",
          "Selbstbeteiligung 150 € flexibel wählbar",
        ],
      },
      {
        name: "Vollkasko",
        monthlyPrice: "64,90 € / Monat",
        highlights: [
          "Eigene Unfallschäden und Vandalismus abgedeckt",
          "E-Auto-Akku und Ladekabel ohne Abzug versichert",
          "Freie Werkstattwahl und Schutzbrief inklusive",
        ],
      },
    ],
    formKey: "camunda-form:kfz-risiko-v1",
    placeholderFields: [
      { label: "HSN / TSN oder Fahrzeugmodell", key: "fahrzeugTyp", type: "Text", sample: "0603 / BGU, VW ID.4" },
      { label: "Schadenfreiheitsklasse (SF)", key: "sfKlasse", type: "Klasse", sample: "SF 12 (32 %)" },
      { label: "Jährliche Fahrleistung", key: "fahrleistungKm", type: "Zahl (km)", sample: "15.000 km / Jahr" },
      { label: "Abstellort nachts", key: "stellplatzTyp", type: "Auswahl", sample: "Einzel-/Tiefgarage" },
    ],
  },
  gesundheit: {
    id: "gesundheit",
    backendName: "Gesundheit",
    label: "Gesundheit & Zusatz",
    icon: HeartPulseIcon,
    startingPrice: "ab 19,90 € / Monat",
    tariffs: [
      {
        name: "Ambulant",
        monthlyPrice: "19,90 € / Monat",
        highlights: [
          "Heilpraktiker und Naturheilverfahren bis 80 %",
          "Sehhilfen bis 350 € alle zwei Jahre",
          "Weltweiter Reiseschutz inklusive Rücktransport",
        ],
      },
      {
        name: "Zahn 90",
        monthlyPrice: "28,50 € / Monat",
        highlights: [
          "90 % Erstattung für Implantate, Kronen und Brücken",
          "Zwei professionelle Zahnreinigungen pro Jahr inklusive",
          "Keine Wartezeit bei akuten Zahnbehandlungen",
        ],
      },
      {
        name: "Stationär Plus",
        monthlyPrice: "52,80 € / Monat",
        highlights: [
          "Ein- oder Zweibettzimmer bei Krankenhausaufenthalt",
          "Freie Arzt- und Spezialistenwahl (Chefarzt)",
          "Keine Begrenzung über die GOÄ-Höchstsätze hinaus",
        ],
      },
    ],
    formKey: "camunda-form:gesundheit-risiko-v1",
    placeholderFields: [
      { label: "Geburtsjahrgang", key: "geburtsjahr", type: "Jahr", sample: "1991" },
      { label: "Berufsgruppe / Status", key: "berufsstatus", type: "Auswahl", sample: "Angestellt (GKV-versichert)" },
      { label: "Gewünschter Leistungsbaustein", key: "leistungsBaustein", type: "Mehrfachauswahl", sample: "Zahn 90 + Prophylaxe" },
      { label: "Stationäre Aufenthalte (3 Jahre)", key: "vorbehandlungBool", type: "Ja / Nein", sample: "Nein" },
    ],
  },
} as const

type SparteKey = keyof typeof SPARTEN_CONFIG

function isSparteKey(value: string | null): value is SparteKey {
  return value === "sach" || value === "kfz" || value === "gesundheit"
}

const PERSONAL_PLACEHOLDERS = [
  { label: "E-Mail-Adresse für Status-Link", key: "antragstellerEmail", type: "E-Mail", sample: DEMO_CUSTOMER.email },
  { label: "Anschrift (Straße & Ort)", key: "anschrift", type: "Text", sample: DEMO_CUSTOMER.address },
  { label: "Gewünschter Versicherungsbeginn", key: "vertragsbeginnDatum", type: "Datum", sample: "01.12.2026" },
  { label: "Zahlweise & IBAN-Mandat", key: "zahlweiseIban", type: "Auswahl + IBAN", sample: "Monatlich, DE89 XXXX XXXX 01" },
] as const

interface AntragStartResult {
  processInstanceKey: number
  status: string
  sparteId?: number | null
  sparteName?: string | null
}

function AntragWizard({ initialSparte }: { initialSparte: SparteKey }) {
  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [sparte, setSparte] = useState<SparteKey>(initialSparte)
  const [tariffIndex, setTariffIndex] = useState<number>(1)
  const [vorname, setVorname] = useState<string>(DEMO_CUSTOMER.firstName)
  const [nachname, setNachname] = useState<string>(DEMO_CUSTOMER.lastName)
  const [geburtsdatum, setGeburtsdatum] = useState<string>(DEMO_CUSTOMER.birthDate)
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [submittedResult, setSubmittedResult] = useState<AntragStartResult | null>(null)

  const currentSparte = SPARTEN_CONFIG[sparte]
  const currentTariff =
    currentSparte.tariffs[tariffIndex] ?? currentSparte.tariffs[0]

  const trimmedVorname = vorname.trim()
  const trimmedNachname = nachname.trim()
  const trimmedGeburtsdatum = geburtsdatum.trim()
  const applicantDisplayName =
    [trimmedVorname, trimmedNachname].filter(Boolean).join(" ") ||
    DEMO_CUSTOMER.name

  const statusHref = submittedResult
    ? `/status?instanceKey=${submittedResult.processInstanceKey}&sparte=${encodeURIComponent(currentSparte.label)}&tarif=${encodeURIComponent(currentTariff.name)}`
    : "/status"

  async function handleSubmit() {
    if (!trimmedVorname || !trimmedNachname || !trimmedGeburtsdatum) {
      const message =
        "Bitte ergänzen Sie in Schritt 2 Vorname, Nachname und Geburtsdatum."
      setSubmitError(message)
      toast.error("Angaben unvollständig", { description: message })
      return
    }

    setIsSubmitting(true)
    setSubmitError(null)

    const targetUrl = `${BACKEND_SLOTS.baseUrl}${BACKEND_SLOTS.startAntragPath}`

    try {
      const response = await fetch(targetUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          vorname: trimmedVorname,
          nachname: trimmedNachname,
          geburtsdatum: trimmedGeburtsdatum,
          sparte: currentSparte.backendName,
          mitarbeiter: "SELF_SERVICE",
        }),
      })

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
        const backendError =
          typeof payload?.error === "string"
            ? payload.error
            : `Backend antwortete mit HTTP ${response.status}.`
        setSubmitError(backendError)
        toast.error("Antrag konnte nicht gestartet werden", {
          description: backendError,
        })
        return
      }

      const instanceKey = Number(payload?.processInstanceKey)
      if (!Number.isFinite(instanceKey) || instanceKey <= 0) {
        const message =
          "Backend-Antwort enthält keinen gültigen processInstanceKey."
        setSubmitError(message)
        toast.error("Unerwartete Backend-Antwort", { description: message })
        return
      }

      const result: AntragStartResult = {
        processInstanceKey: instanceKey,
        status:
          typeof payload?.status === "string" ? payload.status : "EINGEGANGEN",
        sparteId:
          typeof payload?.sparteId === "number" ? payload.sparteId : null,
        sparteName:
          typeof payload?.sparteName === "string" ? payload.sparteName : null,
      }

      setSubmittedResult(result)
      toast.success("Antrag übermittelt", {
        description: `Camunda-Prozessinstanz ${result.processInstanceKey} (${CAMUNDA_SLOTS.onboardingProcessId}) gestartet.`,
      })
    } catch {
      const message = `Backend unter ${BACKEND_SLOTS.baseUrl} nicht erreichbar. Bitte prüfen Sie, ob Spring Boot (Port 9090) und Camunda 8 laufen.`
      setSubmitError(message)
      toast.error("Verbindung zum Backend fehlgeschlagen", {
        description: message,
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="wrap py-10 md:py-14">
      {/* Kopfbereich */}
      <div className="flex flex-col justify-between gap-4 border-b border-line pb-8 md:flex-row md:items-end">
        <div>
          <p className="eyebrow">
            <b className="text-ink">01</b> Antrag starten
          </p>
          <h1 className="mt-2 font-display text-[length:var(--fs-fluid-h1)] leading-[var(--lh-heading)] text-ink">
            Versicherungsantrag stellen
          </h1>
          <p className="mt-2 max-w-[var(--container-prose)] text-sm leading-relaxed text-slate">
            Dreistufiger Self-Service-Rahmen für den Onboarding-Prozess. Die
            markierten Formular-Slots sind als Einhängepunkte für die
            Camunda-8-Formulare vorbereitet.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline" className="font-mono text-xs">
            Prozess: {CAMUNDA_SLOTS.onboardingProcessId}
          </Badge>
          <Badge variant="secondary" className="text-xs">
            Live-Start: Happy Path
          </Badge>
        </div>
      </div>

      {/* Schrittanzeige (1 bis 3) */}
      <nav aria-label="Antragsschritte" className="mt-8">
        <ol className="grid gap-3 md:grid-cols-3">
          {STEPS.map((s) => {
            const isCurrent = step === s.nr
            const isDone = step > s.nr
            return (
              <li key={s.nr}>
                <button
                  type="button"
                  onClick={() => setStep(s.nr)}
                  aria-current={isCurrent ? "step" : undefined}
                  className={cn(
                    "flex min-h-11 w-full cursor-pointer items-start gap-3.5 rounded-lg border p-4 text-left transition-[border-color,background-color,transform] duration-150 ease-out-strong active:scale-[0.99]",
                    isCurrent
                      ? "border-emerald bg-surface shadow-rest"
                      : isDone
                        ? "border-line bg-surface hover:border-line-strong"
                        : "border-line bg-tint/60 text-slate hover:bg-tint"
                  )}
                >
                  <span
                    className={cn(
                      "grid size-7 shrink-0 place-items-center rounded-full font-mono text-xs font-semibold",
                      isCurrent
                        ? "bg-primary text-primary-foreground"
                        : isDone
                          ? "bg-emerald-tint text-emerald-tint-fg"
                          : "border border-line-strong bg-surface text-slate"
                    )}
                  >
                    {isDone ? (
                      <CheckIcon className="size-3.5" aria-hidden="true" />
                    ) : (
                      s.nr
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-ink">
                        {s.nr}. {s.title}
                      </span>
                      <span className="font-mono text-[0.6875rem] tabular text-slate">
                        Schritt {s.nr}/3
                      </span>
                    </span>
                    <span className="mt-0.5 block text-xs text-slate">
                      {s.subtitle}
                    </span>
                  </span>
                </button>
              </li>
            )
          })}
        </ol>
      </nav>

      {/* Hauptbereich: links Schritt-Inhalt, rechts Zusammenfassung */}
      <div className="mt-8 grid items-start gap-8 lg:grid-cols-12">
        <div key={step} className="step-in space-y-6 lg:col-span-8">
          {step === 1 && (
            <>
              {/* Sparten- & Tarifwahl */}
              <div className="rounded-lg border border-line bg-surface p-6 shadow-rest">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-lg font-semibold text-ink">
                    1. Sparte & Tarifstufe auswählen
                  </h2>
                  <span className="font-mono text-xs text-slate">
                    Variable: sparteKey, tarifStufe
                  </span>
                </div>
                <p className="mt-1 text-sm text-slate">
                  Die Auswahl bestimmt, welches fachliche Camunda-Formular und
                  welche DMN-Risikotabelle im nächsten Schritt geladen werden.
                </p>

                <div
                  role="radiogroup"
                  aria-label="Versicherungssparte"
                  className="mt-5 grid gap-3 sm:grid-cols-3"
                >
                  {(Object.keys(SPARTEN_CONFIG) as SparteKey[]).map((key) => {
                    const item = SPARTEN_CONFIG[key]
                    const Icon = item.icon
                    const selected = sparte === key
                    return (
                      <button
                        key={key}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => {
                          setSparte(key)
                          setTariffIndex(1)
                        }}
                        className={cn(
                          "flex min-h-11 cursor-pointer flex-col items-start rounded-md border p-4 text-left transition-[border-color,background-color,transform] duration-150 ease-out-strong active:scale-[0.98]",
                          selected
                            ? "border-emerald bg-emerald-tint/55"
                            : "border-line bg-paper hover:border-line-strong"
                        )}
                      >
                        <Icon
                          className={cn(
                            "size-5",
                            selected ? "text-emerald" : "text-slate"
                          )}
                          strokeWidth={1.9}
                          aria-hidden="true"
                        />
                        <span className="mt-3 text-sm font-semibold text-ink">
                          {item.label}
                        </span>
                        <span className="mt-1 font-mono text-xs tabular text-slate">
                          {item.startingPrice}
                        </span>
                      </button>
                    )
                  })}
                </div>

                {/* Tarifstufe */}
                <div className="mt-6 border-t border-line pt-5">
                  <p className="text-xs font-medium text-slate">
                    Tarifstufe für {currentSparte.label}
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    {currentSparte.tariffs.map((t, idx) => {
                      const active = tariffIndex === idx
                      return (
                        <button
                          key={t.name}
                          type="button"
                          onClick={() => setTariffIndex(idx)}
                          className={cn(
                            "min-h-11 lg:min-h-9 cursor-pointer rounded-full border px-4 text-sm font-medium transition-colors duration-150",
                            active
                              ? "border-emerald bg-primary text-primary-foreground"
                              : "border-line-strong bg-surface text-ink hover:bg-tint"
                          )}
                        >
                          {t.name}
                        </button>
                      )
                    })}
                  </div>

                  {/* Ruhige Leistungs-Kurzübersicht mit Check-Haken */}
                  <div className="mt-4 border-t border-line pt-4">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="text-sm font-semibold text-ink">
                        Leistungen im Tarif {currentTariff.name}
                      </span>
                      <span className="font-mono text-xs font-medium tabular text-emerald">
                        Richtbeitrag: {currentTariff.monthlyPrice}
                      </span>
                    </div>
                    <ul className="mt-3 space-y-1.5 text-sm text-slate">
                      {currentTariff.highlights.map((highlight) => (
                        <li key={highlight} className="flex items-start gap-2">
                          <CheckIcon
                            className="mt-0.5 size-4 shrink-0 text-emerald"
                            strokeWidth={1.9}
                            aria-hidden="true"
                          />
                          <span>{highlight}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              {/* Camunda-Formular-Slot für Spartenfelder */}
              <div className="cbs-cq rounded-lg border border-dashed border-line-strong bg-tint/75 p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <FileCode2Icon className="size-5 text-emerald" aria-hidden="true" />
                    <h3 className="text-base font-semibold text-ink">
                      Camunda-Formular-Slot: Spartenspezifische Risikoangaben
                    </h3>
                  </div>
                  <Badge variant="outline" className="bg-surface font-mono text-xs">
                    {currentSparte.formKey}
                  </Badge>
                </div>
                <p className="mt-2 text-sm text-slate">
                  Platzhalter-Container für die fachlichen Felder der Sparte{" "}
                  <strong className="font-medium text-ink">
                    {currentSparte.label}
                  </strong>
                  . Validierung und Binding an den Camunda-Task erfolgen im
                  nächsten Integrationsschritt.
                </p>

                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  {currentSparte.placeholderFields.map((field) => (
                    <div
                      key={field.key}
                      className="rounded-md border border-line bg-surface p-3.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-slate">
                          {field.label}
                        </span>
                        <span className="font-mono text-[0.6875rem] text-slate">
                          {field.key}
                        </span>
                      </div>
                      <div className="mt-2 flex h-9 items-center justify-between border-t border-dashed border-line pt-2 text-sm">
                        <span className="text-ink">{field.sample}</span>
                        <span className="text-xs text-slate">{field.type}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {step === 2 && (
            <div className="space-y-6">
              {/* Aktive Kernfelder für den Live-Start über Spring Boot & Camunda 8 */}
              <div className="rounded-lg border border-line bg-surface p-6 shadow-rest">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-lg font-semibold text-ink">
                    2. Antragstellerdaten für den Prozessstart
                  </h2>
                  <Badge variant="outline" className="font-mono text-xs">
                    {BACKEND_SLOTS.endpoints.createApplication}
                  </Badge>
                </div>
                <p className="mt-1.5 text-sm text-slate">
                  Diese drei Angaben werden an Spring Boot (
                  <code className="font-mono">{BACKEND_SLOTS.displayHost}</code>)
                  und Camunda 8 übermittelt. Mit{" "}
                  <strong className="font-medium text-ink">
                    {DEMO_CUSTOMER.name}
                  </strong>{" "}
                  (Geburtsdatum{" "}
                  <code className="font-mono">{DEMO_CUSTOMER.birthDate}</code>)
                  greift die Bestandskunden-Suche (
                  <code className="font-mono">findeKundeBPA-C</code>) direkt auf
                  den Demo-Seed in der Datenbank zu.
                </p>

                <div className="mt-5 grid gap-4 sm:grid-cols-3">
                  <div>
                    <label
                      htmlFor="antrag-vorname"
                      className="block text-xs font-medium text-slate"
                    >
                      Vorname
                    </label>
                    <input
                      id="antrag-vorname"
                      name="vorname"
                      type="text"
                      required
                      value={vorname}
                      onChange={(e) => {
                        setVorname(e.target.value)
                        setSubmitError(null)
                      }}
                      className="mt-1.5 min-h-11 w-full rounded-md border border-[var(--border-control)] bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="antrag-nachname"
                      className="block text-xs font-medium text-slate"
                    >
                      Nachname
                    </label>
                    <input
                      id="antrag-nachname"
                      name="nachname"
                      type="text"
                      required
                      value={nachname}
                      onChange={(e) => {
                        setNachname(e.target.value)
                        setSubmitError(null)
                      }}
                      className="mt-1.5 min-h-11 w-full rounded-md border border-[var(--border-control)] bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="antrag-geburtsdatum"
                      className="block text-xs font-medium text-slate"
                    >
                      Geburtsdatum
                    </label>
                    <input
                      id="antrag-geburtsdatum"
                      name="geburtsdatum"
                      type="date"
                      required
                      value={geburtsdatum}
                      onChange={(e) => {
                        setGeburtsdatum(e.target.value)
                        setSubmitError(null)
                      }}
                      className="mt-1.5 min-h-11 w-full rounded-md border border-[var(--border-control)] bg-surface px-3 py-2 font-mono text-sm tabular text-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring"
                    />
                  </div>
                </div>
              </div>

              {/* Weitere Camunda-Formular-Slots */}
              <div className="cbs-cq rounded-lg border border-dashed border-line-strong bg-tint/75 p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <FileCode2Icon className="size-5 text-emerald" aria-hidden="true" />
                    <h3 className="text-base font-semibold text-ink">
                      Camunda-Formular-Slot: Kontakt & Zahlweise (Vorschau)
                    </h3>
                  </div>
                  <Badge variant="outline" className="bg-surface font-mono text-xs">
                    {STEPS[1].formKey}
                  </Badge>
                </div>
                <p className="mt-2 text-sm text-slate">
                  Ergänzende Stammdaten und Zahlungsangaben bleiben für den
                  1-Pfad-Durchstich vorerst statische Platzhalter-Slots.
                </p>

                <div className="mt-5 grid gap-3 sm:grid-cols-2">
                  {PERSONAL_PLACEHOLDERS.map((field) => (
                    <div
                      key={field.key}
                      className="rounded-md border border-line bg-surface p-3.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-slate">
                          {field.label}
                        </span>
                        <span className="font-mono text-[0.6875rem] text-slate">
                          {field.key}
                        </span>
                      </div>
                      <div className="mt-2 flex h-9 items-center justify-between border-t border-dashed border-line pt-2 text-sm">
                        <span className="text-ink">{field.sample}</span>
                        <span className="text-xs text-slate">{field.type}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6">
              <div className="rounded-lg border border-line bg-surface p-6 shadow-rest">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-4">
                  <div>
                    <h2 className="text-lg font-semibold text-ink">
                      3. Prüfung & Prozess-Übergabe
                    </h2>
                    <p className="mt-0.5 text-sm text-slate">
                      Zusammenfassung Ihrer Angaben vor dem Start der
                      Camunda-8-Prozessinstanz über Spring Boot.
                    </p>
                  </div>
                  <Badge variant="outline" className="font-mono text-xs">
                    {STEPS[2].formKey}
                  </Badge>
                </div>

                <dl className="mt-2 divide-y divide-line border-b border-line text-sm">
                  <div className="flex flex-col justify-between gap-1 py-3 sm:flex-row sm:items-center">
                    <dt className="text-xs text-slate">Gewählte Sparte & Tarif</dt>
                    <dd className="font-semibold text-ink">
                      {currentSparte.label}, {currentTariff.name}
                    </dd>
                  </div>
                  <div className="flex flex-col justify-between gap-1 py-3 sm:flex-row sm:items-center">
                    <dt className="text-xs text-slate">Backend-Sparte (Mapping)</dt>
                    <dd className="font-mono text-xs font-medium text-ink">
                      {currentSparte.backendName}
                    </dd>
                  </div>
                  <div className="flex flex-col justify-between gap-1 py-3 sm:flex-row sm:items-center">
                    <dt className="text-xs text-slate">Richtbeitrag (Beispiel)</dt>
                    <dd className="font-mono text-xs font-semibold tabular text-ink">
                      {currentTariff.monthlyPrice}
                    </dd>
                  </div>
                  <div className="flex flex-col justify-between gap-1 py-3 sm:flex-row sm:items-center">
                    <dt className="text-xs text-slate">Antragsteller</dt>
                    <dd className="font-semibold text-ink">
                      {applicantDisplayName}
                    </dd>
                  </div>
                  <div className="flex flex-col justify-between gap-1 py-3 sm:flex-row sm:items-center">
                    <dt className="text-xs text-slate">Geburtsdatum</dt>
                    <dd className="font-mono text-xs tabular text-ink">
                      {trimmedGeburtsdatum || DEMO_CUSTOMER.birthDate}
                    </dd>
                  </div>
                  <div className="flex flex-col justify-between gap-1 py-3 sm:flex-row sm:items-center">
                    <dt className="text-xs text-slate">Camunda-Prozess</dt>
                    <dd className="font-mono text-xs text-ink">
                      {CAMUNDA_SLOTS.onboardingProcessId}
                    </dd>
                  </div>
                  <div className="flex flex-col justify-between gap-1 py-3 sm:flex-row sm:items-center">
                    <dt className="text-xs text-slate">Backend-Endpunkt</dt>
                    <dd className="font-mono text-xs text-ink">
                      {BACKEND_SLOTS.displayHost}, {BACKEND_SLOTS.endpoints.createApplication}
                    </dd>
                  </div>
                </dl>

                {submitError && (
                  <div
                    role="alert"
                    className="mt-5 flex items-start gap-3 rounded-md border border-[var(--status-danger)] bg-risk-red-tint/60 p-4 text-sm text-ink"
                  >
                    <AlertCircleIcon
                      className="mt-0.5 size-4 shrink-0 text-[var(--status-danger)]"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="font-semibold text-ink">
                        Prozessstart fehlgeschlagen
                      </p>
                      <p className="mt-0.5 text-xs leading-relaxed text-slate">
                        {submitError}
                      </p>
                    </div>
                  </div>
                )}

                {submittedResult && (
                  <div className="mt-5 rounded-lg border border-emerald bg-tint/50 p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <CheckCircle2Icon
                          className="size-4 text-emerald"
                          aria-hidden="true"
                        />
                        <p className="text-sm font-semibold text-ink">
                          Antrag live in Camunda 8 gestartet
                        </p>
                      </div>
                      <span className="inline-flex items-center rounded-full bg-emerald-tint px-2.5 py-0.5 font-mono text-xs font-semibold text-emerald-tint-fg">
                        {submittedResult.status}
                      </span>
                    </div>
                    <dl className="mt-3 grid gap-3 border-t border-line pt-3 text-xs sm:grid-cols-2">
                      <div>
                        <dt className="text-slate">Camunda Process Instance Key</dt>
                        <dd className="mt-0.5 font-mono text-sm font-semibold tabular text-ink">
                          {submittedResult.processInstanceKey}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-slate">Aufgelöste Sparten-ID</dt>
                        <dd className="mt-0.5 font-mono tabular text-ink">
                          {submittedResult.sparteName ?? currentSparte.backendName} (ID{" "}
                          {submittedResult.sparteId ?? "DB"})
                        </dd>
                      </div>
                    </dl>
                    <div className="mt-4">
                      <Button
                        variant="outline"
                        size="sm"
                        nativeButton={false}
                        render={<Link href={statusHref} />}
                      >
                        Vorgang im Live-Status-Tracker öffnen
                        <ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
                      </Button>
                    </div>
                  </div>
                )}

                <div className="mt-5 pt-1 text-xs leading-relaxed text-slate">
                  <strong className="font-medium text-ink">
                    Live-Anbindung ({BACKEND_SLOTS.displayHost}):
                  </strong>{" "}
                  Beim Klick auf Antrag absenden wird{" "}
                  <code className="font-mono">
                    {BACKEND_SLOTS.endpoints.createApplication}
                  </code>{" "}
                  aufgerufen. Das Backend löst die Sparte auf eine DB-ID auf und
                  startet eine neue Instanz von{" "}
                  <code className="font-mono">
                    {CAMUNDA_SLOTS.onboardingProcessId}
                  </code>
                  .
                </div>
              </div>
            </div>
          )}

          {/* Schritt-Navigation unten */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
            <Button
              variant="outline"
              disabled={step === 1 || isSubmitting}
              onClick={() => setStep((s) => (s > 1 ? ((s - 1) as 1 | 2 | 3) : s))}
            >
              <ArrowLeftIcon data-icon="inline-start" aria-hidden="true" />
              Zurück
            </Button>

            <div className="flex flex-wrap items-center gap-2.5">
              {step < 3 ? (
                <Button
                  size="lg"
                  onClick={() =>
                    setStep((s) => (s < 3 ? ((s + 1) as 1 | 2 | 3) : s))
                  }
                >
                  Weiter zu Schritt {step + 1}
                  <ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
                </Button>
              ) : (
                <>
                  <Button
                    variant="outline"
                    size="lg"
                    nativeButton={false}
                    render={<Link href={statusHref} />}
                  >
                    Zum Live-Status-Tracker
                  </Button>
                  <Button
                    variant="spot"
                    size="lg"
                    disabled={isSubmitting}
                    onClick={handleSubmit}
                  >
                    <SendIcon data-icon="inline-start" aria-hidden="true" />
                    {isSubmitting ? "Wird übermittelt" : "Antrag absenden"}
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Rechte Spalte: Ruhiger Antrags-Begleitschein im CBS DataList-Stil */}
        <aside className="rounded-lg border border-line bg-surface p-6 shadow-rest lg:col-span-4">
          <div className="flex items-center justify-between border-b border-line pb-3">
            <h2 className="text-sm font-semibold text-ink">
              Antrags-Begleitschein
            </h2>
            <span className="font-mono text-xs tabular text-slate">
              {submittedResult
                ? String(submittedResult.processInstanceKey)
                : "S4Y-ENTWURF"}
            </span>
          </div>

          <dl className="mt-2 divide-y divide-line text-sm">
            <div className="flex items-baseline justify-between gap-2 py-2.5">
              <dt className="text-xs text-slate">Antragsteller</dt>
              <dd className="font-medium text-ink">{applicantDisplayName}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-2 py-2.5">
              <dt className="text-xs text-slate">Sparte</dt>
              <dd className="font-medium text-ink">{currentSparte.label}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-2 py-2.5">
              <dt className="text-xs text-slate">Tarifstufe</dt>
              <dd className="font-medium text-ink">{currentTariff.name}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-2 py-2.5">
              <dt className="text-xs text-slate">Richtbeitrag</dt>
              <dd className="font-mono text-xs font-medium tabular text-ink">
                {currentTariff.monthlyPrice}
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-2 py-2.5">
              <dt className="text-xs text-slate">Aktiver Schritt</dt>
              <dd className="font-mono text-xs tabular text-ink">
                {step} / 3: {STEPS[step - 1].title}
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-2 py-2.5">
              <dt className="text-xs text-slate">Widerrufsrecht</dt>
              <dd className="text-xs text-ink">14 Tage ab Aktivierung</dd>
            </div>
          </dl>

          <div className="mt-3 border-t border-line pt-4">
            <p className="text-xs font-medium text-slate">
              Camunda-Formular-Slots
            </p>
            <ol className="mt-2 space-y-1 font-mono text-xs text-slate">
              <li>1. {currentSparte.formKey}</li>
              <li>2. {STEPS[1].formKey}</li>
              <li>3. {STEPS[2].formKey}</li>
            </ol>
            <p className="mt-3 border-t border-line pt-3 font-mono text-[0.7rem] text-slate">
              Backend: {BACKEND_SLOTS.displayHost},{" "}
              {BACKEND_SLOTS.endpoints.createApplication}
            </p>
          </div>
        </aside>
      </div>
    </div>
  )
}

function AntragPageInner() {
  const searchParams = useSearchParams()
  const rawSparte = searchParams.get("sparte")
  const initialSparte: SparteKey = isSparteKey(rawSparte)
    ? rawSparte
    : "gesundheit"

  return <AntragWizard key={initialSparte} initialSparte={initialSparte} />
}

export default function AntragPage() {
  return (
    <Suspense
      fallback={
        <div className="wrap py-10 md:py-14">
          <div className="h-10 w-72 rounded-md bg-tint" />
        </div>
      }
    >
      <AntragPageInner />
    </Suspense>
  )
}
