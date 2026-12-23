"use client"

import Link from "next/link"
import { useCallback, useEffect, useState } from "react"
import {
  ActivityIcon,
  ArrowRightIcon,
  CheckCircle2Icon,
  DatabaseIcon,
  FilePlus2Icon,
  MailIcon,
  RefreshCwIcon,
  RocketIcon,
  ShieldCheckIcon,
} from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { BACKEND_SLOTS } from "@/lib/backend-slots"
import {
  SPARTEN_OPTIONS,
  type OpenUserTaskItem,
  type PrototypVertragItem,
  type StammdatenResponse,
} from "@/lib/prototyp-types"

export default function HomePage() {
  const [stammdaten, setStammdaten] = useState<StammdatenResponse | null>(null)
  const [vertraege, setVertraege] = useState<PrototypVertragItem[]>([])
  const [tasks, setTasks] = useState<OpenUserTaskItem[]>([])
  const [deploying, setDeploying] = useState(false)
  const [backendReachable, setBackendReachable] = useState<boolean | null>(null)

  const loadData = useCallback(async () => {
    try {
      const [sRes, vRes, tRes] = await Promise.all([
        fetch(`${BACKEND_SLOTS.baseUrl}${BACKEND_SLOTS.stammdatenPath}`, { cache: "no-store" }),
        fetch(`${BACKEND_SLOTS.baseUrl}${BACKEND_SLOTS.contractsPath}`, { cache: "no-store" }),
        fetch(`${BACKEND_SLOTS.baseUrl}${BACKEND_SLOTS.tasksPath}`, { cache: "no-store" }),
      ])
      setBackendReachable(sRes.ok)
      if (sRes.ok) setStammdaten((await sRes.json()) as StammdatenResponse)
      if (vRes.ok) setVertraege((await vRes.json()) as PrototypVertragItem[])
      if (tRes.ok) setTasks((await tRes.json()) as OpenUserTaskItem[])
    } catch {
      setBackendReachable(false)
    }
  }, [])

  useEffect(() => {
    void loadData()
  }, [loadData])

  async function handleDeployCamunda() {
    setDeploying(true)
    try {
      const res = await fetch(`${BACKEND_SLOTS.baseUrl}${BACKEND_SLOTS.deployCamundaPath}`, {
        method: "POST",
      })
      const data = await res.json()
      if (res.ok && data.deployedCount > 0) {
        toast.success(`${data.deployedCount} Camunda-Modelle (BPMNs, DMNs & Formulare) erfolgreich deployed!`)
        void loadData()
      } else {
        toast.warning("Camunda 8 ist aktuell nicht erreichbar (Port 8080).")
      }
    } catch {
      toast.error("Backend auf Port 9090 nicht erreichbar.")
    } finally {
      setDeploying(false)
    }
  }

  const openApprovals = tasks.filter((t) => t.elementId === "Activity_01d20g3").length

  return (
    <div className="wrap space-y-10 py-10">
      {/* Hero Banner */}
      <section className="rounded-2xl border border-line bg-surface p-7 sm:p-10">
        <div className="flex flex-wrap items-center gap-2.5 text-xs font-medium">
          <span className="rounded-full bg-emerald-tint px-3 py-1 font-mono text-emerald-tint-fg">
            Prozess: BPMS_3_final_prototyp_edit
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1 text-slate">
            <DatabaseIcon className="size-3.5 text-emerald" />
            {backendReachable === true
              ? `H2-Datenbank aktiv (${stammdaten?.tarife.length ?? 0} Tarife · ${stammdaten?.fahrzeuge.length ?? 0} Fahrzeuge · ${stammdaten?.bestandskunden.length ?? 0} Kunden)`
              : backendReachable === false
                ? "Backend (Port 9090) offline"
                : "Prüfe Backend…"}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1 text-slate">
            <ActivityIcon className="size-3.5 text-emerald" />
            {stammdaten?.camundaConnected
              ? "Camunda 8 (Port 8080) verbunden"
              : "Camunda 8 Status prüfen"}
          </span>
        </div>

        <h1 className="mt-5 max-w-3xl text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          Digitale Versicherungsplattform für alle 5 Sparten mit 2-stufiger Camunda-8-DMN-Entscheidung
        </h1>
        <p className="mt-3 max-w-2xl text-base leading-relaxed text-slate">
          Vollständige 1:1-Abbildung des neuen BPMN-Prozesses: automatische Bestandskunden-Erkennung, spartenspezifische Prämien- und Zuschlagsberechnung (DMN 1 · Collect Sum), Annahmeentscheidung (DMN 2 · First), Live-Sachbearbeiter-Prüfung, 30s-Widerrufsfenster und E-Mail-/Policen-PDF-Versand.
        </p>

        <div className="mt-7 flex flex-wrap items-center gap-3">
          <Link href="/antrag">
            <Button size="lg" className="gap-2">
              <FilePlus2Icon className="size-4" />
              Neuen Antrag starten
              <ArrowRightIcon className="size-4" />
            </Button>
          </Link>
          <Link href="/dashboard">
            <Button variant="outline" size="lg" className="gap-2">
              <ShieldCheckIcon className="size-4" />
              Sachbearbeitung ({openApprovals} offen)
            </Button>
          </Link>
          <Link href="/postfach">
            <Button variant="outline" size="lg" className="gap-2">
              <MailIcon className="size-4" />
              Digitales Postfach ({vertraege.length})
            </Button>
          </Link>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={deploying}
            onClick={handleDeployCamunda}
            className="gap-1.5 text-slate"
          >
            {deploying ? <RefreshCwIcon className="size-4 animate-spin" /> : <RocketIcon className="size-4" />}
            Camunda-Modelle deployen
          </Button>
        </div>
      </section>

      {/* Alle 5 Versicherungssparten (Live aus DB) */}
      <section className="space-y-4">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="text-xl font-semibold text-ink">Alle 5 Versicherungstarife direkt beantragen</h2>
            <p className="text-sm text-slate">
              Wählen Sie eine Sparte – Formularfelder, Zuschlags-DMN und Vertragsstatus-DMN passen sich exakt an.
            </p>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {SPARTEN_OPTIONS.map((sp) => {
            const dbTarife =
              stammdaten?.tarife.filter(
                (t) => t.sparteKey.toLowerCase() === sp.value.toLowerCase()
              ) ?? []
            const minBase = dbTarife.reduce(
              (acc, t) => (t.basisJahrespraemie > 0 && (acc === 0 || t.basisJahrespraemie < acc) ? t.basisJahrespraemie : acc),
              0
            )
            return (
              <Link
                key={sp.value}
                href={`/antrag?sparte=${encodeURIComponent(sp.value)}`}
                className="group flex flex-col justify-between rounded-xl border border-line bg-surface p-5 transition-all hover:border-emerald/60 hover:shadow-md"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-tint px-2.5 py-0.5 text-xs font-medium text-ink">
                      {sp.kategorie}
                    </span>
                    <span className="font-mono text-[0.6875rem] text-slate">
                      {dbTarife.length > 0 ? `${dbTarife.length} DB-Tarif(e)` : "Live DMN"}
                    </span>
                  </div>
                  <h3 className="mt-3 text-lg font-semibold text-ink group-hover:text-emerald">
                    {sp.label}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate">{sp.shortDesc}</p>
                </div>

                <div className="mt-5 border-t border-line pt-3">
                  <div className="flex items-center justify-between text-xs text-slate">
                    <span className="font-mono">
                      {minBase > 0
                        ? `Basis ab ${minBase.toFixed(0)} €/Jahr + DMN`
                        : sp.value === "KFZ"
                          ? "DB-Fahrzeugpreis + DMN"
                          : "Direktberechnung via DMN"}
                    </span>
                    <span className="inline-flex items-center gap-1 font-medium text-emerald">
                      Starten <ArrowRightIcon className="size-3.5" />
                    </span>
                  </div>
                </div>
              </Link>
            )
          })}
        </div>
      </section>

      {/* 1:1 BPMN Prozess-Architektur */}
      <section className="rounded-2xl border border-line bg-surface p-6">
        <h2 className="text-lg font-semibold text-ink">
          1:1 Prozessdurchlauf (BPMS_3_final_prototyp_edit.bpmn)
        </h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          {[
            { step: "1. Kundenprüfung", desc: "findeKunde → Bestandskunde laden oder Error kundeNotFound → Neukunde in H2 anlegen" },
            { step: "2. DMN 1 (Collect Sum)", desc: "Spartenspezifische Zuschlags- bzw. Jahresprämienberechnung für alle 5 Tarife" },
            { step: "3. Vertrag in DB", desc: "createVertrag speichert Vertrag, Prämie & alle Fachdaten live in H2" },
            { step: "4. DMN 2 (Hit First)", desc: "5 spartenspezifische Annahme-DMNs ermitteln AKTIVIERT, IN_PRUEFUNG oder ABGELEHNT" },
            { step: "5. User-Task Prüfung", desc: "Bei IN_PRUEFUNG oder SCHUFA-Abweichung entscheidet Sachbearbeitung live im Dashboard" },
            { step: "6. 30s Widerruf & Ende", desc: "Live-Widerrufsfenster (PT30S Timer), Policen-PDF, E-Mail & Löschvermerk-Logik" },
          ].map((item) => (
            <div key={item.step} className="rounded-xl border border-line bg-paper p-3.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald">
                <CheckCircle2Icon className="size-3.5 shrink-0" />
                <span>{item.step}</span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
