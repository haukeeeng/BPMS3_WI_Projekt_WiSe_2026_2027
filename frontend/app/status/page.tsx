"use client"

import Link from "next/link"
import { useState } from "react"
import {
  ArrowRightIcon,
  CalendarClockIcon,
  CheckIcon,
  RotateCcwIcon,
  ShieldCheckIcon,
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
      "Dunkelverarbeitung bei Grün oder abschließende Freigabe durch unsere Fachabteilung bzw. Spartenleitung.",
  },
  {
    nr: 4,
    title: "Aktiviert · 14-Tage-Widerruf",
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
  applicant: string
  risk: "gruen" | "gelb" | "rot"
  riskLabel: string
  currentPhase: 1 | 2 | 3 | 4
  submittedAt: string
  startDate: string
  revocationDaysLeft: number | null
  statusNote: string
  events: { time: string; title: string; detail: string }[]
}

const DEMO_INSTANCES: DemoInstance[] = [
  {
    id: "S4Y-2026-04821",
    customerId: DEMO_CUSTOMER.id,
    processInstanceKey: "2251799813689412",
    sparte: "Sach & Hausrat",
    tarif: "Komfort · 75.000 €",
    applicant: DEMO_CUSTOMER.name,
    risk: "gruen",
    riskLabel: "Grün · Dunkelverarbeitung",
    currentPhase: 4,
    submittedAt: "21.11.2026, 09:14 Uhr",
    startDate: "01.12.2026",
    revocationDaysLeft: 12,
    statusNote:
      "Ihre Police wurde nach grüner Risiko-Einstufung automatisch aktiviert. Die 14-tägige Widerrufsfrist läuft noch 12 Tage.",
    events: [
      {
        time: "21.11.2026 · 09:14",
        title: "Antrag eingegangen",
        detail: "Self-Service-Antrag (camunda-form:sach-risiko-v1) übermittelt.",
      },
      {
        time: "21.11.2026 · 09:14",
        title: "DMN-Risiko-Prüfung abgeschlossen",
        detail: "Einstufung Grün (0 Vorschäden, Standarddeckung).",
      },
      {
        time: "21.11.2026 · 09:15",
        title: "Automatische Genehmigung & Policierung",
        detail: "Versicherungsschein S4Y-2026-04821 erstellt.",
      },
      {
        time: "21.11.2026 · 09:15",
        title: "Police aktiviert · 14-Tage-Timer gestartet",
        detail: "Widerrufsfrist endet am 05.12.2026 um 23:59 Uhr.",
      },
    ],
  },
  {
    id: "S4Y-2026-04839",
    customerId: DEMO_CUSTOMER.id,
    processInstanceKey: "2251799813690184",
    sparte: "KFZ-Versicherung",
    tarif: "Vollkasko · E-Fahrzeug",
    applicant: DEMO_CUSTOMER.name,
    risk: "gelb",
    riskLabel: "Gelb · Fachprüfung läuft",
    currentPhase: 2,
    submittedAt: "23.11.2026, 08:42 Uhr",
    startDate: "01.12.2026",
    revocationDaysLeft: null,
    statusNote:
      "Ihr Antrag befindet sich in der erweiterten Risiko-Prüfung durch unsere Fachabteilung (Abgleich der SF-Klassen-Bescheinigung).",
    events: [
      {
        time: "23.11.2026 · 08:42",
        title: "Antrag eingegangen",
        detail: "Self-Service-Antrag (camunda-form:kfz-risiko-v1) übermittelt.",
      },
      {
        time: "23.11.2026 · 08:42",
        title: "Risiko-Einstufung: Gelb",
        detail: "SF-Klassen-Nachweis wird von unserer Fachabteilung geprüft.",
      },
    ],
  },
  {
    id: "S4Y-2026-04804",
    customerId: DEMO_CUSTOMER.id,
    processInstanceKey: "2251799813687901",
    sparte: "Gesundheit & Zusatz",
    tarif: "Stationär Plus",
    applicant: DEMO_CUSTOMER.name,
    risk: "rot",
    riskLabel: "Rot · Erweiterte Fachprüfung",
    currentPhase: 3,
    submittedAt: "20.11.2026, 14:10 Uhr",
    startDate: "01.01.2027",
    revocationDaysLeft: null,
    statusNote:
      "Die Vorprüfung ist abgeschlossen. Ihr Antrag liegt zur abschließenden Freigabe bei der Fachleitung Gesundheit.",
    events: [
      {
        time: "20.11.2026 · 14:10",
        title: "Antrag eingegangen",
        detail: "Self-Service-Antrag (camunda-form:gesundheit-risiko-v1) übermittelt.",
      },
      {
        time: "20.11.2026 · 14:11",
        title: "Risiko-Einstufung: Rot",
        detail: "Angaben zur Vorbehandlung erfordern eine erweiterte fachliche Prüfung.",
      },
      {
        time: "22.11.2026 · 11:20",
        title: "Vorprüfung abgeschlossen",
        detail: "Unterlagen vollständig – Vorgang liegt zur abschließenden Freigabe vor.",
      },
    ],
  },
]

function RiskPill({ risk, label }: { risk: DemoInstance["risk"]; label: string }) {
  const styles =
    risk === "gruen"
      ? "bg-risk-green-tint text-risk-green"
      : risk === "gelb"
        ? "bg-risk-amber-tint text-risk-amber"
        : "bg-risk-red-tint text-risk-red"
  const dot =
    risk === "gruen"
      ? "bg-risk-green"
      : risk === "gelb"
        ? "bg-risk-amber-dot"
        : "bg-risk-red"

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium",
        styles
      )}
    >
      <span className={cn("size-1.5 rounded-full", dot)} />
      {label}
    </span>
  )
}

export default function StatusPage() {
  const [selectedId, setSelectedId] = useState<string>(DEMO_INSTANCES[0].id)
  const instance =
    DEMO_INSTANCES.find((d) => d.id === selectedId) ?? DEMO_INSTANCES[0]

  const progressRatio = (instance.currentPhase - 1) / (PHASES.length - 1)

  return (
    <div className="wrap py-10 md:py-14">
      {/* Kopfbereich & Auswahl eigener Vorgänge */}
      <div className="flex flex-col justify-between gap-4 border-b border-line pb-8 lg:flex-row lg:items-end">
        <div>
          <h1 className="font-display text-[clamp(1.875rem,3vw,2.625rem)] leading-[1.12] text-ink">
            Live-Status Ihres Antrags
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate">
            Verfolgen Sie ausschließlich Ihre eigenen Versicherungsanträge vom
            Eingang über die Risiko-Prüfung bis zur Aktivierung und der
            14-tägigen Widerrufsfrist.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
            <Badge variant="outline" className="font-mono tabular">
              Kundenkonto: {DEMO_CUSTOMER.name} ({DEMO_CUSTOMER.id})
            </Badge>
            <Badge variant="secondary" className="font-mono">
              {BACKEND_SLOTS.displayHost} ·{" "}
              {BACKEND_SLOTS.endpoints.listOwnProcesses} (nur eigene Vorgänge)
            </Badge>
          </div>
        </div>

        {/* Auswahl zwischen den eigenen Beispiel-Vorgängen der angemeldeten Kundin */}
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-line bg-surface p-1.5">
          <span className="px-2 text-xs text-slate">Meine Vorgänge:</span>
          {DEMO_INSTANCES.map((item) => {
            const active = item.id === instance.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedId(item.id)}
                className={cn(
                  "cursor-pointer rounded-lg px-2.5 py-1.5 font-mono text-xs tabular transition-colors duration-150",
                  active
                    ? "bg-navy text-white"
                    : "text-slate hover:bg-tint hover:text-ink"
                )}
              >
                {item.id}
              </button>
            )
          })}
        </div>
      </div>

      {/* Hauptkarte: Sendungs-/Vorgangs-Tracker */}
      <section
        aria-label="Prozessfortschritt"
        className="mt-8 rounded-xl border border-line bg-surface p-6 shadow-rest md:p-8"
      >
        <div className="flex flex-col justify-between gap-4 border-b border-line pb-6 md:flex-row md:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-mono text-base font-semibold text-ink">
                {instance.id}
              </span>
              <RiskPill risk={instance.risk} label={instance.riskLabel} />
              <Badge variant="outline" className="font-mono text-xs">
                Instance Key: {instance.processInstanceKey}
              </Badge>
            </div>
            <p className="mt-1.5 text-sm text-slate">
              {instance.sparte} ({instance.tarif}) · Kundin:{" "}
              <strong className="font-medium text-ink">
                {instance.applicant}
              </strong>{" "}
              <span className="font-mono text-xs tabular">
                ({instance.customerId})
              </span>
            </p>
          </div>
          <div className="text-left md:text-right">
            <p className="text-xs text-slate">Aktuelle Station</p>
            <p className="mt-0.5 text-sm font-semibold text-ink">
              Phase {instance.currentPhase} von 4 ·{" "}
              {PHASES[instance.currentPhase - 1].title}
            </p>
          </div>
        </div>

        {/* Horizontale Phasen-Leiste auf Desktop, vertikal auf Mobil */}
        <div className="mt-8">
          <div className="relative hidden md:block">
            <div className="absolute top-4 right-8 left-8 h-0.5 bg-line" />
            <div
              style={{ transform: `scaleX(${progressRatio})` }}
              className="track-fill absolute top-4 right-8 left-8 h-0.5 origin-left bg-emerald"
            />
          </div>

          <ol className="relative grid gap-6 md:grid-cols-4 md:gap-4">
            {PHASES.map((phase) => {
              const isDone = instance.currentPhase > phase.nr
              const isCurrent = instance.currentPhase === phase.nr
              return (
                <li key={phase.nr} className="relative flex gap-3.5 md:flex-col">
                  <span
                    className={cn(
                      "relative z-10 grid size-8 shrink-0 place-items-center rounded-full font-mono text-xs font-semibold transition-colors duration-200",
                      isDone
                        ? "bg-emerald text-white"
                        : isCurrent
                          ? "border-2 border-emerald bg-emerald-tint text-emerald-deep ring-4 ring-emerald-tint/60"
                          : "border border-line-strong bg-surface text-slate"
                    )}
                  >
                    {isDone ? <CheckIcon className="size-4" /> : phase.nr}
                  </span>
                  <div>
                    <div className="flex items-center gap-2">
                      <h2
                        className={cn(
                          "text-sm font-semibold",
                          isDone || isCurrent ? "text-ink" : "text-slate"
                        )}
                      >
                        {phase.title}
                      </h2>
                    </div>
                    <p className="mt-0.5 text-xs font-medium text-slate">
                      {phase.short}
                    </p>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate">
                      {phase.description}
                    </p>
                  </div>
                </li>
              )
            })}
          </ol>
        </div>

        {/* Aktuelle Status-Meldung */}
        <div className="mt-8 flex flex-col justify-between gap-4 rounded-xl border border-line bg-paper p-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <ShieldCheckIcon className="mt-0.5 size-5 shrink-0 text-emerald" />
            <p className="text-sm leading-relaxed text-ink">
              {instance.statusNote}
            </p>
          </div>
          {instance.revocationDaysLeft !== null && (
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-emerald-tint px-3 py-1.5 font-mono text-xs font-medium tabular text-emerald-deep">
              <CalendarClockIcon className="size-3.5" />
              Noch {instance.revocationDaysLeft} Tage Widerrufsfrist
            </span>
          )}
        </div>
      </section>

      {/* Unterer Bereich: links Ereignisprotokoll, rechts Widerrufs-/Retention-Platzhalter */}
      <div className="mt-8 grid items-start gap-8 lg:grid-cols-12">
        {/* Zeitstempel-Verlauf */}
        <section
          aria-label="Prozess-Protokoll"
          className="rounded-xl border border-line bg-surface p-6 shadow-rest lg:col-span-7"
        >
          <div className="flex items-center justify-between border-b border-line pb-4">
            <h2 className="text-base font-semibold text-ink">
              Ereignisprotokoll der Prozessinstanz
            </h2>
            <span className="font-mono text-xs text-slate">
              Beispieldaten · Camunda 8 Prozessstatus
            </span>
          </div>

          <ol className="mt-5 space-y-4">
            {instance.events.map((ev) => (
              <li
                key={ev.title}
                className="flex items-start gap-3.5 border-b border-line pb-4 last:border-b-0 last:pb-0"
              >
                <span className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-emerald-tint text-emerald-deep">
                  <CheckIcon className="size-3.5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <p className="text-sm font-semibold text-ink">{ev.title}</p>
                    <time className="font-mono text-xs tabular text-slate">
                      {ev.time}
                    </time>
                  </div>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate">
                    {ev.detail}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        {/* Dezenter Platzhalter-Bereich für 14-Tage-Widerruf & Retention */}
        <aside className="space-y-6 lg:col-span-5">
          <div className="rounded-xl border border-dashed border-line-strong bg-tint/75 p-6">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <RotateCcwIcon className="size-4 text-slate" />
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

            <dl className="mt-4 grid grid-cols-2 gap-3 rounded-lg border border-line bg-surface p-3.5 text-xs">
              <div>
                <dt className="text-slate">Widerrufsstatus</dt>
                <dd className="mt-0.5 font-medium text-ink">
                  {instance.revocationDaysLeft !== null
                    ? `Aktiv (${instance.revocationDaysLeft} Tage offen)`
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
                onClick={() =>
                  toast.warning("Widerrufs-Signal noch nicht angebunden", {
                    description: `Prüft über ${BACKEND_SLOTS.displayHost} (${BACKEND_SLOTS.endpoints.revokeProcess}) das Besitzrecht und sendet die Camunda-Message '${CAMUNDA_SLOTS.revocationMessageName}'.`,
                  })
                }
              >
                Vertrag widerrufen (Platzhalter)
              </Button>
            </div>
          </div>

          <div className="rounded-xl border border-line bg-surface p-5 shadow-rest">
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
                <ArrowRightIcon data-icon="inline-end" />
              </Button>
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}
