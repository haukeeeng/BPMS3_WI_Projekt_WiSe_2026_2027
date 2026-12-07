"use client"

import { useRouter, useSearchParams } from "next/navigation"
import { Suspense, useState } from "react"
import { AlertCircleIcon, ArrowRightIcon } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  BACKEND_SLOTS,
  DEMO_CUSTOMER,
  RECENT_INSTANCES_STORAGE_KEY,
} from "@/lib/backend-slots"
import { cn } from "@/lib/utils"

type TarifName = "Zahnzusatz" | "Pflegezusatz"
type TarifVariante = "Basis" | "Komfort" | "Premium"
type Zahlungsweise = "MONATLICH" | "VIERTELJAEHRLICH" | "JAEHRLICH"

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

const EUR_FORMATTER = new Intl.NumberFormat("de-DE", {
  style: "currency",
  currency: "EUR",
})

const EUR_INTEGER_FORMATTER = new Intl.NumberFormat("de-DE", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 0,
})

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

const INPUT_CLASS =
  "mt-1.5 min-h-11 w-full rounded-md border border-[var(--border-control)] bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring"

function AntragForm({ initialTarif }: { initialTarif: TarifName }) {
  const router = useRouter()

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

  const [isSubmitting, setIsSubmitting] = useState<boolean>(false)
  const [submitError, setSubmitError] = useState<string | null>(null)

  const selectedOption = TARIFE[tarifName][tarifvariante]
  const selectedZahlung =
    ZAHLUNGSWEISEN.find((z) => z.value === zahlungsweise) ?? ZAHLUNGSWEISEN[0]
  const intervalEur = selectedOption.monthlyEur * selectedZahlung.factor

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
    setSubmitError(null)
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const cleanVorname = vorname.trim()
    const cleanNachname = nachname.trim()
    const cleanGeburtsdatum = geburtsdatum.trim()
    const parsedHeight = Number.parseInt(koerpergroesseCm, 10)
    const parsedWeight = Number.parseFloat(gewichtKg.replace(",", "."))

    if (!cleanVorname || !cleanNachname || !cleanGeburtsdatum) {
      setSubmitError(
        "Bitte geben Sie Vorname, Nachname und Geburtsdatum an."
      )
      return
    }
    if (
      !Number.isFinite(parsedHeight) ||
      parsedHeight < 50 ||
      parsedHeight > 250
    ) {
      setSubmitError(
        "Bitte geben Sie eine gültige Körpergröße von 50 bis 250 cm an."
      )
      return
    }
    if (
      !Number.isFinite(parsedWeight) ||
      parsedWeight < 20 ||
      parsedWeight > 300
    ) {
      setSubmitError(
        "Bitte geben Sie ein gültiges Gewicht von 20 bis 300 kg an."
      )
      return
    }

    setIsSubmitting(true)
    setSubmitError(null)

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
      router.push(`/status?instanceKey=${instanceKey}`)
    } catch {
      const message = "Der Antragsservice ist derzeit nicht erreichbar."
      setSubmitError(message)
      toast.error("Verbindung fehlgeschlagen", { description: message })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="wrap py-10 md:py-14">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
        <div>
          <h1 className="font-display text-[length:var(--fs-fluid-h1)] leading-[var(--lh-heading)] text-ink">
            Gesundheitstarif beantragen
          </h1>
          <p className="mt-1.5 text-sm text-slate">
            Wählen Sie Ihren Tarif und prüfen Sie Ihre Angaben vor dem
            Absenden.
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

      <form
        onSubmit={handleSubmit}
        className="mt-8 grid items-start gap-8 lg:grid-cols-12"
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
                        ? "border-emerald bg-emerald-tint/55"
                        : "border-line bg-paper hover:border-line-strong"
                    )}
                  >
                    <span className="text-sm font-semibold text-ink">
                      {name}
                    </span>
                    <span className="font-mono text-xs tabular text-slate">
                      ab {EUR_FORMATTER.format(TARIFE[name].Basis.monthlyEur)}
                    </span>
                  </button>
                )
              })}
            </div>

            <div className="mt-5">
              <p className="text-xs font-medium text-slate">Leistungsstufe</p>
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
                          ? "border-emerald bg-emerald-tint/55"
                          : "border-line bg-paper hover:border-line-strong"
                      )}
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-sm font-semibold text-ink">
                          {variante}
                        </span>
                        <span className="font-mono text-xs font-semibold tabular text-emerald">
                          {EUR_FORMATTER.format(option.monthlyEur)}
                        </span>
                      </div>
                      <span className="mt-1.5 text-xs leading-snug text-slate">
                        {option.scope}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="mt-5">
              <p className="text-xs font-medium text-slate">Zahlungsweise</p>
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
              <div>
                <label
                  htmlFor="vorname"
                  className="block text-xs font-medium text-slate"
                >
                  Vorname *
                </label>
                <input
                  id="vorname"
                  name="vorname"
                  type="text"
                  autoComplete="given-name"
                  required
                  value={vorname}
                  onChange={(e) => setVorname(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label
                  htmlFor="nachname"
                  className="block text-xs font-medium text-slate"
                >
                  Nachname *
                </label>
                <input
                  id="nachname"
                  name="nachname"
                  type="text"
                  autoComplete="family-name"
                  required
                  value={nachname}
                  onChange={(e) => setNachname(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label
                  htmlFor="geburtsdatum"
                  className="block text-xs font-medium text-slate"
                >
                  Geburtsdatum *
                </label>
                <input
                  id="geburtsdatum"
                  name="geburtsdatum"
                  type="date"
                  autoComplete="bday"
                  required
                  value={geburtsdatum}
                  onChange={(e) => setGeburtsdatum(e.target.value)}
                  className={cn(INPUT_CLASS, "font-mono tabular")}
                />
              </div>
              <div>
                <label
                  htmlFor="email"
                  className="block text-xs font-medium text-slate"
                >
                  E-Mail *
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-12">
              <div className="sm:col-span-8">
                <label
                  htmlFor="strasse"
                  className="block text-xs font-medium text-slate"
                >
                  Straße
                </label>
                <input
                  id="strasse"
                  name="strasse"
                  type="text"
                  autoComplete="address-line1"
                  value={strasse}
                  onChange={(e) => setStrasse(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
              <div className="sm:col-span-4">
                <label
                  htmlFor="hausnummer"
                  className="block text-xs font-medium text-slate"
                >
                  Hausnummer
                </label>
                <input
                  id="hausnummer"
                  name="hausnummer"
                  type="text"
                  value={hausnummer}
                  onChange={(e) => setHausnummer(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
              <div className="sm:col-span-4">
                <label
                  htmlFor="plz"
                  className="block text-xs font-medium text-slate"
                >
                  Postleitzahl
                </label>
                <input
                  id="plz"
                  name="plz"
                  type="text"
                  inputMode="numeric"
                  autoComplete="postal-code"
                  value={plz}
                  onChange={(e) => setPlz(e.target.value)}
                  className={cn(INPUT_CLASS, "font-mono tabular")}
                />
              </div>
              <div className="sm:col-span-8">
                <label
                  htmlFor="ort"
                  className="block text-xs font-medium text-slate"
                >
                  Ort
                </label>
                <input
                  id="ort"
                  name="ort"
                  type="text"
                  autoComplete="address-level2"
                  value={ort}
                  onChange={(e) => setOrt(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="berufsgruppe"
                  className="block text-xs font-medium text-slate"
                >
                  Berufsgruppe (optional)
                </label>
                <input
                  id="berufsgruppe"
                  name="berufsgruppe"
                  type="text"
                  value={berufsgruppe}
                  onChange={(e) => setBerufsgruppe(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
              <div>
                <label
                  htmlFor="iban"
                  className="block text-xs font-medium text-slate"
                >
                  IBAN (optional)
                </label>
                <input
                  id="iban"
                  name="iban"
                  type="text"
                  value={iban}
                  onChange={(e) => setIban(e.target.value)}
                  className={cn(INPUT_CLASS, "font-mono")}
                />
              </div>
            </div>
          </section>

          {/* Abschnitt 3: Gesundheitsangaben */}
          <section className="p-6">
            <h2 className="text-base font-semibold text-ink">
              Gesundheitsangaben
            </h2>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="koerpergroesseCm"
                  className="block text-xs font-medium text-slate"
                >
                  Körpergröße in cm *
                </label>
                <input
                  id="koerpergroesseCm"
                  name="koerpergroesseCm"
                  type="number"
                  inputMode="numeric"
                  min={50}
                  max={250}
                  required
                  value={koerpergroesseCm}
                  onChange={(e) => setKoerpergroesseCm(e.target.value)}
                  className={cn(INPUT_CLASS, "font-mono tabular")}
                />
              </div>
              <div>
                <label
                  htmlFor="gewichtKg"
                  className="block text-xs font-medium text-slate"
                >
                  Gewicht in kg *
                </label>
                <input
                  id="gewichtKg"
                  name="gewichtKg"
                  type="number"
                  inputMode="decimal"
                  min={20}
                  max={300}
                  step="0.5"
                  required
                  value={gewichtKg}
                  onChange={(e) => setGewichtKg(e.target.value)}
                  className={cn(INPUT_CLASS, "font-mono tabular")}
                />
              </div>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <label className="flex min-h-11 cursor-pointer items-center justify-between rounded-md border border-line bg-paper px-4 py-2.5 text-sm text-ink">
                <span>Raucher</span>
                <input
                  type="checkbox"
                  checked={raucher}
                  onChange={(e) => setRaucher(e.target.checked)}
                  className="size-4 accent-[var(--accent-primary)]"
                />
              </label>

              <label className="flex min-h-11 cursor-pointer items-center justify-between rounded-md border border-line bg-paper px-4 py-2.5 text-sm text-ink">
                <span>Vorerkrankungen vorhanden</span>
                <input
                  type="checkbox"
                  checked={vorerkrankungen}
                  onChange={(e) => setVorerkrankungen(e.target.checked)}
                  className="size-4 accent-[var(--accent-primary)]"
                />
              </label>
            </div>

            {vorerkrankungen && (
              <div className="mt-4">
                <label
                  htmlFor="vorerkrankungenDetails"
                  className="block text-xs font-medium text-slate"
                >
                  Details zu Vorerkrankungen
                </label>
                <textarea
                  id="vorerkrankungenDetails"
                  rows={3}
                  value={vorerkrankungenDetails}
                  onChange={(e) => setVorerkrankungenDetails(e.target.value)}
                  className={cn(INPUT_CLASS, "min-h-20")}
                />
              </div>
            )}
          </section>
        </div>

        {/* Rechte Spalte: Zusammenfassung & Absenden */}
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

              {submitError && (
                <div
                  role="alert"
                  className="mt-4 flex items-start gap-2.5 rounded-md border border-[var(--status-danger)] bg-risk-red-tint/60 p-3.5 text-xs leading-relaxed text-ink"
                >
                  <AlertCircleIcon
                    className="mt-0.5 size-4 shrink-0 text-[var(--status-danger)]"
                    aria-hidden="true"
                  />
                  <span>{submitError}</span>
                </div>
              )}

              <Button
                type="submit"
                variant="spot"
                size="lg"
                disabled={isSubmitting}
                className="mt-5 w-full"
              >
                {isSubmitting
                  ? "Antrag wird übermittelt"
                  : "Antrag verbindlich absenden"}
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
