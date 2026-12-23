"use client"

import Link from "next/link"
import { useCallback, useEffect, useState } from "react"
import {
  CheckCircle2Icon,
  ClockIcon,
  RefreshCwIcon,
  ShieldCheckIcon,
  XCircleIcon,
} from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { BACKEND_SLOTS } from "@/lib/backend-slots"
import type { OpenUserTaskItem, PrototypVertragItem } from "@/lib/prototyp-types"
import { cn } from "@/lib/utils"

const EUR = new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" })

export default function DashboardPage() {
  const [tasks, setTasks] = useState<OpenUserTaskItem[]>([])
  const [vertraege, setVertraege] = useState<PrototypVertragItem[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedTaskKey, setSelectedTaskKey] = useState<string | null>(null)
  const [pruefnotiz, setPruefnotiz] = useState("")
  const [ablehnungsgrund, setAblehnungsgrund] = useState("")
  const [submitting, setSubmitting] = useState(false)

  const loadAll = useCallback(async () => {
    try {
      const [tRes, vRes] = await Promise.all([
        fetch(`${BACKEND_SLOTS.baseUrl}${BACKEND_SLOTS.tasksPath}`, { cache: "no-store" }),
        fetch(`${BACKEND_SLOTS.baseUrl}${BACKEND_SLOTS.contractsPath}`, { cache: "no-store" }),
      ])
      if (tRes.ok) {
        const list = (await tRes.json()) as OpenUserTaskItem[]
        setTasks(list.filter((t) => t.elementId === "Activity_01d20g3"))
      }
      if (vRes.ok) {
        setVertraege((await vRes.json()) as PrototypVertragItem[])
      }
    } catch {
      // ignore
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadAll()
    const timer = setInterval(() => void loadAll(), 3000)
    return () => clearInterval(timer)
  }, [loadAll])

  async function handleDecision(task: OpenUserTaskItem, approve: boolean) {
    if (!approve && !ablehnungsgrund.trim()) {
      toast.error("Bitte geben Sie bei einer Ablehnung eine Begründung an (Pflichtfeld im Formular).")
      return
    }
    setSubmitting(true)
    try {
      const res = await fetch(
        `${BACKEND_SLOTS.baseUrl}${BACKEND_SLOTS.completeTaskPath(task.userTaskKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            processInstanceKey: task.processInstanceKey,
            elementId: task.elementId,
            genehmigungErteilt: approve,
            ablehnungsgrund: approve ? "" : ablehnungsgrund.trim(),
            pruefnotiz: pruefnotiz.trim(),
          }),
        }
      )
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        toast.error(err.error || "User-Task konnte nicht abgeschlossen werden.")
        return
      }
      toast.success(
        approve
          ? "Antrag genehmigt! Vertrag wird in Camunda aktiviert & Police erstellt."
          : "Antrag abgelehnt! Kunde wird benachrichtigt & Löschvermerk geprüft."
      )
      setSelectedTaskKey(null)
      setAblehnungsgrund("")
      setPruefnotiz("")
      void loadAll()
    } catch {
      toast.error("Backend nicht erreichbar.")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="wrap space-y-8 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-ink">
            Sachbearbeitung & Spartenleitung (Live Camunda User-Tasks)
          </h1>
          <p className="text-sm text-slate">
            100 % Live-Daten aus Camunda 8 & H2-Datenbank – keine statischen Mock-Fälle.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => void loadAll()} className="gap-1.5">
          <RefreshCwIcon className={cn("size-4", loading && "animate-spin")} />
          Aktualisieren
        </Button>
      </div>

      {/* Offene Camunda User Tasks: Activity_01d20g3 ("Genehmigung prüfen") */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-ink">
          Offene Risikoprüfungen (`IN_PRUEFUNG` · User Task `Genehmigung prüfen`): {tasks.length}
        </h2>

        {tasks.length === 0 ? (
          <div className="rounded-2xl border border-line bg-surface p-6 text-sm text-slate">
            Aktuell warten keine offenen Anträge in Camunda auf eine manuelle Genehmigung. Tipp: Stellen Sie einen Antrag mit Bonitätsscore 40–59 oder einem Sonderfall (z. B. laufende Zahnbehandlung, Wohnfläche &gt; 250 m², KFZ-Vollkasko mit SF0), um hier sofort einen echten User-Task zu erhalten.
          </div>
        ) : (
          <div className="space-y-4">
            {tasks.map((t) => {
              const d = t.details
              const keyStr = String(t.userTaskKey)
              const expanded = selectedTaskKey === keyStr
              let parsedFachdaten: Record<string, unknown> | null = null
              if (d?.fachdatenJson) {
                try {
                  parsedFachdaten = JSON.parse(d.fachdatenJson)
                } catch {
                  parsedFachdaten = null
                }
              }

              return (
                <div key={keyStr} className="rounded-2xl border border-line bg-surface p-6">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-risk-amber-tint px-3 py-0.5 text-xs font-semibold text-ink">
                          IN_PRUEFUNG
                        </span>
                        <span className="font-mono text-xs text-slate">
                          UserTask #{keyStr} · Prozess #{t.processInstanceKey}
                        </span>
                        {d?.vertragsId && (
                          <span className="font-mono text-xs font-semibold text-ink">
                            S4Y-{d.vertragsId}
                          </span>
                        )}
                      </div>
                      <h3 className="mt-2 text-lg font-semibold text-ink">
                        {d ? `${d.vorname} ${d.nachname}` : "Antragsteller"} ·{" "}
                        {d?.sparteLabel || d?.sparte || "Tarif"} ({d?.tarifName})
                      </h3>
                      <p className="mt-1 text-xs text-slate">
                        KdNr. {d?.kundennummer || "—"} · Alter: {d?.alterJahre ?? "—"} J. · Bonitätsscore:{" "}
                        <strong className="text-ink">{d?.bonitaetsScore ?? "—"}/100</strong> · Jahresprämie:{" "}
                        <strong className="text-ink">
                          {d?.berechneteJahrespraemie != null
                            ? EUR.format(d.berechneteJahrespraemie)
                            : "—"}
                        </strong>{" "}
                        (inkl. DMN-1: {EUR.format(d?.dmnZuschlagJahrEuro ?? 0)})
                      </p>
                      {(d?.bonitaetAbweichungHinweis || d?.schufaKorrekturHinweis) && (
                        <p className="mt-2 rounded-lg bg-risk-amber-tint/50 px-3 py-1.5 text-xs text-ink">
                          <strong>SCHUFA-/Prüfhinweis:</strong>{" "}
                          {[d.bonitaetAbweichungHinweis, d.schufaKorrekturHinweis]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      )}
                    </div>

                    <Button
                      size="sm"
                      variant={expanded ? "outline" : "default"}
                      onClick={() => setSelectedTaskKey(expanded ? null : keyStr)}
                    >
                      {expanded ? "Details schließen" : "Prüfen & Entscheiden"}
                    </Button>
                  </div>

                  {expanded && (
                    <div className="mt-5 space-y-4 border-t border-line pt-5">
                      {parsedFachdaten && (
                        <div className="rounded-xl border border-line bg-paper p-4">
                          <p className="text-xs font-semibold tracking-wider text-slate uppercase">
                            Gespeicherte Antrags- & Risikodaten aus H2-Datenbank
                          </p>
                          <div className="mt-2.5 grid gap-2 text-xs sm:grid-cols-2 lg:grid-cols-3">
                            {Object.entries(parsedFachdaten)
                              .filter(
                                ([k, v]) =>
                                  v !== null &&
                                  v !== "" &&
                                  v !== false &&
                                  !(Array.isArray(v) && v.length === 0) &&
                                  !k.startsWith("bonitaetPdf")
                              )
                              .map(([k, v]) => (
                                <div key={k} className="rounded-md bg-surface px-2.5 py-1.5">
                                  <span className="font-mono text-slate">{k}: </span>
                                  <span className="font-medium text-ink">
                                    {Array.isArray(v) ? v.join(", ") : String(v)}
                                  </span>
                                </div>
                              ))}
                          </div>
                        </div>
                      )}

                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <label className="text-xs font-medium text-ink">
                            Interne Prüfnotiz (`pruefnotiz`, optional)
                          </label>
                          <textarea
                            rows={2}
                            value={pruefnotiz}
                            onChange={(e) => setPruefnotiz(e.target.value)}
                            placeholder="z. B. Nachweis geprüft, Risikozuschlag ausreichend"
                            className="mt-1 w-full rounded-md border border-line bg-paper p-2.5 text-xs text-ink"
                          />
                        </div>
                        <div>
                          <label className="text-xs font-medium text-ink">
                            Ablehnungsgrund (`ablehnungsgrund`, Pflicht bei Ablehnung)
                          </label>
                          <textarea
                            rows={2}
                            value={ablehnungsgrund}
                            onChange={(e) => setAblehnungsgrund(e.target.value)}
                            placeholder="Begründung für den Ablehnungsbescheid an den Kunden…"
                            className="mt-1 w-full rounded-md border border-line bg-paper p-2.5 text-xs text-ink"
                          />
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        <Button
                          type="button"
                          disabled={submitting}
                          onClick={() => void handleDecision(t, true)}
                          className="gap-1.5"
                        >
                          <CheckCircle2Icon className="size-4" />
                          Genehmigen & Vertrag aktivieren
                        </Button>
                        <Button
                          type="button"
                          variant="destructive"
                          disabled={submitting}
                          onClick={() => void handleDecision(t, false)}
                          className="gap-1.5"
                        >
                          <XCircleIcon className="size-4" />
                          Antrag ablehnen
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </section>

      {/* Alle gespeicherten Verträge aus der H2-Datenbank */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-ink">
          Alle Vorgänge & Verträge in der H2-Datenbank ({vertraege.length})
        </h2>
        <div className="overflow-x-auto rounded-2xl border border-line bg-surface">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-line bg-tint/50 text-xs text-slate">
              <tr>
                <th className="px-4 py-3">Vertrag</th>
                <th className="px-4 py-3">Kunde</th>
                <th className="px-4 py-3">Sparte / Tarif</th>
                <th className="px-4 py-3">Jahresprämie</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Löschvermerk</th>
                <th className="px-4 py-3">Tracker</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {vertraege.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-6 text-center text-xs text-slate">
                    Noch keine Verträge in der Datenbank vorhanden.
                  </td>
                </tr>
              ) : (
                vertraege.map((v) => (
                  <tr key={v.id} className="hover:bg-tint/30">
                    <td className="px-4 py-3 font-mono text-xs font-semibold">
                      S4Y-{v.vertragsId}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <div className="font-medium text-ink">
                        {v.vorname} {v.nachname}
                      </div>
                      <div className="font-mono text-slate">KdNr. {v.kundennummer || "—"}</div>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <div className="font-medium text-ink">{v.sparteLabel || v.sparte}</div>
                      <div className="text-slate">{v.tarifName}</div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">
                      {v.berechneteJahrespraemie != null
                        ? EUR.format(v.berechneteJahrespraemie)
                        : "—"}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-semibold",
                          v.vertragsstatus === "AKTIVIERT"
                            ? "bg-risk-green-tint text-risk-green"
                            : v.vertragsstatus === "IN_PRUEFUNG"
                              ? "bg-risk-amber-tint text-ink"
                              : "bg-risk-red-tint text-ink"
                        )}
                      >
                        {v.vertragsstatus === "AKTIVIERT" && <ShieldCheckIcon className="size-3" />}
                        {v.vertragsstatus === "IN_PRUEFUNG" && <ClockIcon className="size-3" />}
                        {v.vertragsstatus}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">
                      {v.loeschvermerkKunde ? "true" : "false"}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      {v.processInstanceKey && (
                        <Link
                          href={`/status?key=${v.processInstanceKey}`}
                          className="font-medium text-emerald hover:underline"
                        >
                          Live-Status →
                        </Link>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
