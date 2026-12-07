"use client"

import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { Suspense, useState } from "react"
import {
  AlertCircleIcon,
  ArrowRightIcon,
  CheckCircle2Icon,
} from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { BACKEND_SLOTS, DEMO_CUSTOMER } from "@/lib/backend-slots"
import { cn } from "@/lib/utils"

type TarifName = "Zahnzusatz" | "Pflegezusatz"
type TarifVariante = "Basis" | "Komfort" | "Premium"
type Zahlungsweise = "MONATLICH" | "VIERTELJAEHRLICH" | "JAEHRLICH"

const TARIFE: Record<TarifName, Record<TarifVariante, string>> = {
  Zahnzusatz: {
    Basis: "14,90 €",
    Komfort: "24,90 €",
    Premium: "39,90 €",
  },
  Pflegezusatz: {
    Basis: "29,90 €",
    Komfort: "49,90 €",
    Premium: "74,90 €",
  },
}

const VARIANTEN: TarifVariante[] = ["Basis", "Komfort", "Premium"]

const ZAHLUNGSWEISEN: { label: string; value: Zahlungsweise }[] = [
  { label: "Monatlich", value: "MONATLICH" },
  { label: "Vierteljährlich", value: "VIERTELJAEHRLICH" },
  { label: "Jährlich", value: "JAEHRLICH" },
]

interface AntragStartResult {
  processInstanceKey: number
  status: string
  tarifName?: string | null
  tarifvariante?: string | null
}

function parseInitialTarif(raw: string | null): TarifName {
  return raw?.toLowerCase() === "pflegezusatz" ? "Pflegezusatz" : "Zahnzusatz"
}

const INPUT_CLASS =
  "mt-1.5 min-h-11 w-full rounded-md border border-[var(--border-control)] bg-surface px-3 py-2 text-sm text-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring"

function AntragForm({ initialTarif }: { initialTarif: TarifName }) {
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
  const [submittedResult, setSubmittedResult] =
    useState<AntragStartResult | null>(null)

  const monthlyPrice = TARIFE[tarifName][tarifvariante]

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
    setSubmittedResult(null)
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const cleanVorname = vorname.trim()
    const cleanNachname = nachname.trim()
    const cleanGeburtsdatum = geburtsdatum.trim()
    const parsedHeight = Number.parseInt(koerpergroesseCm, 10)
    const parsedWeight = Number.parseFloat(gewichtKg.replace(",", "."))

    if (!cleanVorname || !cleanNachname || !cleanGeburtsdatum) {
      setSubmitError("Bitte Vorname, Nachname und Geburtsdatum angeben.")
      return
    }
    if (
      !Number.isFinite(parsedHeight) ||
      parsedHeight < 50 ||
      parsedHeight > 250
    ) {
      setSubmitError("Bitte eine gültige Körpergröße in cm (50–250) angeben.")
      return
    }
    if (
      !Number.isFinite(parsedWeight) ||
      parsedWeight < 20 ||
      parsedWeight > 300
    ) {
      setSubmitError("Bitte ein gültiges Gewicht in kg (20–300) angeben.")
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
        toast.error("Antrag nicht gestartet", { description: message })
        return
      }

      const instanceKey = Number(payload?.processInstanceKey)
      if (!Number.isFinite(instanceKey) || instanceKey <= 0) {
        setSubmitError("Antwort enthält keine gültige Vorgangs-ID.")
        return
      }

      const result: AntragStartResult = {
        processInstanceKey: instanceKey,
        status:
          typeof payload?.status === "string" ? payload.status : "EINGEGANGEN",
        tarifName:
          typeof payload?.tarifName === "string" ? payload.tarifName : tarifName,
        tarifvariante:
          typeof payload?.tarifvariante === "string"
            ? payload.tarifvariante
            : tarifvariante,
      }

      setSubmittedResult(result)
      toast.success("Antrag übermittelt", {
        description: `Vorgangs-ID ${result.processInstanceKey}`,
      })
    } catch {
      const message = `Backend unter ${BACKEND_SLOTS.displayHost} nicht erreichbar.`
      setSubmitError(message)
      toast.error("Verbindung fehlgeschlagen", { description: message })
    } finally {
      setIsSubmitting(false)
    }
  }

  const statusHref = submittedResult
    ? `/status?instanceKey=${submittedResult.processInstanceKey}&tarif=${encodeURIComponent(submittedResult.tarifName ?? tarifName)}&variante=${encodeURIComponent(submittedResult.tarifvariante ?? tarifvariante)}`
    : "/status"

  return (
    <div className="wrap py-10 md:py-14">
      <div className="mx-auto max-w-3xl">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-6">
          <h1 className="font-display text-[length:var(--fs-fluid-h1)] leading-[var(--lh-heading)] text-ink">
            Gesundheitstarif beantragen
          </h1>
          <div className="flex items-center gap-2">
            <Button type="button" variant="outline" size="sm" onClick={fillDemoData}>
              Demo-Daten füllen
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={clearForm}>
              Leeren
            </Button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-8 space-y-6">
          {/* 1. Tarif */}
          <section className="rounded-lg border border-line bg-surface p-6 shadow-rest">
            <h2 className="text-base font-semibold text-ink">1. Tarif</h2>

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
                      ab {TARIFE[name].Basis}
                    </span>
                  </button>
                )
              })}
            </div>

            <div className="mt-5 grid gap-5 sm:grid-cols-2">
              <div>
                <p className="text-xs font-medium text-slate">Tarifvariante</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {VARIANTEN.map((variante) => {
                    const active = tarifvariante === variante
                    return (
                      <button
                        key={variante}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setTarifvariante(variante)}
                        className={cn(
                          "min-h-10 cursor-pointer rounded-full border px-3.5 text-xs font-medium transition-colors",
                          active
                            ? "border-emerald bg-primary text-primary-foreground"
                            : "border-line-strong bg-surface text-ink hover:bg-tint"
                        )}
                      >
                        {variante} · {TARIFE[tarifName][variante]}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div>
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
                          "min-h-10 cursor-pointer rounded-full border px-3.5 text-xs font-medium transition-colors",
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
          </section>

          {/* 2. Kundendaten */}
          <section className="rounded-lg border border-line bg-surface p-6 shadow-rest">
            <h2 className="text-base font-semibold text-ink">2. Kundendaten</h2>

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
                  type="text"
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
                  type="text"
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
                  type="date"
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
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-6">
              <div className="sm:col-span-3">
                <label
                  htmlFor="strasse"
                  className="block text-xs font-medium text-slate"
                >
                  Straße
                </label>
                <input
                  id="strasse"
                  type="text"
                  value={strasse}
                  onChange={(e) => setStrasse(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
              <div className="sm:col-span-1">
                <label
                  htmlFor="hausnummer"
                  className="block text-xs font-medium text-slate"
                >
                  Nr.
                </label>
                <input
                  id="hausnummer"
                  type="text"
                  value={hausnummer}
                  onChange={(e) => setHausnummer(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>
              <div className="sm:col-span-1">
                <label
                  htmlFor="plz"
                  className="block text-xs font-medium text-slate"
                >
                  PLZ
                </label>
                <input
                  id="plz"
                  type="text"
                  value={plz}
                  onChange={(e) => setPlz(e.target.value)}
                  className={cn(INPUT_CLASS, "font-mono tabular")}
                />
              </div>
              <div className="sm:col-span-1">
                <label
                  htmlFor="ort"
                  className="block text-xs font-medium text-slate"
                >
                  Ort
                </label>
                <input
                  id="ort"
                  type="text"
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
                  type="text"
                  value={iban}
                  onChange={(e) => setIban(e.target.value)}
                  className={cn(INPUT_CLASS, "font-mono")}
                />
              </div>
            </div>
          </section>

          {/* 3. Gesundheitsangaben */}
          <section className="rounded-lg border border-line bg-surface p-6 shadow-rest">
            <h2 className="text-base font-semibold text-ink">
              3. Gesundheitsangaben
            </h2>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="koerpergroesseCm"
                  className="block text-xs font-medium text-slate"
                >
                  Körpergröße (cm) *
                </label>
                <input
                  id="koerpergroesseCm"
                  type="number"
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
                  Gewicht (kg) *
                </label>
                <input
                  id="gewichtKg"
                  type="number"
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

          {submitError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-md border border-[var(--status-danger)] bg-risk-red-tint/60 p-4 text-sm text-ink"
            >
              <AlertCircleIcon
                className="mt-0.5 size-4 shrink-0 text-[var(--status-danger)]"
                aria-hidden="true"
              />
              <span>{submitError}</span>
            </div>
          )}

          {submittedResult && (
            <div className="flex flex-col justify-between gap-4 rounded-lg border border-emerald bg-surface p-5 shadow-rest sm:flex-row sm:items-center">
              <div className="flex items-start gap-3">
                <CheckCircle2Icon
                  className="mt-0.5 size-5 shrink-0 text-emerald"
                  aria-hidden="true"
                />
                <div>
                  <p className="text-sm font-semibold text-ink">
                    Antrag gestartet ({submittedResult.tarifName} ·{" "}
                    {submittedResult.tarifvariante})
                  </p>
                  <p className="mt-0.5 font-mono text-xs tabular text-slate">
                    Vorgangs-ID: {submittedResult.processInstanceKey}
                  </p>
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                nativeButton={false}
                render={<Link href={statusHref} />}
              >
                Status öffnen
                <ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
              </Button>
            </div>
          )}

          <div className="flex flex-col justify-between gap-4 rounded-lg border border-line bg-surface p-5 shadow-rest sm:flex-row sm:items-center">
            <div>
              <p className="text-sm font-semibold text-ink">
                {tarifName} · {tarifvariante}
              </p>
              <p className="font-mono text-xs tabular text-emerald">
                {monthlyPrice} / Monat
              </p>
            </div>
            <Button
              type="submit"
              variant="spot"
              size="lg"
              disabled={isSubmitting}
            >
              {isSubmitting ? "Wird gesendet..." : "Antrag absenden"}
              <ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
            </Button>
          </div>
        </form>
      </div>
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
          <div className="mx-auto h-10 max-w-3xl rounded-md bg-tint" />
        </div>
      }
    >
      <AntragPageInner />
    </Suspense>
  )
}
