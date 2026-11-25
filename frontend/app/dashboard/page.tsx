"use client"

import Link from "next/link"
import { useState } from "react"
import {
  ArrowLeftIcon,
  ArrowUpRightIcon,
  CheckCircle2Icon,
  ClockIcon,
  FolderKanbanIcon,
  PauseCircleIcon,
  ShieldAlertIcon,
  UserCheckIcon,
} from "lucide-react"
import { toast } from "sonner"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ROLES, getRole, type RoleId } from "@/lib/roles"
import { cn } from "@/lib/utils"

type StaffRoleId = Exclude<RoleId, "kunde">

const STAFF_ROLES = ROLES.filter(
  (r): r is Extract<(typeof ROLES)[number], { staff: true }> => r.staff
)

type RiskLevel = "gruen" | "gelb" | "rot"

interface UnderwritingCase {
  id: string
  taskId: string
  applicant: string
  sparte: "Sach & Hausrat" | "KFZ-Versicherung" | "Gesundheit & Zusatz"
  tarif: string
  premiumMonthly: string
  risk: RiskLevel
  riskScore: number
  riskReason: string
  assignedRole: RoleId
  assignedLabel: string
  taskName: string
  submittedAt: string
}

const CASES: UnderwritingCase[] = [
  {
    id: "S4Y-2026-04839",
    taskId: "task-98412",
    applicant: "Jonas Albrecht",
    sparte: "KFZ-Versicherung",
    tarif: "Vollkasko · E-Auto",
    premiumMonthly: "74,90 €",
    risk: "gelb",
    riskScore: 48,
    riskReason: "SF-Klasse 12 angegeben – Nachweis Vorversicherer prüfen",
    assignedRole: "innendienst",
    assignedLabel: "Innendienst",
    taskName: "Risiko & SF-Bescheinigung prüfen",
    submittedAt: "Heute, 08:42",
  },
  {
    id: "S4Y-2026-04804",
    taskId: "task-98377",
    applicant: "Dr. Hannah Seidel",
    sparte: "Gesundheit & Zusatz",
    tarif: "Stationär Plus",
    premiumMonthly: "62,40 €",
    risk: "rot",
    riskScore: 82,
    riskReason: "Stationäre Vorbehandlung innerhalb der letzten 36 Monate",
    assignedRole: "spartenleiter",
    assignedLabel: "Spartenleiter",
    taskName: "Sonderfreigabe Spartenleitung",
    submittedAt: "22.11., 11:20",
  },
  {
    id: "S4Y-2026-04835",
    taskId: "task-98405",
    applicant: "Lukas & Eva Brenner",
    sparte: "Sach & Hausrat",
    tarif: "Premium · 140.000 €",
    premiumMonthly: "34,20 €",
    risk: "rot",
    riskScore: 76,
    riskReason: "Deckungssumme > 120.000 € inkl. Elementar-Risikozone 3",
    assignedRole: "spartenleiter",
    assignedLabel: "Spartenleiter",
    taskName: "Hochrisiko-Deckung freigeben",
    submittedAt: "Heute, 07:55",
  },
  {
    id: "S4Y-2026-04831",
    taskId: "task-98398",
    applicant: "Tarek Mansour",
    sparte: "Sach & Hausrat",
    tarif: "Komfort · 65.000 €",
    premiumMonthly: "18,50 €",
    risk: "gelb",
    riskScore: 41,
    riskReason: "1 Vorschaden (Leitungswasser) in den letzten 5 Jahren",
    assignedRole: "innendienst",
    assignedLabel: "Innendienst",
    taskName: "Vorschaden-Beleg anfordern / prüfen",
    submittedAt: "22.11., 16:48",
  },
  {
    id: "S4Y-2026-04828",
    taskId: "task-98390",
    applicant: "Klara von Stetten",
    sparte: "Gesundheit & Zusatz",
    tarif: "Zahn 90",
    premiumMonthly: "24,80 €",
    risk: "gelb",
    riskScore: 39,
    riskReason: "Rückfrage des Vertriebs zu laufender Zahnbehandlung",
    assignedRole: "vertrieb",
    assignedLabel: "Vertrieb",
    taskName: "Kundenrückfrage begleiten",
    submittedAt: "22.11., 15:05",
  },
  {
    id: "S4Y-2026-04821",
    taskId: "auto-dmn-01",
    applicant: "Mara Lindqvist",
    sparte: "Sach & Hausrat",
    tarif: "Komfort · 75.000 €",
    premiumMonthly: "19,90 €",
    risk: "gruen",
    riskScore: 12,
    riskReason: "0 Vorschäden, Standarddeckung – automatisch policiert",
    assignedRole: "vertrieb",
    assignedLabel: "Automatik (DMN)",
    taskName: "Abgeschlossen · 14-Tage-Widerrufsfrist",
    submittedAt: "21.11., 09:14",
  },
  {
    id: "S4Y-2026-04819",
    taskId: "auto-dmn-02",
    applicant: "Leonhard Blum",
    sparte: "KFZ-Versicherung",
    tarif: "Teilkasko",
    premiumMonthly: "42,10 €",
    risk: "gruen",
    riskScore: 18,
    riskReason: "SF 8 bestätigt, Garagenfahrzeug – automatisch policiert",
    assignedRole: "vertrieb",
    assignedLabel: "Automatik (DMN)",
    taskName: "Abgeschlossen · 14-Tage-Widerrufsfrist",
    submittedAt: "21.11., 08:30",
  },
]

function RiskAmpelBadge({ risk, score }: { risk: RiskLevel; score: number }) {
  const config = {
    gruen: {
      label: "Grün",
      wrap: "bg-risk-green-tint text-risk-green",
      dot: "bg-risk-green",
    },
    gelb: {
      label: "Gelb",
      wrap: "bg-risk-amber-tint text-risk-amber",
      dot: "bg-risk-amber-dot",
    },
    rot: {
      label: "Rot",
      wrap: "bg-risk-red-tint text-risk-red",
      dot: "bg-risk-red",
    },
  }[risk]

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium",
        config.wrap
      )}
    >
      <span className={cn("size-1.5 rounded-full", config.dot)} />
      <span>{config.label}</span>
      <span className="font-mono text-[0.7rem] tabular opacity-80">
        ({score})
      </span>
    </span>
  )
}

export default function DashboardPage() {
  const [activeRole, setActiveRole] = useState<StaffRoleId>("innendienst")
  const [riskFilter, setRiskFilter] = useState<"alle" | RiskLevel>("alle")
  const [roleScope, setRoleScope] = useState<"alle" | "meine">("alle")

  const roleObj = getRole(activeRole)

  const filteredCases = CASES.filter((c) => {
    const matchesRisk = riskFilter === "alle" || c.risk === riskFilter
    const matchesRole =
      roleScope === "alle" ||
      !roleObj.staff ||
      c.assignedRole === activeRole
    return matchesRisk && matchesRole
  })

  const countGreen = CASES.filter((c) => c.risk === "gruen").length
  const countYellow = CASES.filter((c) => c.risk === "gelb").length
  const countRed = CASES.filter((c) => c.risk === "rot").length

  return (
    <div className="wrap py-10 md:py-14">
      {/* Hinweisbanner: Pausierter Prototyp für das Feedback-Gespräch */}
      <div
        role="status"
        className="mb-8 flex flex-col justify-between gap-4 rounded-xl border border-dashed border-line-strong bg-tint/80 p-4 sm:flex-row sm:items-center"
      >
        <div className="flex items-start gap-3">
          <PauseCircleIcon className="mt-0.5 size-5 shrink-0 text-slate" />
          <div>
            <p className="text-sm font-semibold text-ink">
              Pausierter Prototyp · Interne Vorschau für das Feedback-Gespräch
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-slate">
              Diese Mitarbeiter-Ansicht ist nicht Teil der aktiven
              Kunden-Navigation und wird aktuell nicht weiter ausgebaut. Die
              interne Sachbearbeitung (Gelb-/Rot-Fälle) läuft über die Camunda
              8 Tasklist.
            </p>
          </div>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="shrink-0 bg-surface"
          nativeButton={false}
          render={<Link href="/" />}
        >
          <ArrowLeftIcon data-icon="inline-start" />
          Zurück zum Kundenportal
        </Button>
      </div>

      {/* Kopfbereich */}
      <div className="flex flex-col justify-between gap-4 border-b border-line pb-8 lg:flex-row lg:items-end">
        <div>
          <h1 className="font-display text-[clamp(1.875rem,3vw,2.625rem)] leading-[1.12] text-ink">
            Mitarbeiter- & Underwriting-Dashboard
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate">
            Arbeitsübersicht für Vertrieb, Innendienst und Spartenleitung.
            Vorbereitet für die Camunda-8-Tasklist- & Operate-REST-API.
          </p>
        </div>

        {/* Lokale Rollen-Vorschau im pausierten Dashboard */}
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-line bg-surface p-1.5">
          <span className="px-2 text-xs text-slate">Vorschau-Rolle:</span>
          {STAFF_ROLES.map((r) => {
            const active = activeRole === r.id
            return (
              <button
                key={r.id}
                type="button"
                onClick={() => setActiveRole(r.id)}
                className={cn(
                  "cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors duration-150",
                  active
                    ? "bg-navy text-white"
                    : "text-slate hover:bg-tint hover:text-ink"
                )}
              >
                {r.label}
              </button>
            )
          })}
        </div>
      </div>

      {/* 4 KPI-Karten */}
      <section
        aria-label="Kennzahlen"
        className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <div className="rounded-xl border border-line bg-surface p-5 shadow-rest">
          <div className="flex items-center justify-between text-xs text-slate">
            <span>Vorgänge im Umlauf</span>
            <FolderKanbanIcon className="size-4 text-slate" />
          </div>
          <p className="mt-3 font-display text-3xl tabular text-ink">
            {CASES.length}
          </p>
          <p className="mt-1 text-xs text-slate">
            Beispieldaten · alle 3 Sparten
          </p>
        </div>

        <div className="rounded-xl border border-line bg-surface p-5 shadow-rest">
          <div className="flex items-center justify-between text-xs text-slate">
            <span>Risiko Grün (Automatik)</span>
            <CheckCircle2Icon className="size-4 text-risk-green" />
          </div>
          <p className="mt-3 font-display text-3xl tabular text-ink">
            {countGreen}
          </p>
          <p className="mt-1 text-xs text-slate">
            Dunkelverarbeitung ohne User Task
          </p>
        </div>

        <div className="rounded-xl border border-line bg-surface p-5 shadow-rest">
          <div className="flex items-center justify-between text-xs text-slate">
            <span>Risiko Gelb (Innendienst)</span>
            <ClockIcon className="size-4 text-risk-amber" />
          </div>
          <p className="mt-3 font-display text-3xl tabular text-ink">
            {countYellow}
          </p>
          <p className="mt-1 text-xs text-slate">
            Manuelle Prüfung / Rückfrage offen
          </p>
        </div>

        <div className="rounded-xl border border-line bg-surface p-5 shadow-rest">
          <div className="flex items-center justify-between text-xs text-slate">
            <span>Risiko Rot (Spartenleiter)</span>
            <ShieldAlertIcon className="size-4 text-risk-red" />
          </div>
          <p className="mt-3 font-display text-3xl tabular text-ink">
            {countRed}
          </p>
          <p className="mt-1 text-xs text-slate">
            Eskaliert zur Spartenleiter-Freigabe
          </p>
        </div>
      </section>

      {/* Filterleiste + Aufgaben-Tabelle */}
      <section
        aria-label="Aufgabenliste"
        className="mt-8 rounded-xl border border-line bg-surface shadow-rest"
      >
        <div className="flex flex-col justify-between gap-4 border-b border-line p-5 md:flex-row md:items-center">
          <div className="flex flex-wrap items-center gap-3">
            <Tabs
              value={riskFilter}
              onValueChange={(val) =>
                setRiskFilter(val as "alle" | RiskLevel)
              }
            >
              <TabsList>
                <TabsTrigger value="alle">
                  Alle ({CASES.length})
                </TabsTrigger>
                <TabsTrigger value="gruen">
                  Grün ({countGreen})
                </TabsTrigger>
                <TabsTrigger value="gelb">
                  Gelb ({countYellow})
                </TabsTrigger>
                <TabsTrigger value="rot">
                  Rot ({countRed})
                </TabsTrigger>
              </TabsList>
            </Tabs>

            {roleObj.staff && (
              <div className="flex items-center gap-1 rounded-lg border border-line p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setRoleScope("alle")}
                  className={cn(
                    "cursor-pointer rounded-md px-2.5 py-1 font-medium transition-colors",
                    roleScope === "alle"
                      ? "bg-tint text-ink"
                      : "text-slate hover:text-ink"
                  )}
                >
                  Alle Teams
                </button>
                <button
                  type="button"
                  onClick={() => setRoleScope("meine")}
                  className={cn(
                    "cursor-pointer rounded-md px-2.5 py-1 font-medium transition-colors",
                    roleScope === "meine"
                      ? "bg-tint text-ink"
                      : "text-slate hover:text-ink"
                  )}
                >
                  Nur {roleObj.label}
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 text-xs text-slate">
            <UserCheckIcon className="size-4 text-emerald" />
            <span>
              Camunda 8 Tasklist-Slot ·{" "}
              <code className="font-mono">GET /api/tasks</code> (vorbereitet)
            </span>
          </div>
        </div>

        <Table>
          <TableHeader>
            <TableRow className="bg-paper/70 hover:bg-paper/70">
              <TableHead className="pl-5">Vorgang / Task</TableHead>
              <TableHead>Antragsteller & Sparte</TableHead>
              <TableHead>Risiko-Ampel</TableHead>
              <TableHead>DMN-Begründung & Aufgabe</TableHead>
              <TableHead>Zuständig</TableHead>
              <TableHead className="text-right">Beitrag</TableHead>
              <TableHead className="pr-5 text-right">Aktion</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredCases.map((item) => (
              <TableRow key={item.id}>
                <TableCell className="pl-5 align-top">
                  <div className="font-mono text-xs font-semibold text-ink">
                    {item.id}
                  </div>
                  <div className="mt-0.5 font-mono text-[0.7rem] text-slate">
                    {item.taskId} · {item.submittedAt}
                  </div>
                </TableCell>

                <TableCell className="align-top">
                  <div className="font-medium text-ink">{item.applicant}</div>
                  <div className="mt-0.5 text-xs text-slate">
                    {item.sparte} · {item.tarif}
                  </div>
                </TableCell>

                <TableCell className="align-top">
                  <RiskAmpelBadge risk={item.risk} score={item.riskScore} />
                </TableCell>

                <TableCell className="max-w-xs align-top whitespace-normal">
                  <div className="text-xs font-medium text-ink">
                    {item.taskName}
                  </div>
                  <div className="mt-0.5 text-xs leading-relaxed text-slate">
                    {item.riskReason}
                  </div>
                </TableCell>

                <TableCell className="align-top">
                  <Badge
                    variant={
                      item.assignedRole === activeRole ? "default" : "outline"
                    }
                    className="text-xs"
                  >
                    {item.assignedLabel}
                  </Badge>
                </TableCell>

                <TableCell className="align-top text-right font-mono text-xs tabular text-ink">
                  {item.premiumMonthly}
                </TableCell>

                <TableCell className="pr-5 align-top text-right">
                  {item.risk === "gruen" ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      nativeButton={false}
                      render={<Link href="/status" />}
                    >
                      Tracker
                      <ArrowUpRightIcon data-icon="inline-end" />
                    </Button>
                  ) : (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() =>
                        toast.info(`User Task ${item.taskId} (${item.id})`, {
                          description: `Öffnet nach Camunda-8-Anbindung das Prüf- und Freigabeformular für ${item.assignedLabel}.`,
                        })
                      }
                    >
                      Prüfen
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}

            {filteredCases.length === 0 && (
              <TableRow>
                <TableCell
                  colSpan={7}
                  className="py-10 text-center text-sm text-slate"
                >
                  Keine Vorgänge für die gewählte Filterkombination.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </section>
    </div>
  )
}
