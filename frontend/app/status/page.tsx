"use client"

import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { Suspense, useState } from "react"
import {
  ArrowRightIcon,
  CalendarClockIcon,
  CheckCircle2Icon,
  CheckIcon,
  ClockIcon,
  RotateCcwIcon,
  ShieldCheckIcon,
  XCircleIcon,
  XIcon,
} from "lucide-react"
import { toast } from "sonner"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { BACKEND_SLOTS, CAMUNDA_SLOTS, DEMO_CUSTOMER } from "@/lib/backend-slots"
import { cn } from "@/lib/utils"

const PHASES = [
  {
    nr: 1,
    title: "Eingegangen",
    short: "Antrag & Formular-Payload",
    description:
      "Antragsdaten wurden übermittelt und eine Camunda-8-Prozessinstanz erzeugt.",
  },
  {
    nr: 2,
    title: "Risiko-Prüfung",
    short: "DMN-Regelwerk & Ampel",
    description:
      "Automatische Bewertung nach Spartenregeln (Grün, Gelb oder Rot) sowie ggf. fachliche Prüfung.",
  },
  {
    nr: 3,
    title: "Genehmigung",
    short: "Freigabe & Policierung",
    description:
      "Dunkelverarbeitung bei Grün oder abschließende Entscheidung durch Fachabteilung bzw. Spartenleitung.",
  },
  {
    nr: 4,
    title: "Aktiviert, 14-Tage-Widerruf",
    short: "Police aktiv & Widerrufsfrist",
    description:
      "Der Versicherungsschein ist aktiv. Innerhalb von 14 Tagen kann der Vertrag digital widerrufen oder angepasst werden.",
  },
] as const

interface DemoInstance {
  id: string
  customerId: string
  processInstanceKey: string
  sparte: string
  tarif: string
  coverageNote: string
  monthlyPremium: string
  applicant: string
  risk: "gruen" | "gelb" | "rot"
  outcome: "activated" | "in_review" | "rejected"
  statusShort: string
  riskLabel: string
  currentPhase: 1 | 2 | 3 | 4
  submittedAt: string
  submittedShort: string
  startDate: string
  revocationDaysLeft: number | null
  revocationUntil: string | null
  summaryCue: string
  statusNote: string
  events: {
    time: string
    actor: string
    title: string
    detail: string
    state?: "done" | "rejected"
  }[]
}

const DEMO_INSTANCES: DemoInstance[] = [
  {
    id: "S4Y-2026-04821",
    customerId: DEMO_CUSTOMER.id,
    processInstanceKey: "2251799813689412",
    sparte: "Sach & Hausrat",
    tarif: "Komfort",
    coverageNote: "75.000 € Deckung, 94 m² Wohnfläche in Köln",
    monthlyPremium: "18,40 € / Monat",
    applicant: DEMO_CUSTOMER.name,
    risk: "gruen",
    outcome: "activated",
    statusShort: "Aktiviert",
    riskLabel: "Grün, Dunkelverarbeitung",
    currentPhase: 4,
    submittedAt: "22.11.2026, 09:14 Uhr",
    submittedShort: "22.11.2026",
    startDate: "01.12.2026",
    revocationDaysLeft: 9,
    revocationUntil: "06.12.2026, 23:59 Uhr",
    summaryCue: "Noch 9 Tage Widerruf",
    statusNote:
      "Ihre Police wurde nach grüner Risiko-Einstufung automatisch aktiviert. Die 14-tägige Widerrufsfrist läuft noch 9 Tage bis zum 06.12.2026.",
    events: [
      {
        time: "22.11.2026, 09:14",
        actor: "Kundenportal",
        title: "Antrag eingegangen",
        detail: "Self-Service-Antrag (camunda-form:sach-risiko-v1) übermittelt.",
      },
      {
        time: "22.11.2026, 09:14",
        actor: "System (DMN)",
        title: "Risikoprüfung abgeschlossen: Grün",
        detail: "0 Vorschäden in 5 Jahren, Standard-Deckungssumme im Regelrahmen.",
      },
      {
        time: "22.11.2026, 09:15",
        actor: "System (Policierung)",
        title: "Automatische Genehmigung & Policierung",
        detail: "Versicherungsschein S4Y-2026-04821 erstellt.",
      },
      {
        time: "22.11.2026, 09:15",
        actor: "System (Camunda 8)",
        title: "Police aktiviert, 14-Tage-Timer gestartet",
        detail: "Widerrufsfrist läuft über msg_widerruf bis 06.12.2026 um 23:59 Uhr.",
      },
    ],
  },
  {
    id: "S4Y-2026-04839",
    customerId: DEMO_CUSTOMER.id,
    processInstanceKey: "2251799813690184",
    sparte: "KFZ-Versicherung",
    tarif: "Vollkasko",
    coverageNote: "VW ID.4, 15.000 km/Jahr, SB 300 € / 150 €",
    monthlyPremium: "64,90 € / Monat",
    applicant: DEMO_CUSTOMER.name,
    risk: "gelb",
    outcome: "in_review",
    statusShort: "In Prüfung",
    riskLabel: "Gelb, Prüfung durch Spartenleiter",
    currentPhase: 2,
    submittedAt: "25.11.2026, 15:22 Uhr",
    submittedShort: "25.11.2026",
    startDate: "01.01.2027",
    revocationDaysLeft: null,
    revocationUntil: null,
    summaryCue: "Beim Spartenleiter KFZ",
    statusNote:
      "Ihr Antrag liegt beim Spartenleiter KFZ zur Risikoprüfung (Abgleich SF-Klasse 12 und E-Fahrzeug-Akkuschutz). Eine Rückmeldung erfolgt voraussichtlich bis zum 30.11.2026.",
    events: [
      {
        time: "25.11.2026, 15:22",
        actor: "Kundenportal",
        title: "Antrag eingegangen",
        detail: "Self-Service-Antrag (camunda-form:kfz-risiko-v1) übermittelt.",
      },
      {
        time: "25.11.2026, 15:22",
        actor: "System (DMN)",
        title: "Risiko-Einstufung: Gelb",
        detail: "SF-Klassen-Übernahme (SF 12) und Akkuschutz erfordern eine fachliche Freigabe.",
      },
      {
        time: "26.11.2026, 08:40",
        actor: "Spartenleiter KFZ",
        title: "Zur Risikoprüfung übernommen",
        detail: "Abgleich der SF-Klassen-Bescheinigung läuft, Rückmeldung bis 30.11.2026 vorgesehen.",
      },
    ],
  },
  {
    id: "S4Y-2026-04804",
    customerId: DEMO_CUSTOMER.id,
    processInstanceKey: "2251799813687901",
    sparte: "Gesundheit & Zusatz",
    tarif: "Stationär Plus",
    coverageNote: "Einbettzimmer und Wahlarzt",
    monthlyPremium: "52,80 € / Monat (kalkuliert)",
    applicant: DEMO_CUSTOMER.name,
    risk: "rot",
    outcome: "rejected",
    statusShort: "Abgelehnt",
    riskLabel: "Rot, Abgelehnt",
    currentPhase: 3,
    submittedAt: "19.11.2026, 14:10 Uhr",
    submittedShort: "19.11.2026",
    startDate: "Kein Vertragsbeginn",
    revocationDaysLeft: null,
    revocationUntil: null,
    summaryCue: "Abgelehnt am 21.11.2026",
    statusNote:
      "Ihr Antrag wurde nach Einzelfallprüfung durch die Fachleitung Gesundheit am 21.11.2026 abgelehnt (zwei stationäre Aufenthalte in den letzten 3 Jahren). Alternativ steht Ihnen der Tarif Zahn 90 offen.",
    events: [
      {
        time: "19.11.2026, 14:10",
        actor: "Kundenportal",
        title: "Antrag eingegangen",
        detail: "Self-Service-Antrag (camunda-form:gesundheit-risiko-v1) übermittelt.",
      },
      {
        time: "19.11.2026, 14:10",
        actor: "System (DMN)",
        title: "Risiko-Einstufung: Rot",
        detail: "Zwei stationäre Aufenthalte in den letzten 3 Jahren liegen außerhalb der Regelannahme.",
      },
      {
        time: "20.11.2026, 10:15",
        actor: "Fachleitung Gesundheit",
        title: "Einzelfallprüfung durchgeführt",
        detail: "Prüfung der Gesundheitsangaben anhand der Annahmerichtlinien abgeschlossen.",
      },
      {
        time: "21.11.2026, 11:20",
        actor: "Fachleitung Gesundheit",
        title: "Antrag abgelehnt",
        detail: "Kein Versicherungsvertrag zustande gekommen, schriftliche Begründung bereitgestellt.",
        state: "rejected",
      },
    ],
  },
]

function RiskBadge({ risk, label }: { risk: DemoInstance["risk"]; label: string }) {
  const styles =
    risk === "gruen"
      ? "bg-risk-green-tint text-risk-green"
      : risk === "gelb"
        ? "bg-risk-amber-tint text-ink"
        : "bg-risk-red-tint text-ink"
  const dot =
    risk === "gruen"
      ? "bg-risk-green"
      : risk === "gelb"
        ? "bg-risk-amber-dot"
        : "bg-[var(--status-danger)]"

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold",
        styles
      )}
    >
      <span className={cn("size-1.5 rounded-full", dot)} aria-hidden="true" />
      {label}
    </span>
  )
}

function StatusPageInner() {
  const searchParams = useSearchParams()
  const rawInstanceKey = searchParams.get("instanceKey")?.trim() ?? ""
  const liveInstanceKey = /^\d+$/.test(rawInstanceKey) ? rawInstanceKey : null
  const liveSparte =
    searchParams.get("sparte")?.trim() || "Gesundheit & Zusatz"
  const liveTarif = searchParams.get("tarif")?.trim() || null

  const [selectedId, setSelectedId] = useState<string>(DEMO_INSTANCES[0].id)
  const instance =
    DEMO_INSTANCES.find((d) => d.id === selectedId) ?? DEMO_INSTANCES[0]

  const isRejected = instance.outcome === "rejected"
  const isActivated = instance.outcome === "activated"
  const progressRatio = (instance.currentPhase - 1) / (PHASES.length - 1)

  return (
    <div className="wrap py-10 md:py-14">
      {/* Ruhiger Kopfbereich */}
      <div className="border-b border-line pb-8">
        <p className="eyebrow">
          <b className="text-ink">01</b> Live-Status
        </p>
        <h1 className="mt-2 font-display text-[length:var(--fs-fluid-h1)] leading-[var(--lh-heading)] text-ink">
          Live-Status Ihrer Anträge
        </h1>
        <p className="mt-2 max-w-[var(--container-prose)] text-sm leading-relaxed text-slate">
          Sie sehen ausschließlich Ihre eigenen Versicherungsanträge vom Eingang
          über die Risiko-Prüfung bis zur Entscheidung und der 14-tägigen
          Widerrufsfrist.
        </p>
        <p className="mt-4 font-mono text-xs tabular text-slate">
          Kundenkonto: {DEMO_CUSTOMER.name} ({DEMO_CUSTOMER.id}), Datenquelle:{" "}
          {BACKEND_SLOTS.displayHost} ({BACKEND_SLOTS.endpoints.listOwnProcesses})
        </p>
      </div>

      {liveInstanceKey && (
        <section
          aria-label="Live gestarteter Vorgang"
          className="mt-8 rounded-lg border border-emerald bg-surface p-5 shadow-rest"
        >
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-tint px-2.5 py-0.5 text-xs font-semibold text-emerald-tint-fg">
                  <CheckCircle2Icon className="size-3.5" aria-hidden="true" />
                  Live gestartet
                </span>
                <span className="font-mono text-xs text-slate">
                  Prozess: {CAMUNDA_SLOTS.onboardingProcessId}
                </span>
              </div>
              <h2 className="mt-2.5 text-base font-semibold text-ink">
                Prozessinstanz erfolgreich in Camunda 8 gestartet
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-slate">
                Ihr Antrag wurde über{" "}
                <code className="font-mono">{BACKEND_SLOTS.displayHost}</code>{" "}
                live an die Engine übergeben. Die drei Vorgänge darunter bleiben
                unverändert als Beispielszenarien zur Veranschaulichung
                eingeblendet.
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="shrink-0"
              nativeButton={false}
              render={<Link href="/status" />}
            >
              Hinweis ausblenden
            </Button>
          </div>

          <dl className="mt-4 grid gap-4 border-t border-line pt-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <dt className="text-xs text-slate">Process Instance Key</dt>
              <dd className="mt-1 font-mono text-xs font-semibold tabular text-ink">
                {liveInstanceKey}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate">Status</dt>
              <dd className="mt-1 font-mono text-xs font-medium text-ink">
                Eingegangen
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate">Sparte</dt>
              <dd className="mt-1 text-xs font-medium text-ink">
                {liveTarif ? `${liveSparte}, ${liveTarif}` : liveSparte}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate">Übergabe-Endpunkt</dt>
              <dd className="mt-1 font-mono text-xs text-ink">
                {BACKEND_SLOTS.endpoints.createApplication}
              </dd>
            </div>
          </dl>
        </section>
      )}

      {/* Kompakte 3-spaltige Vorgangs-Auswahlleiste mit Haarlinien */}
      <section aria-label="Meine eigenen Vorgänge" className="mt-8">
        <div className="overflow-hidden rounded-lg border border-line bg-surface shadow-rest">
          <div className="grid divide-y divide-line lg:grid-cols-3 lg:divide-x lg:divide-y-0">
            {DEMO_INSTANCES.map((item) => {
              const active = item.id === instance.id
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedId(item.id)}
                  className={cn(
                    "relative min-h-11 w-full cursor-pointer text-left transition-colors duration-150 outline-none focus-visible:ring-inset",
                    active ? "bg-tint/80" : "bg-surface hover:bg-tint/45"
                  )}
                >
                  <span
                    className={cn(
                      "block h-[3px] w-full",
                      active ? "bg-emerald" : "bg-transparent"
                    )}
                    aria-hidden="true"
                  />
                  <div className="p-5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold tabular text-ink">
                        {item.id}
                      </span>
                      <RiskBadge risk={item.risk} label={item.statusShort} />
                    </div>
                    <p className="mt-2.5 text-sm font-semibold text-ink">
                      {item.sparte}, {item.tarif}
                    </p>
                    <p className="mt-0.5 font-mono text-xs tabular text-slate">
                      {item.monthlyPremium}
                    </p>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-2.5 text-xs text-slate">
                      <span className="tabular">
                        Eingereicht {item.submittedShort}
                      </span>
                      <span className="font-medium text-ink">
                        {item.summaryCue}
                      </span>
                    </div>
                  </div>
                </button>
              )
            })}
          </div>
        </div>
      </section>

      {/* Aufgeräumte Detailansicht des gewählten Vorgangs */}
      <section
        aria-label="Detailansicht und Prozessfortschritt"
        className="mt-8 rounded-lg border border-line bg-surface p-6 shadow-rest md:p-8"
      >
        <div className="flex flex-col justify-between gap-4 pb-6 md:flex-row md:items-start">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-mono text-base font-semibold tabular text-ink">
                {instance.id}
              </span>
              <RiskBadge risk={instance.risk} label={instance.riskLabel} />
            </div>
            <p className="mt-2 text-base font-semibold text-ink">
              {instance.sparte}, {instance.tarif}
            </p>
            <p className="mt-0.5 text-sm text-slate">{instance.coverageNote}</p>
          </div>
          <div className="text-left md:text-right">
            <p className="text-xs text-slate">Aktuelle Station</p>
            <p className="mt-0.5 text-sm font-semibold text-ink">
              Phase {instance.currentPhase} von 4:{" "}
              {isRejected
                ? "Entscheidung, Abgelehnt"
                : PHASES[instance.currentPhase - 1].title}
            </p>
          </div>
        </div>

        {/* 4er-Eckdatenleiste im CBS DataList-Stil */}
        <dl className="grid gap-4 border-y border-line py-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <dt className="text-xs text-slate">Eingereicht am</dt>
            <dd className="mt-1 font-mono text-xs font-medium tabular text-ink">
              {instance.submittedAt}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate">Versicherungsbeginn</dt>
            <dd className="mt-1 font-mono text-xs font-medium tabular text-ink">
              {instance.startDate}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate">Beitrag</dt>
            <dd className="mt-1 font-mono text-xs font-medium tabular text-ink">
              {instance.monthlyPremium}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate">Camunda Instance Key</dt>
            <dd className="mt-1 font-mono text-xs tabular text-ink">
              {instance.processInstanceKey}
            </dd>
          </div>
        </dl>

        {/* 4-Phasen StatusTimeline */}
        <div className="mt-8">
          <div className="relative hidden md:block">
            <div className="absolute top-4 right-8 left-8 h-[3px] rounded-full bg-line" />
            <div
              style={{ transform: `scaleX(${progressRatio})` }}
              className={cn(
                "track-fill absolute top-4 right-8 left-8 h-[3px] origin-left rounded-full",
                isRejected ? "bg-[var(--status-danger)]" : "brand-bar"
              )}
            />
          </div>

          <ol
            aria-label="Prozessfortschritt"
            className="relative grid gap-6 md:grid-cols-4 md:gap-4"
          >
            {PHASES.map((phase) => {
              const isRejectedStep = isRejected && phase.nr === 3
              const isSkippedAfterRejection = isRejected && phase.nr === 4
              const isDone =
                !isRejectedStep &&
                !isSkippedAfterRejection &&
                (instance.currentPhase > phase.nr ||
                  (isActivated && phase.nr === 4))
              const isCurrent =
                !isRejected && !isActivated && instance.currentPhase === phase.nr

              const state = isRejectedStep
                ? "rejected"
                : isDone
                  ? "done"
                  : isCurrent
                    ? "current"
                    : "open"

              const title = isRejectedStep
                ? "Entscheidung: Abgelehnt"
                : isSkippedAfterRejection
                  ? "Aktivierung entfällt"
                  : phase.title

              const short = isRejectedStep
                ? "Antrag nicht angenommen"
                : isSkippedAfterRejection
                  ? "Kein Vertrag abgeschlossen"
                  : phase.short

              const description = isRejectedStep
                ? "Nach Einzelfallprüfung durch die Fachleitung konnte der gewünschte Tarif nicht policiert werden."
                : isSkippedAfterRejection
                  ? "Eine Policierung und 14-tägige Widerrufsfrist finden nicht statt."
                  : phase.description

              return (
                <li
                  key={phase.nr}
                  data-state={state}
                  aria-current={isCurrent || isRejectedStep ? "step" : undefined}
                  className="relative flex gap-3.5 md:flex-col"
                >
                  <span
                    className={cn(
                      "relative z-10 grid size-8 shrink-0 place-items-center rounded-full font-mono text-xs font-semibold transition-colors duration-200",
                      isRejectedStep
                        ? "border-2 border-[var(--status-danger)] bg-risk-red-tint text-ink"
                        : isDone
                          ? "bg-primary text-primary-foreground"
                          : isCurrent
                            ? "border-2 border-emerald bg-emerald-tint text-emerald-tint-fg ring-4 ring-emerald-tint/60"
                            : "border border-line-strong bg-surface text-slate"
                    )}
                  >
                    {isRejectedStep ? (
                      <XIcon className="size-4" aria-hidden="true" />
                    ) : isDone ? (
                      <CheckIcon className="size-4" aria-hidden="true" />
                    ) : (
                      phase.nr
                    )}
                  </span>
                  <div>
                    <h2
                      className={cn(
                        "text-sm font-semibold",
                        isDone || isCurrent || isRejectedStep
                          ? "text-ink"
                          : "text-slate"
                      )}
                    >
                      {title}
                    </h2>
                    <p className="mt-0.5 text-xs font-medium text-slate">
                      {short}
                    </p>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate">
                      {description}
                    </p>
                  </div>
                </li>
              )
            })}
          </ol>
        </div>

        {/* Zustandsbezogene Status-Meldung ohne verschachtelte Karte */}
        <div className="mt-8 flex flex-col justify-between gap-4 border-t border-line pt-6 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            {isRejected ? (
              <XCircleIcon
                className="mt-0.5 size-5 shrink-0 text-[var(--status-danger)]"
                aria-hidden="true"
              />
            ) : instance.outcome === "in_review" ? (
              <ClockIcon
                className="mt-0.5 size-5 shrink-0 text-risk-amber"
                aria-hidden="true"
              />
            ) : (
              <ShieldCheckIcon
                className="mt-0.5 size-5 shrink-0 text-emerald"
                aria-hidden="true"
              />
            )}
            <p className="text-sm leading-relaxed text-ink">
              {instance.statusNote}
            </p>
          </div>
          {instance.revocationDaysLeft !== null && (
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-emerald-tint px-3.5 py-1.5 font-mono text-xs font-medium tabular text-emerald-tint-fg">
              <CalendarClockIcon className="size-3.5" aria-hidden="true" />
              Noch {instance.revocationDaysLeft} Tage Widerrufsfrist
            </span>
          )}
        </div>
      </section>

      {/* Unterer 7/5-Split: links Ereignisprotokoll, rechts Widerrufs-/Retention-Platzhalter */}
      <div className="mt-8 grid items-start gap-8 lg:grid-cols-12">
        {/* Zeitstempel-Verlauf */}
        <section
          aria-label="Prozess-Protokoll"
          className="rounded-lg border border-line bg-surface p-6 shadow-rest lg:col-span-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-4">
            <h2 className="text-base font-semibold text-ink">
              Ereignisprotokoll der Prozessinstanz
            </h2>
            <span className="font-mono text-xs text-slate">
              Beispieldaten, Camunda 8 Prozessstatus
            </span>
          </div>

          <ol
            aria-label="Ereignisprotokoll der Prozessinstanz"
            className="mt-5 space-y-4"
          >
            {instance.events.map((ev) => {
              const eventRejected = ev.state === "rejected"
              return (
                <li
                  key={`${ev.time}-${ev.title}`}
                  data-state={eventRejected ? "rejected" : "done"}
                  className="flex items-start gap-3.5 border-b border-line pb-4 last:border-b-0 last:pb-0"
                >
                  <span
                    className={cn(
                      "mt-0.5 grid size-6 shrink-0 place-items-center rounded-full",
                      eventRejected
                        ? "bg-risk-red-tint text-ink"
                        : "bg-emerald-tint text-emerald-tint-fg"
                    )}
                  >
                    {eventRejected ? (
                      <XIcon className="size-3.5" aria-hidden="true" />
                    ) : (
                      <CheckIcon className="size-3.5" aria-hidden="true" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="text-sm font-semibold text-ink">
                        {ev.title}
                      </p>
                      <time className="font-mono text-xs tabular text-slate">
                        {ev.time}
                      </time>
                    </div>
                    <p className="mt-0.5 font-mono text-[0.75rem] text-slate">
                      Stelle: {ev.actor}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-slate">
                      {ev.detail}
                    </p>
                  </div>
                </li>
              )
            })}
          </ol>
        </section>

        {/* Platzhalter-Bereich für 14-Tage-Widerruf & Retention */}
        <aside className="space-y-6 lg:col-span-5">
          <div className="rounded-lg border border-dashed border-line-strong bg-tint/75 p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <RotateCcwIcon className="size-4 text-slate" aria-hidden="true" />
                <h2 className="text-base font-semibold text-ink">
                  14-Tage-Widerruf & Retention-Option
                </h2>
              </div>
              <Badge variant="outline" className="bg-surface font-mono text-xs">
                Message: {CAMUNDA_SLOTS.revocationMessageName}
              </Badge>
            </div>

            <p className="mt-2.5 text-sm leading-relaxed text-slate">
              Nach Aktivierung der Police läuft in Camunda 8 ein 14-Tage-Timer
              (Boundary Event). In diesem Bereich wird später das Formular für
              den digitalen Widerruf bzw. ein Tarif-Anpassungsangebot
              (Retention) eingehängt.
            </p>

            <dl className="mt-4 grid grid-cols-2 gap-3 border-y border-line py-3.5 text-xs">
              <div>
                <dt className="text-slate">Widerrufsstatus</dt>
                <dd className="mt-0.5 font-medium text-ink">
                  {isActivated && instance.revocationDaysLeft !== null
                    ? `Aktiv (noch ${instance.revocationDaysLeft} Tage bis ${instance.revocationUntil})`
                    : isRejected
                      ? "Nicht erforderlich (kein Vertrag)"
                      : "Startet nach Aktivierung"}
                </dd>
              </div>
              <div>
                <dt className="text-slate">Camunda-Form-Slot</dt>
                <dd className="mt-0.5 font-mono text-ink">
                  {CAMUNDA_SLOTS.revocationFormKey}
                </dd>
              </div>
              <div className="col-span-2 border-t border-line pt-2.5">
                <dt className="text-slate">
                  Backend-Slot ({BACKEND_SLOTS.displayHost})
                </dt>
                <dd className="mt-0.5 font-mono text-ink">
                  {BACKEND_SLOTS.endpoints.revokeProcess}
                </dd>
              </div>
            </dl>

            <div className="mt-4 flex flex-wrap gap-2.5">
              <Button
                variant="outline"
                size="sm"
                disabled={!isActivated}
                onClick={() =>
                  toast.info("Retention-Angebot (Platzhalter)", {
                    description: `Öffnet nach Backend-Anbindung (${BACKEND_SLOTS.displayHost}) den Tarifwechsel- bzw. Rückgewinnungsschritt.`,
                  })
                }
              >
                Tarif anpassen (Retention-Vorschau)
              </Button>
              <Button
                variant="destructive"
                size="sm"
                disabled={!isActivated}
                onClick={() =>
                  toast.warning("Widerrufs-Signal noch nicht angebunden", {
                    description: `Prüft über ${BACKEND_SLOTS.displayHost} (${BACKEND_SLOTS.endpoints.revokeProcess}) das Besitzrecht und sendet die Camunda-Message '${CAMUNDA_SLOTS.revocationMessageName}'.`,
                  })
                }
              >
                Vertrag widerrufen (Platzhalter)
              </Button>
            </div>

            {!isActivated && (
              <p className="mt-3 text-xs text-slate">
                {isRejected
                  ? "Für abgelehnte Anträge ist kein Widerruf erforderlich."
                  : "Erst nach Aktivierung der Police verfügbar."}
              </p>
            )}
          </div>

          <div className="rounded-lg border border-line bg-surface p-5 shadow-rest">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-sm font-semibold text-ink">
                  Weiteren Versicherungsschutz beantragen
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-slate">
                  Möchten Sie eine weitere Sparte absichern? Ihre Stammdaten
                  werden im Self-Service geführt erfasst.
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="shrink-0"
                nativeButton={false}
                render={<Link href="/antrag" />}
              >
                Neuen Antrag starten
                <ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
              </Button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}

export default function StatusPage() {
  return (
    <Suspense
      fallback={
        <div className="wrap py-10 md:py-14">
          <div className="h-10 w-72 rounded-md bg-tint" />
        </div>
      }
    >
      <StatusPageInner />
    </Suspense>
  )
}
