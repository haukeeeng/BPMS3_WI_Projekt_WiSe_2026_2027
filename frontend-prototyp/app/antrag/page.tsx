"use client"

import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { Suspense, useEffect, useMemo, useRef, useState } from "react"
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckCircle2Icon,
  UploadIcon,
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
  ACTIVE_INSTANCE_STORAGE_KEY,
  BACKEND_SLOTS,
  RECENT_INSTANCES_STORAGE_KEY,
} from "@/lib/backend-slots"
import {
  SPARTEN_OPTIONS,
  VORERKRANKUNGEN_OPTIONS,
  calcAgeFromIso,
  calcBmi,
  type SparteValue,
  type StammdatenResponse,
} from "@/lib/prototyp-types"
import { cn } from "@/lib/utils"

type Step = "eingaben" | "pruefen" | "bestaetigung"

interface SchufaResult {
  erkannt: boolean
  dokumentName: string
  vorname?: string | null
  nachname?: string | null
  geburtsdatum?: string | null
  bonitaetsScore: number
  ausstellungsdatum: string
  negativmerkmaleVorhanden: boolean
  negativmerkmale: string
  hinweise: string[]
}

interface FormState {
  // Kunden-Stammdaten
  vorname: string
  nachname: string
  bestandskunde: boolean
  kundennummer: string
  email: string
  geburtsdatum: string
  strasse: string
  telefonnummer: string
  plz: string
  hausnummer: string
  ort: string
  berufsgruppe: string
  iban: string
  bonitaetsScore: string
  // Vertragsdetails
  sparte: SparteValue
  tarifvariante: string
  mitarbeiter: string
  zahlungsweise: string
  selbstbeteiligung: string
  versicherungsbeginn: string
  // Gesundheit
  koerpergroesseCm: string
  koerpergewichtKg: string
  raucher: boolean
  vorerkrankungen: string[]
  vorerkrankungenDetails: string
  ambulanteStationaereBehandlungen: string
  behandlungenDetails: string
  medikamenteUndHilfsmittel: boolean
  medikamenteHilfsmittelDetails: string
  geplanteEingriffe: boolean
  geplanteEingriffeDetails: string
  // Zahnzusatz
  fehlendeZaehneAnzahl: string
  vorhandenerZahnersatzAnzahl: string
  zahnersatzErneuerungsbeduerftig: boolean
  angerateneBehandlungen: boolean
  angerateneBehandlungenDetails: string
  zahnfehlstellungenVorhanden: boolean
  kieferorthopaedieGeplant: boolean
  laufendeBehandlung: boolean
  gewuenschterErstattungssatzProzent: string
  knirscherschieneVerordnet: boolean
  parodontoseBehandlung: boolean
  // Pflegezusatz
  pflegegradStatus: string
  einschraenkungenAlltag: boolean
  einschraenkungenDetails: string
  schwerbehindertenausweis: boolean
  fruehererAntragAbgelehnt: boolean
  vorversicherungPflegeVorhanden: boolean
  versorgungsart: string
  gewuenschteMonatsrente: string
  gewuenschterTagessatz: string
  dynamikAktiv: boolean
  // KFZ
  fin: string
  kennzeichen: string
  jahreskilometer: string
  stellplatz: string
  juengsterFahrerGeburtsdatum: string
  sfKlasseHaftpflicht: string
  sfKlasseVollkasko: string
  // Hausrat
  wohnflaecheQm: string
  gebaeudeart: string
  bauartklasse: string
  wohnungslage: string
  sicherheitsstandard: string
  vorschaedenAnzahl: string
  vorschaedenArt: string
  fahrraddiebstahlAktiv: boolean
  fahrraddiebstahlSumme: string
  elementarschaedenAktiv: boolean
  glasbruchAktiv: boolean
  // Privathaftpflicht
  tarifart: string
  vorversichererSchadenfrei: boolean
  vorversicherungGekuendigt: boolean
  vorschadenAnzahl: string
  vorschaedenHoehe: string
  kleintiereVorhanden: boolean
  ehrenamtAktiv: boolean
  immobilienbesitz: boolean
}

const INITIAL_FORM: FormState = {
  vorname: "",
  nachname: "",
  bestandskunde: false,
  kundennummer: "",
  email: "",
  geburtsdatum: "",
  strasse: "",
  telefonnummer: "",
  plz: "",
  hausnummer: "",
  ort: "",
  berufsgruppe: "",
  iban: "",
  bonitaetsScore: "",
  sparte: "zahnzusatz",
  tarifvariante: "komfort",
  mitarbeiter: "",
  zahlungsweise: "monatlich",
  selbstbeteiligung: "0",
  versicherungsbeginn: "",
  koerpergroesseCm: "",
  koerpergewichtKg: "",
  raucher: false,
  vorerkrankungen: [],
  vorerkrankungenDetails: "",
  ambulanteStationaereBehandlungen: "keine",
  behandlungenDetails: "",
  medikamenteUndHilfsmittel: false,
  medikamenteHilfsmittelDetails: "",
  geplanteEingriffe: false,
  geplanteEingriffeDetails: "",
  fehlendeZaehneAnzahl: "0",
  vorhandenerZahnersatzAnzahl: "0",
  zahnersatzErneuerungsbeduerftig: false,
  angerateneBehandlungen: false,
  angerateneBehandlungenDetails: "",
  zahnfehlstellungenVorhanden: false,
  kieferorthopaedieGeplant: false,
  laufendeBehandlung: false,
  gewuenschterErstattungssatzProzent: "80",
  knirscherschieneVerordnet: false,
  parodontoseBehandlung: false,
  pflegegradStatus: "KEINER",
  einschraenkungenAlltag: false,
  einschraenkungenDetails: "",
  schwerbehindertenausweis: false,
  fruehererAntragAbgelehnt: false,
  vorversicherungPflegeVorhanden: false,
  versorgungsart: "AMBULANT_UND_STATIONAER",
  gewuenschteMonatsrente: "1000",
  gewuenschterTagessatz: "40",
  dynamikAktiv: false,
  fin: "",
  kennzeichen: "",
  jahreskilometer: "12000",
  stellplatz: "EINZELGARAGE",
  juengsterFahrerGeburtsdatum: "",
  sfKlasseHaftpflicht: "SF5",
  sfKlasseVollkasko: "SF5",
  wohnflaecheQm: "75",
  gebaeudeart: "MEHRFAMILIENHAUS",
  bauartklasse: "MASSIVBAUWEISE",
  wohnungslage: "OBERE_ETAGEN",
  sicherheitsstandard: "KEINER",
  vorschaedenAnzahl: "0",
  vorschaedenArt: "",
  fahrraddiebstahlAktiv: false,
  fahrraddiebstahlSumme: "0",
  elementarschaedenAktiv: false,
  glasbruchAktiv: false,
  tarifart: "SINGLE",
  vorversichererSchadenfrei: true,
  vorversicherungGekuendigt: false,
  vorschadenAnzahl: "0",
  vorschaedenHoehe: "0",
  kleintiereVorhanden: false,
  ehrenamtAktiv: false,
  immobilienbesitz: false,
}

const EUR = new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" })

function toNumber(value: string): number | undefined {
  const trimmed = value.trim()
  if (trimmed === "") return undefined
  const n = Number(trimmed.replace(",", "."))
  return Number.isFinite(n) ? n : undefined
}

function isGesundheit(s: SparteValue) {
  return s === "zahnzusatz" || s === "pflegezusatz"
}

function Section({
  title,
  description,
  children,
}: {
  title: string
  description?: string
  children: React.ReactNode
}) {
  return (
    <section className="rounded-2xl border border-line bg-surface p-6">
      <h2 className="text-base font-semibold text-ink">{title}</h2>
      {description && <p className="mt-0.5 text-xs text-slate">{description}</p>}
      <div className="mt-4 grid gap-4 sm:grid-cols-2">{children}</div>
    </section>
  )
}

function TextField({
  id,
  label,
  value,
  onChange,
  required,
  error,
  hint,
  type = "text",
  min,
  step,
  className,
  readOnly,
}: {
  id: string
  label: string
  value: string
  onChange: (v: string) => void
  required?: boolean
  error?: string
  hint?: string
  type?: "text" | "number" | "date" | "email"
  min?: string
  step?: string
  className?: string
  readOnly?: boolean
}) {
  return (
    <FormField id={id} label={label} required={required} error={error} hint={hint} className={className}>
      {(c) => (
        <input
          id={c.id}
          type={type}
          min={min}
          step={step}
          readOnly={readOnly}
          aria-describedby={c.describedBy}
          aria-invalid={c.invalid}
          className={c.className}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
    </FormField>
  )
}

function TextAreaField({
  id,
  label,
  value,
  onChange,
  className,
}: {
  id: string
  label: string
  value: string
  onChange: (v: string) => void
  className?: string
}) {
  return (
    <FormField id={id} label={label} className={className}>
      {(c) => (
        <textarea
          id={c.id}
          rows={2}
          className={c.className}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
    </FormField>
  )
}

function SelectField({
  id,
  label,
  value,
  onChange,
  options,
  required,
  error,
  className,
}: {
  id: string
  label: string
  value: string
  onChange: (v: string) => void
  options: readonly { value: string; label: string }[]
  required?: boolean
  error?: string
  className?: string
}) {
  return (
    <FormField id={id} label={label} required={required} error={error} className={className}>
      {(c) => (
        <select
          id={c.id}
          aria-describedby={c.describedBy}
          aria-invalid={c.invalid}
          className={c.className}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        >
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      )}
    </FormField>
  )
}

function CheckField({
  id,
  label,
  checked,
  onChange,
}: {
  id: string
  label: string
  checked: boolean
  onChange: (v: boolean) => void
}) {
  return (
    <label
      htmlFor={id}
      className={cn(
        "flex min-h-11 cursor-pointer items-center gap-2.5 rounded-md border px-3 py-2 text-sm text-ink transition-colors",
        checked ? "border-emerald bg-emerald-tint/30" : "border-line bg-paper hover:bg-tint"
      )}
    >
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="size-4 accent-[var(--accent-primary)]"
      />
      <span>{label}</span>
    </label>
  )
}

function AntragContent() {
  const searchParams = useSearchParams()
  const initialSparte = searchParams.get("sparte")

  const [step, setStep] = useState<Step>("eingaben")
  const [form, setForm] = useState<FormState>(() => ({
    ...INITIAL_FORM,
    sparte: SPARTEN_OPTIONS.some((s) => s.value === initialSparte)
      ? (initialSparte as SparteValue)
      : "zahnzusatz",
  }))
  const [stamm, setStamm] = useState<StammdatenResponse | null>(null)
  const [backendError, setBackendError] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [focusSignal, setFocusSignal] = useState(0)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [instanceKey, setInstanceKey] = useState<number | null>(null)
  const [schufa, setSchufa] = useState<SchufaResult | null>(null)
  const [uploading, setUploading] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    fetch(`${BACKEND_SLOTS.baseUrl}${BACKEND_SLOTS.stammdatenPath}`, { cache: "no-store" })
      .then((r) => {
        if (!r.ok) throw new Error("Backend")
        return r.json()
      })
      .then((data: StammdatenResponse) => {
        setStamm(data)
        setForm((prev) => ({
          ...prev,
          mitarbeiter: prev.mitarbeiter || String(data.mitarbeiter[0]?.id ?? ""),
        }))
      })
      .catch(() => setBackendError(true))
  }, [])

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  function toggleVorerkrankung(value: string, checked: boolean) {
    setForm((prev) => ({
      ...prev,
      vorerkrankungen: checked
        ? [...prev.vorerkrankungen, value]
        : prev.vorerkrankungen.filter((v) => v !== value),
    }))
  }

  const sparteMeta = SPARTEN_OPTIONS.find((s) => s.value === form.sparte)!
  const gesundheit = isGesundheit(form.sparte)

  const tarifeDerSparte = useMemo(
    () =>
      (stamm?.tarife ?? []).filter(
        (t) => t.sparteKey.toLowerCase() === form.sparte.toLowerCase()
      ),
    [stamm, form.sparte]
  )

  const gewaehlterTarif = useMemo(() => {
    if (tarifeDerSparte.length === 0) return null
    return (
      tarifeDerSparte.find((t) => t.tarifvariante.toLowerCase() === form.tarifvariante.toLowerCase()) ??
      tarifeDerSparte[0]
    )
  }, [tarifeDerSparte, form.tarifvariante])

  const bmi = calcBmi(toNumber(form.koerpergroesseCm) ?? 0, toNumber(form.koerpergewichtKg) ?? 0)
  const alter = calcAgeFromIso(form.geburtsdatum)

  function handleSparteChange(value: string) {
    const next = value as SparteValue
    setForm((prev) => ({
      ...prev,
      sparte: next,
      tarifvariante:
        next === "KFZ"
          ? "KFZ_HAFTPFLICHT"
          : next === "zahnzusatz" || next === "pflegezusatz"
            ? "komfort"
            : "komfort",
    }))
    setErrors({})
  }

  function handleBestandskundeSelect(kundennummer: string) {
    const k = stamm?.bestandskunden.find((b) => b.kundennummer === kundennummer)
    if (!k) {
      set("kundennummer", "")
      return
    }
    setForm((prev) => ({
      ...prev,
      kundennummer: k.kundennummer,
      vorname: k.vorname ?? prev.vorname,
      nachname: k.nachname ?? prev.nachname,
      geburtsdatum: k.geburtsdatum ?? prev.geburtsdatum,
      email: k.email ?? prev.email,
      strasse: k.strasse ?? prev.strasse,
      hausnummer: k.hausnummer ?? prev.hausnummer,
      plz: k.plz ?? prev.plz,
      ort: k.ort ?? prev.ort,
      berufsgruppe: k.berufsgruppe ?? prev.berufsgruppe,
      iban: k.iban ?? prev.iban,
      bonitaetsScore: k.bonitaetsScore != null ? String(k.bonitaetsScore) : prev.bonitaetsScore,
    }))
  }

  function handleFahrzeugSelect(fin: string) {
    set("fin", fin)
  }

  const gewaehltesFahrzeug = stamm?.fahrzeuge.find((f) => f.fin === form.fin) ?? null

  async function handleSchufaUpload(file: File) {
    setUploading(true)
    try {
      const body = new FormData()
      body.append("file", file)
      const res = await fetch(`${BACKEND_SLOTS.baseUrl}${BACKEND_SLOTS.schufaUploadPath}`, {
        method: "POST",
        body,
      })
      if (!res.ok) throw new Error("Upload")
      const result = (await res.json()) as SchufaResult
      setSchufa(result)
      setForm((prev) => ({
        ...prev,
        bonitaetsScore: String(result.bonitaetsScore),
        geburtsdatum: prev.geburtsdatum || result.geburtsdatum || "",
      }))
      toast.success(`Bonitätsnachweis gelesen: Score ${result.bonitaetsScore}/100`)
    } catch {
      toast.error("Bonitätsnachweis konnte nicht analysiert werden (Backend erreichbar?).")
    } finally {
      setUploading(false)
    }
  }

  function validate(): Record<string, string> {
    const e: Record<string, string> = {}
    if (!form.vorname.trim()) e["f-vorname"] = "Bitte geben Sie den Vornamen an."
    if (!form.nachname.trim()) e["f-nachname"] = "Bitte geben Sie den Nachnamen an."
    if (!form.geburtsdatum) e["f-geburtsdatum"] = "Bitte geben Sie das Geburtsdatum an."
    else if (alter == null || alter < 0 || alter > 120)
      e["f-geburtsdatum"] = "Bitte geben Sie ein gültiges Geburtsdatum an."
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email))
      e["f-email"] = "Bitte geben Sie eine gültige E-Mail-Adresse an."
    if (form.bestandskunde && !form.kundennummer)
      e["f-kundennummer"] = "Bitte wählen Sie einen Bestandskunden aus."
    if (!form.mitarbeiter) e["f-mitarbeiter"] = "Bitte wählen Sie einen Vertriebsmitarbeiter."
    const sb = toNumber(form.selbstbeteiligung)
    if (sb == null || sb < 0) e["f-selbstbeteiligung"] = "Selbstbeteiligung (≥ 0) ist ein Pflichtfeld."
    const score = toNumber(form.bonitaetsScore)
    if (score == null || score < 0 || score > 100)
      e["f-bonitaetsScore"] = "Bonitätsscore (0–100) per Nachweis-Upload oder manuell angeben."

    if (gesundheit) {
      const g = toNumber(form.koerpergroesseCm)
      const w = toNumber(form.koerpergewichtKg)
      if (g == null || g <= 0) e["f-koerpergroesseCm"] = "Körpergröße in cm ist ein Pflichtfeld."
      if (w == null || w <= 0) e["f-koerpergewichtKg"] = "Körpergewicht in kg ist ein Pflichtfeld."
    }
    if (form.sparte === "KFZ" && !form.fin) e["f-fin"] = "Bitte wählen Sie ein Fahrzeug aus der Datenbank."
    if (form.sparte === "HAUSRAT") {
      const q = toNumber(form.wohnflaecheQm)
      if (q == null || q <= 0) e["f-wohnflaecheQm"] = "Wohnfläche in m² ist ein Pflichtfeld."
    }
    return e
  }

  function goToReview() {
    const e = validate()
    setErrors(e)
    if (Object.keys(e).length > 0) {
      setFocusSignal((n) => n + 1)
      focusControl(Object.keys(e)[0])
      return
    }
    setStep("pruefen")
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  function buildPayload() {
    const g = gesundheit
    const zahn = form.sparte === "zahnzusatz"
    const pflege = form.sparte === "pflegezusatz"
    const kfz = form.sparte === "KFZ"
    const hausrat = form.sparte === "HAUSRAT"
    const phv = form.sparte === "PRIVATHAFTPFLICHT"

    return {
      vorname: form.vorname.trim(),
      nachname: form.nachname.trim(),
      bestandskunde: form.bestandskunde,
      kundennummer: form.bestandskunde ? form.kundennummer : "",
      email: form.email.trim(),
      geburtsdatum: form.geburtsdatum,
      strasse: form.strasse.trim(),
      hausnummer: form.hausnummer.trim(),
      plz: form.plz.trim(),
      ort: form.ort.trim(),
      telefonnummer: form.telefonnummer.trim(),
      berufsgruppe: form.berufsgruppe.trim(),
      iban: form.iban.trim(),
      bonitaetsScore: toNumber(form.bonitaetsScore),

      sparte: form.sparte,
      tarifKatalogId: gewaehlterTarif?.id,
      tarifName: gewaehlterTarif?.tarifName ?? sparteMeta.label,
      tarifvariante: form.tarifvariante,
      mitarbeiter: form.mitarbeiter,
      zahlungsweise: form.zahlungsweise,
      selbstbeteiligung: toNumber(form.selbstbeteiligung) ?? 0,
      versicherungsbeginn: form.versicherungsbeginn || undefined,

      ...(g && {
        koerpergroesseCm: toNumber(form.koerpergroesseCm),
        koerpergewichtKg: toNumber(form.koerpergewichtKg),
        raucher: form.raucher,
        vorerkrankungen: form.vorerkrankungen,
        vorerkrankungenDetails: form.vorerkrankungenDetails,
        ambulanteStationaereBehandlungen: form.ambulanteStationaereBehandlungen,
        behandlungenDetails: form.behandlungenDetails,
        medikamenteUndHilfsmittel: form.medikamenteUndHilfsmittel,
        medikamenteHilfsmittelDetails: form.medikamenteHilfsmittelDetails,
        geplanteEingriffe: form.geplanteEingriffe,
        geplanteEingriffeDetails: form.geplanteEingriffeDetails,
      }),
      ...(zahn && {
        fehlendeZaehneAnzahl: toNumber(form.fehlendeZaehneAnzahl) ?? 0,
        vorhandenerZahnersatzAnzahl: toNumber(form.vorhandenerZahnersatzAnzahl) ?? 0,
        zahnersatzErneuerungsbeduerftig: form.zahnersatzErneuerungsbeduerftig,
        angerateneBehandlungen: form.angerateneBehandlungen,
        angerateneBehandlungenDetails: form.angerateneBehandlungenDetails,
        zahnfehlstellungenVorhanden: form.zahnfehlstellungenVorhanden,
        kieferorthopaedieGeplant: form.kieferorthopaedieGeplant,
        laufendeBehandlung: form.laufendeBehandlung,
        gewuenschterErstattungssatzProzent: form.gewuenschterErstattungssatzProzent,
        knirscherschieneVerordnet: form.knirscherschieneVerordnet,
        parodontoseBehandlung: form.parodontoseBehandlung,
      }),
      ...(pflege && {
        pflegegradStatus: form.pflegegradStatus,
        einschraenkungenAlltag: form.einschraenkungenAlltag,
        einschraenkungenDetails: form.einschraenkungenDetails,
        schwerbehindertenausweis: form.schwerbehindertenausweis,
        fruehererAntragAbgelehnt: form.fruehererAntragAbgelehnt,
        vorversicherungPflegeVorhanden: form.vorversicherungPflegeVorhanden,
        versorgungsart: form.versorgungsart,
        gewuenschteMonatsrente: toNumber(form.gewuenschteMonatsrente),
        gewuenschterTagessatz: toNumber(form.gewuenschterTagessatz),
        dynamikAktiv: form.dynamikAktiv,
      }),
      ...(kfz && {
        fin: form.fin,
        kennzeichen: form.kennzeichen.trim(),
        hsn: gewaehltesFahrzeug?.hsn,
        tsn: gewaehltesFahrzeug?.tsn,
        marke: gewaehltesFahrzeug?.marke,
        modell: gewaehltesFahrzeug?.modell,
        antriebsart: gewaehltesFahrzeug?.antriebsart,
        leistungKw: gewaehltesFahrzeug?.leistungKw,
        fahrzeugwert: gewaehltesFahrzeug?.fahrzeugwert,
        erstzulassung: gewaehltesFahrzeug?.erstzulassung,
        jahreskilometer: toNumber(form.jahreskilometer),
        stellplatz: form.stellplatz,
        juengsterFahrerGeburtsdatum: form.juengsterFahrerGeburtsdatum || form.geburtsdatum,
        sfKlasseHaftpflicht: form.sfKlasseHaftpflicht,
        sfKlasseVollkasko: form.sfKlasseVollkasko,
      }),
      ...(hausrat && {
        wohnflaecheQm: toNumber(form.wohnflaecheQm),
        gebaeudeart: form.gebaeudeart,
        bauartklasse: form.bauartklasse,
        wohnungslage: form.wohnungslage,
        sicherheitsstandard: form.sicherheitsstandard,
        vorschaedenAnzahl: toNumber(form.vorschaedenAnzahl) ?? 0,
        vorschaedenArt: form.vorschaedenArt,
        fahrraddiebstahlAktiv: form.fahrraddiebstahlAktiv,
        fahrraddiebstahlSumme: form.fahrraddiebstahlAktiv ? toNumber(form.fahrraddiebstahlSumme) ?? 0 : 0,
        elementarschaedenAktiv: form.elementarschaedenAktiv,
        glasbruchAktiv: form.glasbruchAktiv,
      }),
      ...(phv && {
        tarifart: form.tarifart,
        vorversichererSchadenfrei: form.vorversichererSchadenfrei,
        vorversicherungGekuendigt: form.vorversicherungGekuendigt,
        vorschadenAnzahl: toNumber(form.vorschadenAnzahl) ?? 0,
        vorschaedenHoehe: toNumber(form.vorschadenAnzahl) ? toNumber(form.vorschaedenHoehe) ?? 0 : 0,
        kleintiereVorhanden: form.kleintiereVorhanden,
        ehrenamtAktiv: form.ehrenamtAktiv,
        immobilienbesitz: form.immobilienbesitz,
      }),

      ...(schufa && {
        schufaDokumentName: schufa.dokumentName,
        schufaAusstellungsdatum: schufa.ausstellungsdatum,
        schufaNegativmerkmale: schufa.negativmerkmale,
        bonitaetPdfVorname: schufa.vorname ?? undefined,
        bonitaetPdfNachname: schufa.nachname ?? undefined,
        bonitaetPdfGeburtsdatum: schufa.geburtsdatum ?? undefined,
      }),
    }
  }

  async function handleSubmit() {
    setSubmitting(true)
    setSubmitError(null)
    try {
      const res = await fetch(`${BACKEND_SLOTS.baseUrl}${BACKEND_SLOTS.startAntragPath}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(buildPayload()),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setSubmitError(data.error || `Antrag konnte nicht gestartet werden (HTTP ${res.status}).`)
        return
      }
      const key = Number(data.processInstanceKey)
      setInstanceKey(key)
      try {
        localStorage.setItem(ACTIVE_INSTANCE_STORAGE_KEY, String(key))
        const recent = JSON.parse(
          localStorage.getItem(RECENT_INSTANCES_STORAGE_KEY) || "[]"
        ) as string[]
        localStorage.setItem(
          RECENT_INSTANCES_STORAGE_KEY,
          JSON.stringify([String(key), ...recent.filter((k) => k !== String(key))].slice(0, 10))
        )
      } catch {
        // Storage nicht verfügbar
      }
      toast.success(`Camunda-Prozess #${key} gestartet`)
      setStep("bestaetigung")
      window.scrollTo({ top: 0, behavior: "smooth" })
    } catch {
      setSubmitError("Backend auf Port 9090 nicht erreichbar.")
    } finally {
      setSubmitting(false)
    }
  }

  const errorItems: ErrorSummaryItem[] = Object.entries(errors).map(([id, message]) => ({
    id,
    message,
  }))

  // ---------------- Bestätigung ----------------
  if (step === "bestaetigung" && instanceKey != null) {
    return (
      <div className="wrap max-w-2xl space-y-6 py-12">
        <div className="rounded-2xl border border-line bg-surface p-8 text-center">
          <CheckCircle2Icon className="mx-auto size-10 text-risk-green" />
          <h1 className="mt-3 text-2xl font-semibold text-ink">Antrag eingereicht</h1>
          <p className="mt-2 text-sm text-slate">
            Der Prozess <span className="font-mono text-ink">BPMS_3_final_prototyp_edit</span> läuft jetzt in Camunda 8 (Instanz{" "}
            <span className="font-mono font-semibold text-ink">#{instanceKey}</span>). Zuschlag (DMN 1) und Annahmeentscheidung (DMN 2) werden live berechnet.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href={`/status?key=${instanceKey}`}>
              <Button>Live-BPMN-Status öffnen</Button>
            </Link>
            <Link href="/postfach">
              <Button variant="outline">Digitales Postfach</Button>
            </Link>
          </div>
        </div>
      </div>
    )
  }

  // ---------------- Prüfen ----------------
  if (step === "pruefen") {
    const rows: [string, string][] = [
      ["Sparte", sparteMeta.label],
      ["Tarif", `${gewaehlterTarif?.tarifName ?? sparteMeta.label} (${form.tarifvariante})`],
      ["Name", `${form.vorname} ${form.nachname}`],
      ["Geburtsdatum / Alter", `${form.geburtsdatum} (${alter ?? "—"} Jahre)`],
      ["Kunde", form.bestandskunde ? `Bestandskunde ${form.kundennummer}` : "Neukunde (wird im Prozess angelegt)"],
      ["E-Mail", form.email || "—"],
      ["Bonitätsscore", `${form.bonitaetsScore}/100${schufa ? ` (Nachweis: ${schufa.dokumentName})` : ""}`],
      ["Zahlungsweise", form.zahlungsweise],
      ["Selbstbeteiligung", EUR.format(toNumber(form.selbstbeteiligung) ?? 0)],
    ]
    if (gesundheit) {
      rows.push(["Körpergröße / Gewicht / BMI", `${form.koerpergroesseCm} cm / ${form.koerpergewichtKg} kg / ${bmi ?? "—"}`])
      rows.push(["Raucher", form.raucher ? "Ja" : "Nein"])
      rows.push(["Vorerkrankungen", form.vorerkrankungen.length ? form.vorerkrankungen.join(", ") : "keine"])
    }
    if (form.sparte === "KFZ")
      rows.push(["Fahrzeug", gewaehltesFahrzeug ? `${gewaehltesFahrzeug.marke} ${gewaehltesFahrzeug.modell} (${form.fin})` : "—"])
    if (form.sparte === "HAUSRAT") rows.push(["Wohnfläche", `${form.wohnflaecheQm} m²`])
    if (form.sparte === "PRIVATHAFTPFLICHT") rows.push(["Tarifart", form.tarifart])

    return (
      <div className="wrap max-w-3xl space-y-6 py-10">
        <h1 className="text-2xl font-semibold text-ink">Angaben prüfen</h1>
        <div className="rounded-2xl border border-line bg-surface p-6">
          <dl className="divide-y divide-line text-sm">
            {rows.map(([k, v]) => (
              <div key={k} className="flex flex-wrap justify-between gap-2 py-2.5">
                <dt className="text-slate">{k}</dt>
                <dd className="font-medium text-ink">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
        {submitError && (
          <p className="rounded-lg border border-[var(--status-danger)] bg-risk-red-tint/60 p-3 text-sm text-ink">
            {submitError}
          </p>
        )}
        <div className="flex flex-wrap justify-between gap-3">
          <Button variant="outline" onClick={() => setStep("eingaben")} className="gap-1.5">
            <ArrowLeftIcon className="size-4" />
            Zurück zu den Eingaben
          </Button>
          <Button onClick={() => void handleSubmit()} disabled={submitting} className="gap-1.5">
            {submitting ? "Prozess wird gestartet…" : "Verbindlich beantragen"}
            <ArrowRightIcon className="size-4" />
          </Button>
        </div>
      </div>
    )
  }

  // ---------------- Eingaben ----------------
  return (
    <div className="wrap max-w-4xl space-y-6 py-10">
      <div>
        <h1 className="text-2xl font-semibold text-ink">Kundendaten & Versicherungsdaten erfassen</h1>
        <p className="mt-1 text-sm text-slate">
          Start des Prozesses <span className="font-mono">BPMS_3_final_prototyp_edit</span> – Felder entsprechen
          exakt dem Camunda-Formular und den DMN-Tabellen der gewählten Sparte.
        </p>
        {backendError && (
          <p className="mt-3 rounded-lg border border-[var(--status-danger)] bg-risk-red-tint/60 p-3 text-sm text-ink">
            Backend (Port 9090) nicht erreichbar – Tarife, Fahrzeuge und Bestandskunden können nicht aus der Datenbank geladen werden.
          </p>
        )}
      </div>

      <ErrorSummary errors={errorItems} focusSignal={focusSignal} />

      {/* Sparte */}
      <section className="rounded-2xl border border-line bg-surface p-6">
        <h2 className="text-base font-semibold text-ink">Versicherungssparte</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {SPARTEN_OPTIONS.map((s) => (
            <button
              key={s.value}
              type="button"
              onClick={() => handleSparteChange(s.value)}
              className={cn(
                "rounded-xl border p-3.5 text-left transition-colors",
                form.sparte === s.value
                  ? "border-emerald bg-emerald-tint/30"
                  : "border-line bg-paper hover:bg-tint"
              )}
            >
              <div className="text-sm font-semibold text-ink">{s.label}</div>
              <div className="mt-0.5 text-xs text-slate">{s.shortDesc}</div>
            </button>
          ))}
        </div>
      </section>

      {/* Kunden-Stammdaten */}
      <Section title="Kunden-Stammdaten">
        <div className="sm:col-span-2">
          <CheckField
            id="f-bestandskunde"
            label="Bestandskunde (Daten aus der Datenbank übernehmen)"
            checked={form.bestandskunde}
            onChange={(v) => {
              set("bestandskunde", v)
              if (!v) set("kundennummer", "")
            }}
          />
        </div>
        {form.bestandskunde && (
          <SelectField
            id="f-kundennummer"
            label="Kundennummer"
            required
            error={errors["f-kundennummer"]}
            value={form.kundennummer}
            onChange={handleBestandskundeSelect}
            className="sm:col-span-2"
            options={[
              { value: "", label: "Bestandskunde auswählen…" },
              ...(stamm?.bestandskunden ?? []).map((k) => ({
                value: k.kundennummer,
                label: `${k.kundennummer} · ${k.vorname} ${k.nachname}`,
              })),
            ]}
          />
        )}
        <TextField id="f-vorname" label="Vorname" required error={errors["f-vorname"]} value={form.vorname} onChange={(v) => set("vorname", v)} />
        <TextField id="f-nachname" label="Nachname" required error={errors["f-nachname"]} value={form.nachname} onChange={(v) => set("nachname", v)} />
        <TextField id="f-email" label="E-Mail-Adresse" type="email" error={errors["f-email"]} value={form.email} onChange={(v) => set("email", v)} />
        <TextField
          id="f-geburtsdatum"
          label="Geburtsdatum"
          type="date"
          required
          error={errors["f-geburtsdatum"]}
          hint={alter != null && alter >= 0 ? `Alter: ${alter} Jahre (DMN-Eingabe „alter“)` : undefined}
          value={form.geburtsdatum}
          onChange={(v) => set("geburtsdatum", v)}
        />
        <TextField id="f-strasse" label="Straße" value={form.strasse} onChange={(v) => set("strasse", v)} />
        <TextField id="f-telefon" label="Telefonnummer" value={form.telefonnummer} onChange={(v) => set("telefonnummer", v)} />
        <TextField id="f-plz" label="PLZ" value={form.plz} onChange={(v) => set("plz", v)} />
        <TextField id="f-hausnummer" label="Hausnummer" value={form.hausnummer} onChange={(v) => set("hausnummer", v)} />
        <TextField id="f-ort" label="Ort" value={form.ort} onChange={(v) => set("ort", v)} />
        <TextField id="f-beruf" label="Berufsgruppe" value={form.berufsgruppe} onChange={(v) => set("berufsgruppe", v)} />
        <TextField id="f-iban" label="IBAN" value={form.iban} onChange={(v) => set("iban", v)} className="sm:col-span-2" />
      </Section>

      {/* Bonität */}
      <Section
        title="Bonitätsnachweis (SCHUFA)"
        description="Score wird als DMN-Eingabe „bonitaetsScore“ verwendet. Upload analysiert das PDF im Backend; bei Namens-/Geburtsdatumsabweichung wird eine manuelle Prüfung erzwungen."
      >
        <TextField
          id="f-bonitaetsScore"
          label="Bonitätsscore (0–100)"
          type="number"
          min="0"
          step="1"
          required
          error={errors["f-bonitaetsScore"]}
          value={form.bonitaetsScore}
          onChange={(v) => set("bonitaetsScore", v)}
        />
        <div className="flex flex-col justify-end gap-1.5">
          <input
            ref={fileRef}
            type="file"
            accept="application/pdf"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) void handleSchufaUpload(f)
              e.target.value = ""
            }}
          />
          <Button
            type="button"
            variant="outline"
            disabled={uploading}
            onClick={() => fileRef.current?.click()}
            className="min-h-11 gap-2"
          >
            <UploadIcon className="size-4" />
            {uploading ? "Analysiere PDF…" : "Bonitätsnachweis (PDF) hochladen"}
          </Button>
          {schufa && (
            <p className="text-xs text-slate">
              {schufa.dokumentName}: Score {schufa.bonitaetsScore}/100 · {schufa.negativmerkmale}
            </p>
          )}
        </div>
      </Section>

      {/* Vertragsdetails */}
      <Section title="Vertragsdetails">
        {form.sparte === "KFZ" ? (
          <SelectField
            id="f-tarifvariante"
            label="Gewünschte Tarifvariante"
            value={form.tarifvariante}
            onChange={(v) => set("tarifvariante", v)}
            options={[
              { value: "KFZ_HAFTPFLICHT", label: "KFZ_HAFTPFLICHT" },
              { value: "KFZ_VOLLKASKO", label: "KFZ_VOLLKASKO" },
            ]}
          />
        ) : gesundheit ? (
          <SelectField
            id="f-tarifvariante"
            label="Tarifvariante"
            value={form.tarifvariante}
            onChange={(v) => set("tarifvariante", v)}
            options={[
              { value: "basis", label: "Basis" },
              { value: "komfort", label: "Komfort" },
              { value: "premium", label: "Premium" },
            ]}
          />
        ) : null}
        <SelectField
          id="f-mitarbeiter"
          label="Mitarbeiter"
          required
          error={errors["f-mitarbeiter"]}
          value={form.mitarbeiter}
          onChange={(v) => set("mitarbeiter", v)}
          options={[
            { value: "", label: "Mitarbeiter wählen…" },
            ...(stamm?.mitarbeiter ?? []).map((m) => ({ value: String(m.id), label: m.label })),
          ]}
        />
        <SelectField
          id="f-zahlungsweise"
          label="Zahlungsweise"
          value={form.zahlungsweise}
          onChange={(v) => set("zahlungsweise", v)}
          options={[
            { value: "monatlich", label: "Monatlich" },
            { value: "vierteljaehrlich", label: "Vierteljährlich" },
            { value: "jaehrlich", label: "Jährlich" },
          ]}
        />
        <TextField
          id="f-selbstbeteiligung"
          label="Selbstbeteiligung (€)"
          type="number"
          min="0"
          step="1"
          required
          error={errors["f-selbstbeteiligung"]}
          value={form.selbstbeteiligung}
          onChange={(v) => set("selbstbeteiligung", v)}
        />
        <TextField id="f-beginn" label="Versicherungsbeginn" type="date" value={form.versicherungsbeginn} onChange={(v) => set("versicherungsbeginn", v)} />
        {gewaehlterTarif && (
          <p className="rounded-lg bg-paper p-3 text-xs leading-relaxed text-slate sm:col-span-2">
            <strong className="text-ink">{gewaehlterTarif.tarifName}</strong> (aus Datenbank): {gewaehlterTarif.beschreibung}
            {gewaehlterTarif.basisJahrespraemie > 0 && (
              <> Basisprämie {EUR.format(gewaehlterTarif.basisJahrespraemie)}/Jahr zzgl. DMN-Zuschlag.</>
            )}
          </p>
        )}
      </Section>

      {/* Gesundheit */}
      {gesundheit && (
        <Section title="Angaben zur Gesundheit" description="Eingaben für BMI, Krebs-/Neurologie-Ausschluss und Vorerkrankungs-Zuschläge in den DMNs.">
          <TextField id="f-koerpergroesseCm" label="Körpergröße (cm)" type="number" min="0" step="1" required error={errors["f-koerpergroesseCm"]} value={form.koerpergroesseCm} onChange={(v) => set("koerpergroesseCm", v)} />
          <TextField id="f-koerpergewichtKg" label="Körpergewicht (kg)" type="number" min="0" step="0.5" required error={errors["f-koerpergewichtKg"]} hint={bmi != null ? `BMI: ${bmi}` : undefined} value={form.koerpergewichtKg} onChange={(v) => set("koerpergewichtKg", v)} />
          <div className="sm:col-span-2">
            <CheckField id="f-raucher" label="Raucher" checked={form.raucher} onChange={(v) => set("raucher", v)} />
          </div>
          <fieldset className="sm:col-span-2">
            <legend className="text-sm font-medium text-ink">Vorerkrankungen</legend>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {VORERKRANKUNGEN_OPTIONS.map((o) => (
                <CheckField
                  key={o.value}
                  id={`f-vorerkr-${o.value}`}
                  label={o.label}
                  checked={form.vorerkrankungen.includes(o.value)}
                  onChange={(c) => toggleVorerkrankung(o.value, c)}
                />
              ))}
            </div>
          </fieldset>
          {form.vorerkrankungen.length > 0 && (
            <TextAreaField id="f-vorerkrDetails" label="Details zu Vorerkrankungen" value={form.vorerkrankungenDetails} onChange={(v) => set("vorerkrankungenDetails", v)} className="sm:col-span-2" />
          )}
          <SelectField
            id="f-behandlungen"
            label="Ambulante oder stationäre Behandlungen (letzte 3 Jahre)?"
            value={form.ambulanteStationaereBehandlungen}
            onChange={(v) => set("ambulanteStationaereBehandlungen", v)}
            options={[
              { value: "keine", label: "Keine" },
              { value: "nur ambulant", label: "Nur ambulant" },
              { value: "stationaer", label: "Stationär" },
            ]}
          />
          {form.ambulanteStationaereBehandlungen !== "keine" && (
            <TextField id="f-behandlungenDetails" label="Details zu Behandlungen" value={form.behandlungenDetails} onChange={(v) => set("behandlungenDetails", v)} />
          )}
          <CheckField id="f-medikamente" label="Regelmäßige Medikamente oder Hilfsmittel?" checked={form.medikamenteUndHilfsmittel} onChange={(v) => set("medikamenteUndHilfsmittel", v)} />
          {form.medikamenteUndHilfsmittel && (
            <TextAreaField id="f-medikamenteDetails" label="Details zu Medikamenten / Hilfsmitteln" value={form.medikamenteHilfsmittelDetails} onChange={(v) => set("medikamenteHilfsmittelDetails", v)} />
          )}
          <CheckField id="f-eingriffe" label="Sind Operationen oder Eingriffe geplant?" checked={form.geplanteEingriffe} onChange={(v) => set("geplanteEingriffe", v)} />
          {form.geplanteEingriffe && (
            <TextField id="f-eingriffeDetails" label="Details zu geplanten Eingriffen" value={form.geplanteEingriffeDetails} onChange={(v) => set("geplanteEingriffeDetails", v)} />
          )}
        </Section>
      )}

      {/* Zahnzusatz */}
      {form.sparte === "zahnzusatz" && (
        <Section title="Angaben zum Zahnzusatz">
          <TextField id="f-fehlendeZaehne" label="Anzahl fehlender Zähne (nicht ersetzt)" type="number" min="0" step="1" value={form.fehlendeZaehneAnzahl} onChange={(v) => set("fehlendeZaehneAnzahl", v)} />
          <TextField id="f-zahnersatzAnzahl" label="Anzahl vorhandener Zahnersatz" type="number" min="0" step="1" value={form.vorhandenerZahnersatzAnzahl} onChange={(v) => set("vorhandenerZahnersatzAnzahl", v)} />
          <CheckField id="f-zahnersatzErneuern" label="Vorhandener Zahnersatz erneuerungsbedürftig?" checked={form.zahnersatzErneuerungsbeduerftig} onChange={(v) => set("zahnersatzErneuerungsbeduerftig", v)} />
          <CheckField id="f-angeraten" label="Angeratene Zahnbehandlungen vorhanden?" checked={form.angerateneBehandlungen} onChange={(v) => set("angerateneBehandlungen", v)} />
          {form.angerateneBehandlungen && (
            <TextAreaField id="f-angeratenDetails" label="Details zu angeratenen Behandlungen" value={form.angerateneBehandlungenDetails} onChange={(v) => set("angerateneBehandlungenDetails", v)} className="sm:col-span-2" />
          )}
          <CheckField id="f-fehlstellung" label="Zahnfehlstellungen vorhanden?" checked={form.zahnfehlstellungenVorhanden} onChange={(v) => set("zahnfehlstellungenVorhanden", v)} />
          <CheckField id="f-kfo" label="Kieferorthopädische Behandlung geplant?" checked={form.kieferorthopaedieGeplant} onChange={(v) => set("kieferorthopaedieGeplant", v)} />
          <CheckField id="f-laufend" label="Aktuell laufende Zahnbehandlung?" checked={form.laufendeBehandlung} onChange={(v) => set("laufendeBehandlung", v)} />
          <SelectField
            id="f-erstattung"
            label="Gewünschter Erstattungssatz (%)"
            value={form.gewuenschterErstattungssatzProzent}
            onChange={(v) => set("gewuenschterErstattungssatzProzent", v)}
            options={["70", "80", "90", "100"].map((v) => ({ value: v, label: v }))}
          />
          <CheckField id="f-knirscher" label="Knirscherschiene verordnet?" checked={form.knirscherschieneVerordnet} onChange={(v) => set("knirscherschieneVerordnet", v)} />
          <CheckField id="f-paro" label="Parodontose-Behandlung angeraten / laufend?" checked={form.parodontoseBehandlung} onChange={(v) => set("parodontoseBehandlung", v)} />
        </Section>
      )}

      {/* Pflegezusatz */}
      {form.sparte === "pflegezusatz" && (
        <Section title="Angaben zum Pflegezusatz">
          <SelectField
            id="f-pflegegrad"
            label="Aktueller Pflegegrad"
            value={form.pflegegradStatus}
            onChange={(v) => set("pflegegradStatus", v)}
            options={["KEINER", "PFLEGEGRAD_1", "PFLEGEGRAD_2", "PFLEGEGRAD_3", "PFLEGEGRAD_4", "PFLEGEGRAD_5", "BEANTRAGT"].map((v) => ({ value: v, label: v }))}
          />
          <CheckField id="f-einschr" label="Einschränkungen im Alltag vorhanden?" checked={form.einschraenkungenAlltag} onChange={(v) => set("einschraenkungenAlltag", v)} />
          {form.einschraenkungenAlltag && (
            <TextAreaField id="f-einschrDetails" label="Details zu Einschränkungen" value={form.einschraenkungenDetails} onChange={(v) => set("einschraenkungenDetails", v)} className="sm:col-span-2" />
          )}
          <CheckField id="f-schwerb" label="Schwerbehindertenausweis vorhanden?" checked={form.schwerbehindertenausweis} onChange={(v) => set("schwerbehindertenausweis", v)} />
          <CheckField id="f-fruehAbgelehnt" label="Früherer Pflegeantrag abgelehnt / erschwert?" checked={form.fruehererAntragAbgelehnt} onChange={(v) => set("fruehererAntragAbgelehnt", v)} />
          <CheckField id="f-vorvers" label="Pflege-Vorversicherung vorhanden?" checked={form.vorversicherungPflegeVorhanden} onChange={(v) => set("vorversicherungPflegeVorhanden", v)} />
          <SelectField
            id="f-versorgungsart"
            label="Gewünschte Versorgungsart"
            value={form.versorgungsart}
            onChange={(v) => set("versorgungsart", v)}
            options={["AMBULANT_UND_STATIONAER", "NUR_VOLLSTATIONAER", "AMBULANT_ZU_HAUSE"].map((v) => ({ value: v, label: v }))}
          />
          <TextField id="f-monatsrente" label="Gewünschte Monatsrente (€)" type="number" min="0" value={form.gewuenschteMonatsrente} onChange={(v) => set("gewuenschteMonatsrente", v)} />
          <TextField id="f-tagessatz" label="Gewünschter Tagessatz (€)" type="number" min="0" value={form.gewuenschterTagessatz} onChange={(v) => set("gewuenschterTagessatz", v)} />
          <CheckField id="f-dynamik" label="Beitrags-/Leistungsdynamik einschließen?" checked={form.dynamikAktiv} onChange={(v) => set("dynamikAktiv", v)} />
        </Section>
      )}

      {/* KFZ */}
      {form.sparte === "KFZ" && (
        <Section title="Angaben zur KFZ-Versicherung" description="Fahrzeuge und Basis-Jahrespreise werden live aus der Datenbank geladen.">
          <SelectField
            id="f-fin"
            label="Fahrzeug (FIN)"
            required
            error={errors["f-fin"]}
            value={form.fin}
            onChange={handleFahrzeugSelect}
            className="sm:col-span-2"
            options={[
              { value: "", label: "Fahrzeug aus Datenbank wählen…" },
              ...(stamm?.fahrzeuge ?? []).map((f) => ({
                value: f.fin,
                label: `${f.marke} ${f.modell} (${f.antriebsart}) · ${f.fin} · Basis ${EUR.format(f.basisJahrespreis)}`,
              })),
            ]}
          />
          {gewaehltesFahrzeug && (
            <p className="rounded-lg bg-paper p-3 text-xs text-slate sm:col-span-2">
              HSN {gewaehltesFahrzeug.hsn} · TSN {gewaehltesFahrzeug.tsn} · {gewaehltesFahrzeug.leistungKw} kW · Wert{" "}
              {gewaehltesFahrzeug.fahrzeugwert != null ? EUR.format(gewaehltesFahrzeug.fahrzeugwert) : "—"} · Erstzulassung {gewaehltesFahrzeug.erstzulassung}
            </p>
          )}
          <TextField id="f-kennzeichen" label="Amtliches Kennzeichen" value={form.kennzeichen} onChange={(v) => set("kennzeichen", v)} />
          <TextField id="f-km" label="Jährliche Fahrleistung (km)" type="number" min="0" value={form.jahreskilometer} onChange={(v) => set("jahreskilometer", v)} />
          <SelectField
            id="f-stellplatz"
            label="Nächtlicher Stellplatz"
            value={form.stellplatz}
            onChange={(v) => set("stellplatz", v)}
            options={["EINZELGARAGE", "TIEFGARAGE_SAMMELGARAGE", "CARPORT_EIGENES_GRUNDSTUECK", "OEFFENTLICHE_STRASSE"].map((v) => ({ value: v, label: v }))}
          />
          <TextField id="f-juengsterFahrer" label="Geburtsdatum jüngster Fahrer" type="date" hint="Leer = Geburtsdatum des Antragstellers" value={form.juengsterFahrerGeburtsdatum} onChange={(v) => set("juengsterFahrerGeburtsdatum", v)} />
          <TextField id="f-sfHaft" label="Schadenfreiheitsklasse Haftpflicht" value={form.sfKlasseHaftpflicht} onChange={(v) => set("sfKlasseHaftpflicht", v)} />
          {form.tarifvariante === "KFZ_VOLLKASKO" && (
            <TextField id="f-sfVoll" label="Schadenfreiheitsklasse Vollkasko" value={form.sfKlasseVollkasko} onChange={(v) => set("sfKlasseVollkasko", v)} />
          )}
        </Section>
      )}

      {/* Hausrat */}
      {form.sparte === "HAUSRAT" && (
        <Section title="Angaben zur Hausratversicherung">
          <TextField id="f-wohnflaecheQm" label="Wohnfläche (m²)" type="number" min="0" step="1" required error={errors["f-wohnflaecheQm"]} value={form.wohnflaecheQm} onChange={(v) => set("wohnflaecheQm", v)} />
          <SelectField id="f-gebaeudeart" label="Gebäudeart" value={form.gebaeudeart} onChange={(v) => set("gebaeudeart", v)} options={[{ value: "EINFAMILIENHAUS", label: "Einfamilienhaus" }, { value: "REIHENHAUS", label: "Reihenhaus" }, { value: "MEHRFAMILIENHAUS", label: "Mehrfamilienhaus" }]} />
          <SelectField id="f-bauart" label="Bauartklasse" value={form.bauartklasse} onChange={(v) => set("bauartklasse", v)} options={[{ value: "MASSIVBAUWEISE", label: "Massivbauweise" }, { value: "FERTIGHAUS_HOLZ", label: "Fertighaus / Holz" }, { value: "WEICHE_BEDACHUNG", label: "Weiche Bedachung" }]} />
          <SelectField id="f-lage" label="Wohnungslage" value={form.wohnungslage} onChange={(v) => set("wohnungslage", v)} options={[{ value: "ERDGESCHOSS_SOUTERRAIN", label: "Erdgeschoss / Souterrain" }, { value: "OBERE_ETAGEN", label: "Obere Etagen" }]} />
          <SelectField id="f-sicherheit" label="Sicherheitsstandard" value={form.sicherheitsstandard} onChange={(v) => set("sicherheitsstandard", v)} options={[{ value: "KEINER", label: "Keiner" }, { value: "EINBRUCHHEMMENDE_TUEREN_FENSTER", label: "Einbruchhemmende Türen / Fenster" }, { value: "VDS_ALARMANLAGE", label: "VDS-Alarmanlage" }]} />
          <TextField id="f-vorschaedenHr" label="Anzahl Vorschäden" type="number" min="0" step="1" value={form.vorschaedenAnzahl} onChange={(v) => set("vorschaedenAnzahl", v)} />
          {(toNumber(form.vorschaedenAnzahl) ?? 0) > 0 && (
            <TextField id="f-vorschaedenArt" label="Art der Vorschäden" value={form.vorschaedenArt} onChange={(v) => set("vorschaedenArt", v)} />
          )}
          <CheckField id="f-fahrrad" label="Fahrraddiebstahl einschließen?" checked={form.fahrraddiebstahlAktiv} onChange={(v) => set("fahrraddiebstahlAktiv", v)} />
          {form.fahrraddiebstahlAktiv && (
            <TextField id="f-fahrradSumme" label="Versicherungssumme Fahrraddiebstahl (€)" type="number" min="0" step="50" value={form.fahrraddiebstahlSumme} onChange={(v) => set("fahrraddiebstahlSumme", v)} />
          )}
          <CheckField id="f-elementar" label="Elementarschäden einschließen?" checked={form.elementarschaedenAktiv} onChange={(v) => set("elementarschaedenAktiv", v)} />
          <CheckField id="f-glas" label="Glasbruch einschließen?" checked={form.glasbruchAktiv} onChange={(v) => set("glasbruchAktiv", v)} />
        </Section>
      )}

      {/* Privathaftpflicht */}
      {form.sparte === "PRIVATHAFTPFLICHT" && (
        <Section title="Angaben zur Privathaftpflichtversicherung">
          <SelectField id="f-tarifart" label="Tarifart" value={form.tarifart} onChange={(v) => set("tarifart", v)} options={[{ value: "SINGLE", label: "Single" }, { value: "PAAR_FAMILIE", label: "Paar / Familie" }]} />
          <CheckField id="f-schadenfrei" label="Vorversicherung schadenfrei?" checked={form.vorversichererSchadenfrei} onChange={(v) => set("vorversichererSchadenfrei", v)} />
          <CheckField id="f-gekuendigt" label="Vorversicherung durch Versicherer gekündigt?" checked={form.vorversicherungGekuendigt} onChange={(v) => set("vorversicherungGekuendigt", v)} />
          <TextField id="f-vorschadenPhv" label="Anzahl Vorschäden" type="number" min="0" step="1" value={form.vorschadenAnzahl} onChange={(v) => set("vorschadenAnzahl", v)} />
          {(toNumber(form.vorschadenAnzahl) ?? 0) > 0 && (
            <TextField id="f-vorschadenHoehe" label="Gesamtschadenhöhe der Vorschäden (€)" type="number" min="0" step="50" value={form.vorschaedenHoehe} onChange={(v) => set("vorschaedenHoehe", v)} />
          )}
          <CheckField id="f-kleintiere" label="Kleintiere vorhanden?" checked={form.kleintiereVorhanden} onChange={(v) => set("kleintiereVorhanden", v)} />
          <CheckField id="f-ehrenamt" label="Ehrenamtliche Tätigkeit aktiv?" checked={form.ehrenamtAktiv} onChange={(v) => set("ehrenamtAktiv", v)} />
          <CheckField id="f-immobilien" label="Immobilienbesitz vorhanden?" checked={form.immobilienbesitz} onChange={(v) => set("immobilienbesitz", v)} />
        </Section>
      )}

      <div className="flex flex-wrap justify-between gap-3">
        <Button type="button" variant="outline" onClick={() => setForm({ ...INITIAL_FORM, sparte: form.sparte, mitarbeiter: form.mitarbeiter })}>
          Alle Einträge löschen
        </Button>
        <Button type="button" onClick={goToReview} className="gap-1.5">
          Angaben prüfen
          <ArrowRightIcon className="size-4" />
        </Button>
      </div>
    </div>
  )
}

export default function AntragPage() {
  return (
    <Suspense fallback={<div className="wrap py-10 text-sm text-slate">Lade Antragsformular…</div>}>
      <AntragContent />
    </Suspense>
  )
}
