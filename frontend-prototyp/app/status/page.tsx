"use client"

import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { Suspense, useCallback, useEffect, useState } from "react"
import {
  AlertTriangleIcon,
  CheckCircle2Icon,
  ClockIcon,
  FileDownIcon,
  RefreshCwIcon,
  RotateCcwIcon,
  ShieldAlertIcon,
  XCircleIcon,
} from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  ACTIVE_INSTANCE_STORAGE_KEY,
  BACKEND_SLOTS,
  RECENT_INSTANCES_STORAGE_KEY,
} from "@/lib/backend-slots"
import type { OpenUserTaskItem, PrototypVertragItem } from "@/lib/prototyp-types"
import { cn } from "@/lib/utils"

interface LiveStatusPayload {
  details: PrototypVertragItem
  processState: string
  loeschvermerkKunde: boolean
  openTasks: OpenUserTaskItem[]
  widerrufUserTaskKey?: number | string | null
  remainingWiderrufSeconds: number
  genehmigungUserTaskKey?: number | string | null
}

const EUR = new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" })

function StatusContent() {
  const searchParams = useSearchParams()
  const queryKey = searchParams.get("key")
  const [instanceKey, setInstanceKey] = useState<string>("")
  const [recentKeys, setRecentKeys] = useState<string[]>([])
  const [payload, setPayload] = useState<LiveStatusPayload | null>(null)
  const [loading, setLoading] = useState(false)
  const [revoking, setRevoking] = useState(false)
  const [widerrufGrund, setWiderrufGrund] = useState("Widerruf innerhalb des 30s-Widerrufsfensters")

  useEffect(() => {
    try {
      const storedRecent = JSON.parse(
        localStorage.getItem(RECENT_INSTANCES_STORAGE_KEY) || "[]"
      ) as string[]
      setRecentKeys(storedRecent)
      const active = queryKey || localStorage.getItem(ACTIVE_INSTANCE_STORAGE_KEY) || storedRecent[0] || ""
      if (active) setInstanceKey(String(active))
    } catch {
      if (queryKey) setInstanceKey(queryKey)
    }
  }, [queryKey])

  const fetchStatus = useCallback(async (key: string) => {
    if (!key) return
    try {
      const res = await fetch(`${BACKEND_SLOTS.baseUrl}${BACKEND_SLOTS.statusPath}/${key}`, {
        cache: "no-store",
      })
      if (res.ok) {
        setPayload((await res.json()) as LiveStatusPayload)
      }
    } catch {
      // ignore transient network error
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!instanceKey) return
    setLoading(true)
    void fetchStatus(instanceKey)
    const timer = setInterval(() => {
      void fetchStatus(instanceKey)
    }, 1500)
    return () => clearInterval(timer)
  }, [instanceKey, fetchStatus])

  async function handleWiderrufNow() {
    if (!payload?.widerrufUserTaskKey) return
    setRevoking(true)
    try {
      const res = await fetch(
        `${BACKEND_SLOTS.baseUrl}${BACKEND_SLOTS.completeTaskPath(payload.widerrufUserTaskKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            processInstanceKey: payload.details.processInstanceKey,
            elementId: "Activity_0jkkech",
            kuendigungsgrund: widerrufGrund,
          }),
        }
      )
      if (res.ok) {
        toast.success("Widerruf ausgeführt – Vertrag wird im BPMN deaktiviert und Löschvermerk geprüft!")
        void fetchStatus(instanceKey)
      } else {
        const err = await res.json().catch(() => ({}))
        toast.error(err.error || "30s-Widerrufsfrist ist bereits abgelaufen.")
      }
    } catch {
      toast.error("Backend nicht erreichbar.")
    } finally {
      setRevoking(false)
    }
  }

  const d = payload?.details
  const stepCode = d?.aktuellerBpmnSchritt || ""
  const status = d?.vertragsstatus || "IN_PRUEFUNG"

  const steps = [
    {
      title: "1. Antrag & Kundenprüfung (findeKunde / createKunde)",
      done: Boolean(d?.kundennummer),
      active: !d?.kundennummer,
      info: d?.kundennummer
        ? `Kunden-Nr. ${d.kundennummer} (${d.neukunde ? "Neukunde per Error-Boundary angelegt" : "Bestandskunde in DB gefunden"})`
        : "Prüfe Kundenstamm in H2-Datenbank…",
    },
    {
      title: "2. DMN 1 – Zuschlags- & Prämienberechnung (Collect Sum)",
      done: d?.berechneteJahrespraemie != null,
      active: Boolean(d?.kundennummer) && d?.berechneteJahrespraemie == null,
      info:
        d?.berechneteJahrespraemie != null
          ? `Basis: ${EUR.format(d.basisJahrespraemie ?? 0)} + DMN-1: ${EUR.format(d.dmnZuschlagJahrEuro ?? 0)} = ${EUR.format(d.berechneteJahrespraemie)} / Jahr`
          : "Berechne Tarifzuschläge…",
    },
    {
      title: "3. Vertrag & Fachdaten in Datenbank gespeichert",
      done: Boolean(d?.vertragsId),
      active: false,
      info: d?.vertragsId ? `Vertrag S4Y-${d.vertragsId} in H2 persistiert` : "Warte auf Vertragserstellung…",
    },
    {
      title: "4. DMN 2 – Spartenspezifische Vertragsentscheidung (First)",
      done: Boolean(d?.vertragsId),
      active: false,
      info: `Ermittelter Status: ${status}${d?.manuellePruefungErforderlich ? " (Manuelle Prüfung durch SCHUFA/Hinweis erzwungen)" : ""}`,
    },
    {
      title: "5. Sachbearbeiter-Prüfung / 30s-Widerrufsfenster",
      done:
        payload?.processState === "COMPLETED" ||
        stepCode === "VERTRAG_FINAL_AKTIVIERT" ||
        status === "ABGELEHNT" ||
        status === "DEAKTIVIERT",
      active:
        Boolean(payload?.genehmigungUserTaskKey) || Boolean(payload?.widerrufUserTaskKey),
      info: payload?.genehmigungUserTaskKey
        ? "Wartet auf User Task „Genehmigung prüfen“ (Sachbearbeitung)"
        : payload?.widerrufUserTaskKey
          ? `30s-Widerrufsfenster aktiv (noch ca. ${payload.remainingWiderrufSeconds}s)`
          : status === "ABGELEHNT"
            ? "Abgelehnt – kein Widerrufsfenster"
            : "Abgeschlossen",
    },
    {
      title: "6. Prozessende & Kunden-Löschvermerk",
      done:
        payload?.processState === "COMPLETED" ||
        stepCode === "VERTRAG_FINAL_AKTIVIERT" ||
        stepCode === "LOESCHVERMERK_GESETZT" ||
        status === "ABGELEHNT" ||
        status === "DEAKTIVIERT",
      active: false,
      info: `Kunden-Löschvermerk in DB: ${payload?.loeschvermerkKunde ? "JA (gesetzt, da keine aktiven Verträge)" : "NEIN (aktiver Kunde)"}`,
    },
  ]

  return (
    <div className="wrap space-y-8 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-ink">
            Live-BPMN-Tracker (BPMS_3_final_prototyp_edit)
          </h1>
          <p className="text-sm text-slate">
            Echtzeit-Synchronisation mit Camunda 8 und der H2-Datenbank (Polling alle 1,5 s).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {recentKeys.length > 1 && (
            <select
              value={instanceKey}
              onChange={(e) => setInstanceKey(e.target.value)}
              className="h-9 rounded-md border border-line bg-surface px-3 font-mono text-xs text-ink"
            >
              {recentKeys.map((k) => (
                <option key={k} value={k}>
                  Instanz #{k}
                </option>
              ))}
            </select>
          )}
          <Link href="/antrag">
            <Button variant="outline" size="sm">
              Neuer Antrag
            </Button>
          </Link>
        </div>
      </div>

      {!instanceKey ? (
        <div className="rounded-2xl border border-line bg-surface p-8 text-center">
          <p className="text-base font-medium text-ink">Noch keine aktive Prozessinstanz ausgewählt.</p>
          <p className="mt-1 text-sm text-slate">
            Starten Sie zuerst einen Antrag in einer der 5 Versicherungssparten.
          </p>
          <Link href="/antrag" className="mt-4 inline-block">
            <Button>Jetzt Antrag starten</Button>
          </Link>
        </div>
      ) : !d ? (
        <div className="flex items-center gap-3 rounded-2xl border border-line bg-surface p-8 text-sm text-slate">
          <RefreshCwIcon className={cn("size-4", loading && "animate-spin")} />
          <span>Lade Prozessinstanz #{instanceKey} aus Backend & Camunda 8…</span>
        </div>
      ) : (
        <>
          {/* Status Banner */}
          <div className="rounded-2xl border border-line bg-surface p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold",
                      status === "AKTIVIERT"
                        ? "bg-risk-green-tint text-risk-green"
                        : status === "IN_PRUEFUNG"
                          ? "bg-risk-amber-tint text-ink"
                          : "bg-risk-red-tint text-ink"
                    )}
                  >
                    {status === "AKTIVIERT" && <CheckCircle2Icon className="size-3.5" />}
                    {status === "IN_PRUEFUNG" && <ClockIcon className="size-3.5" />}
                    {(status === "ABGELEHNT" || status === "DEAKTIVIERT") && (
                      <XCircleIcon className="size-3.5" />
                    )}
                    Status: {status}
                  </span>
                  <span className="rounded-full bg-tint px-2.5 py-1 font-mono text-xs text-slate">
                    Camunda #{d.processInstanceKey} · {payload?.processState}
                  </span>
                  {d.vertragsId && (
                    <span className="rounded-full bg-tint px-2.5 py-1 font-mono text-xs text-ink">
                      Vertrag S4Y-{d.vertragsId}
                    </span>
                  )}
                </div>

                <h2 className="mt-3 text-xl font-semibold text-ink">
                  {d.sparteLabel || d.sparte} – {d.tarifName}
                </h2>
                <p className="mt-1 text-sm text-slate">
                  Antragsteller: <strong className="text-ink">{d.vorname} {d.nachname}</strong> (KdNr.{" "}
                  <span className="font-mono">{d.kundennummer || "wird angelegt"}</span> · Bonität{" "}
                  {d.bonitaetsScore ?? "—"}/100)
                </p>
              </div>

              <div className="text-right">
                <p className="text-xs text-slate">Berechnete Jahresprämie</p>
                <p className="font-mono text-2xl font-semibold text-ink">
                  {d.berechneteJahrespraemie != null ? EUR.format(d.berechneteJahrespraemie) : "—"}
                </p>
                {d.berechneteMonatspraemie != null && (
                  <p className="font-mono text-xs text-slate">
                    ({EUR.format(d.berechneteMonatspraemie)} / Monat)
                  </p>
                )}
              </div>
            </div>

            {/* Aktiver User Task: Sachbearbeiter-Prüfung */}
            {payload?.genehmigungUserTaskKey && (
              <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-amber-500/40 bg-risk-amber-tint/50 p-4">
                <div className="flex items-start gap-3">
                  <ShieldAlertIcon className="mt-0.5 size-5 shrink-0 text-ink" />
                  <div className="text-sm">
                    <p className="font-semibold text-ink">
                      Camunda User Task aktiv: „Genehmigung prüfen“ (#{String(payload.genehmigungUserTaskKey)})
                    </p>
                    <p className="mt-0.5 text-slate">
                      DMN 2 hat <code className="font-mono">IN_PRUEFUNG</code> ermittelt. Öffnen Sie das Sachbearbeiter-Dashboard, um den Antrag live zu genehmigen oder abzulehnen.
                    </p>
                  </div>
                </div>
                <Link href="/dashboard">
                  <Button size="sm">Jetzt in Sachbearbeitung prüfen</Button>
                </Link>
              </div>
            )}

            {/* Aktiver User Task: 30s Widerrufsfenster */}
            {payload?.widerrufUserTaskKey && (
              <div className="mt-5 space-y-3 rounded-xl border border-emerald/40 bg-emerald-tint/40 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-sm font-semibold text-ink">
                    <RotateCcwIcon className="size-4 text-emerald" />
                    <span>
                      30s-Widerrufsfenster aktiv (User Task „Vertrag kündigen“ · Timer PT30S:{" "}
                      <span className="font-mono text-emerald">
                        noch {payload.remainingWiderrufSeconds}s
                      </span>
                      )
                    </span>
                  </div>
                </div>
                <p className="text-xs text-slate">
                  Läuft der 30-Sekunden-Timer in Camunda ab, wird automatisch „Löschvermerk löschen“ ausgeführt und der Prozess endet bei „Vertrag aktiviert“. Oder widerrufen Sie jetzt sofort:
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    value={widerrufGrund}
                    onChange={(e) => setWiderrufGrund(e.target.value)}
                    className="h-9 min-w-64 flex-1 rounded-md border border-line bg-surface px-3 text-xs text-ink"
                    placeholder="Grund für Widerruf"
                  />
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    disabled={revoking}
                    onClick={handleWiderrufNow}
                  >
                    {revoking ? "Wird widerrufen…" : "Jetzt im Widerrufsfenster stornieren"}
                  </Button>
                </div>
              </div>
            )}

            {d.ablehnungsgrund && (
              <div className="mt-5 flex items-start gap-2.5 rounded-xl bg-risk-red-tint/60 p-4 text-sm text-ink">
                <AlertTriangleIcon className="mt-0.5 size-4 shrink-0" />
                <div>
                  <p className="font-semibold">Ablehnungsgrund:</p>
                  <p className="mt-0.5">{d.ablehnungsgrund}</p>
                </div>
              </div>
            )}

            <div className="mt-5 flex flex-wrap gap-2 border-t border-line pt-4">
              {d.vertragsId && status === "AKTIVIERT" && (
                <a
                  href={`${BACKEND_SLOTS.baseUrl}${BACKEND_SLOTS.policyPdfPath(d.vertragsId)}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  <Button variant="outline" size="sm" className="gap-1.5">
                    <FileDownIcon className="size-4" />
                    Policen-PDF herunterladen
                  </Button>
                </a>
              )}
              <Link href="/postfach">
                <Button variant="ghost" size="sm">
                  Zum Digitalen Postfach & E-Mails
                </Button>
              </Link>
            </div>
          </div>

          {/* 6-Stufen BPMN Stepper */}
          <div className="rounded-2xl border border-line bg-surface p-6">
            <h3 className="text-base font-semibold text-ink">Prozessschritte in Camunda 8</h3>
            <div className="mt-4 space-y-3">
              {steps.map((s) => (
                <div
                  key={s.title}
                  className={cn(
                    "flex items-start gap-3 rounded-xl border p-3.5",
                    s.active
                      ? "border-emerald bg-emerald-tint/25"
                      : s.done
                        ? "border-line bg-paper"
                        : "border-line/60 bg-paper/50 opacity-70"
                  )}
                >
                  <div className="mt-0.5">
                    {s.active ? (
                      <RefreshCwIcon className="size-4 animate-spin text-emerald" />
                    ) : s.done ? (
                      <CheckCircle2Icon className="size-4 text-risk-green" />
                    ) : (
                      <ClockIcon className="size-4 text-slate" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-ink">{s.title}</p>
                    <p className="mt-0.5 text-xs text-slate">{s.info}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  )
}

export default function StatusPage() {
  return (
    <Suspense fallback={<div className="wrap py-10 text-sm text-slate">Lade Live-Status…</div>}>
      <StatusContent />
    </Suspense>
  )
}
