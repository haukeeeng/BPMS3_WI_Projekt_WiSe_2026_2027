"use client"

import Link from "next/link"
import { useCallback, useEffect, useState } from "react"
import {
  FileDownIcon,
  GiftIcon,
  LifeBuoyIcon,
  MailIcon,
  MailOpenIcon,
  SearchIcon,
  Trash2Icon,
} from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { BACKEND_SLOTS } from "@/lib/backend-slots"
import type { PrototypMailItem, PrototypVertragItem } from "@/lib/prototyp-types"
import { openSupportModal } from "@/lib/support-modal-bus"
import { cn } from "@/lib/utils"

const EUR = new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" })

export default function PostfachPage() {
  const [tab, setTab] = useState<"vertraege" | "mails">("vertraege")
  const [vertraege, setVertraege] = useState<PrototypVertragItem[]>([])
  const [mails, setMails] = useState<PrototypMailItem[]>([])
  const [search, setSearch] = useState("")
  const [sparteFilter, setSparteFilter] = useState("ALLE")
  const [statusFilter, setStatusFilter] = useState("ALLE")
  const [cancelTarget, setCancelTarget] = useState<PrototypVertragItem | null>(null)
  const [kuendigungsgrund, setKuendigungsgrund] = useState("Preis- / Tarifwechsel")
  const [busy, setBusy] = useState(false)

  const loadData = useCallback(async () => {
    try {
      const [vRes, mRes] = await Promise.all([
        fetch(`${BACKEND_SLOTS.baseUrl}${BACKEND_SLOTS.contractsPath}`, { cache: "no-store" }),
        fetch(`${BACKEND_SLOTS.baseUrl}${BACKEND_SLOTS.mailsPath}`, { cache: "no-store" }),
      ])
      if (vRes.ok) setVertraege((await vRes.json()) as PrototypVertragItem[])
      if (mRes.ok) setMails((await mRes.json()) as PrototypMailItem[])
    } catch {
      // ignore
    }
  }, [])

  useEffect(() => {
    void loadData()
    const timer = setInterval(() => void loadData(), 4000)
    return () => clearInterval(timer)
  }, [loadData])

  async function handleRetentionAction(aktion: "BEHALTEN" | "KUENDIGEN") {
    if (!cancelTarget) return
    setBusy(true)
    try {
      const res = await fetch(
        `${BACKEND_SLOTS.baseUrl}${BACKEND_SLOTS.cancelContractPath(cancelTarget.vertragsId)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ aktion, kuendigungsgrund }),
        }
      )
      if (res.ok) {
        toast.success(
          aktion === "BEHALTEN"
            ? "10 % Treuerabatt aktiviert! Ihr Vertrag bleibt bestehen."
            : "Vertrag wurde über den Camunda-Rückgewinnungsprozess gekündigt."
        )
        setCancelTarget(null)
        void loadData()
      }
    } catch {
      toast.error("Aktion fehlgeschlagen.")
    } finally {
      setBusy(false)
    }
  }

  async function handleMarkMailRead(id: number) {
    await fetch(`${BACKEND_SLOTS.baseUrl}${BACKEND_SLOTS.markMailReadPath(id)}`, {
      method: "POST",
    }).catch(() => null)
    void loadData()
  }

  async function handleDemoReset() {
    if (!confirm("Alle Demo-Verträge und E-Mails in der H2-Datenbank zurücksetzen?")) return
    await fetch(`${BACKEND_SLOTS.baseUrl}${BACKEND_SLOTS.contractsPath}`, { method: "DELETE" })
    toast.success("Demo-Datenbestand zurückgesetzt.")
    void loadData()
  }

  const filtered = vertraege.filter((v) => {
    if (sparteFilter !== "ALLE" && (v.sparte || "").toLowerCase() !== sparteFilter.toLowerCase()) {
      return false
    }
    if (statusFilter !== "ALLE" && v.vertragsstatus !== statusFilter) {
      return false
    }
    if (search.trim()) {
      const q = search.toLowerCase()
      const hay = `${v.vertragsId} ${v.vorname} ${v.nachname} ${v.sparteLabel} ${v.tarifName} ${v.kundennummer}`.toLowerCase()
      if (!hay.includes(q)) return false
    }
    return true
  })

  return (
    <div className="wrap space-y-8 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-ink">Digitales Postfach & E-Mail-System</h1>
          <p className="text-sm text-slate">
            Alle Policen, Bescheide, PDF-Downloads, Rückgewinnungs-Angebote und versendete E-Mails.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant={tab === "vertraege" ? "default" : "outline"}
            size="sm"
            onClick={() => setTab("vertraege")}
          >
            Verträge & Policen ({vertraege.length})
          </Button>
          <Button
            variant={tab === "mails" ? "default" : "outline"}
            size="sm"
            onClick={() => setTab("mails")}
            className="gap-1.5"
          >
            <MailIcon className="size-4" />
            E-Mail-Posteingang ({mails.filter((m) => !m.gelesen).length} neu / {mails.length})
          </Button>
          {vertraege.length > 0 && (
            <Button variant="ghost" size="sm" onClick={handleDemoReset} className="gap-1 text-slate">
              <Trash2Icon className="size-3.5" />
              Demo-Reset
            </Button>
          )}
        </div>
      </div>

      {tab === "vertraege" ? (
        <>
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-surface p-4">
            <div className="relative min-w-56 flex-1">
              <SearchIcon className="pointer-events-none absolute top-2.5 left-3 size-4 text-slate" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Suche nach Vertrags-Nr., Name, Tarif…"
                className="h-9 w-full rounded-md border border-line bg-paper pr-3 pl-9 text-xs text-ink"
              />
            </div>
            <select
              value={sparteFilter}
              onChange={(e) => setSparteFilter(e.target.value)}
              className="h-9 rounded-md border border-line bg-paper px-3 text-xs text-ink"
            >
              <option value="ALLE">Alle 5 Sparten</option>
              <option value="zahnzusatz">Zahnzusatz</option>
              <option value="pflegezusatz">Pflegezusatz</option>
              <option value="HAUSRAT">Hausrat</option>
              <option value="KFZ">KFZ</option>
              <option value="PRIVATHAFTPFLICHT">Privathaftpflicht</option>
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-9 rounded-md border border-line bg-paper px-3 text-xs text-ink"
            >
              <option value="ALLE">Alle Status</option>
              <option value="AKTIVIERT">AKTIVIERT</option>
              <option value="IN_PRUEFUNG">IN_PRUEFUNG</option>
              <option value="ABGELEHNT">ABGELEHNT</option>
              <option value="DEAKTIVIERT">DEAKTIVIERT</option>
            </select>
          </div>

          {filtered.length === 0 ? (
            <div className="rounded-2xl border border-line bg-surface p-8 text-center text-sm text-slate">
              Keine Verträge für diesen Filter gefunden.
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {filtered.map((v) => (
                <div key={v.id} className="flex flex-col justify-between rounded-2xl border border-line bg-surface p-6">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-ink">
                        S4Y-{v.vertragsId} · {v.sparteLabel || v.sparte}
                      </span>
                      <span
                        className={cn(
                          "rounded-full px-2.5 py-0.5 text-xs font-semibold",
                          v.vertragsstatus === "AKTIVIERT"
                            ? "bg-risk-green-tint text-risk-green"
                            : v.vertragsstatus === "IN_PRUEFUNG"
                              ? "bg-risk-amber-tint text-ink"
                              : "bg-risk-red-tint text-ink"
                        )}
                      >
                        {v.vertragsstatus}
                      </span>
                    </div>

                    <h3 className="mt-2 text-lg font-semibold text-ink">{v.tarifName}</h3>
                    <p className="text-xs text-slate">
                      Versicherungsnehmer: {v.vorname} {v.nachname} (KdNr. {v.kundennummer || "—"})
                    </p>

                    <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-paper p-3 text-xs">
                      <div>
                        <span className="text-slate">Jahresprämie:</span>
                        <div className="font-mono font-semibold text-ink">
                          {v.berechneteJahrespraemie != null ? EUR.format(v.berechneteJahrespraemie) : "—"}
                        </div>
                      </div>
                      <div>
                        <span className="text-slate">DMN-1 Zuschlag/Wert:</span>
                        <div className="font-mono font-semibold text-ink">
                          {v.dmnZuschlagJahrEuro != null ? EUR.format(v.dmnZuschlagJahrEuro) : "—"}
                        </div>
                      </div>
                    </div>

                    {v.ablehnungsgrund && (
                      <p className="mt-3 rounded-lg bg-risk-red-tint/50 p-2.5 text-xs text-ink">
                        <strong>Ablehnungsgrund:</strong> {v.ablehnungsgrund}
                      </p>
                    )}
                    {v.pruefnotiz && (
                      <p className="mt-2 text-xs text-slate">
                        <strong>Hinweis:</strong> {v.pruefnotiz}
                      </p>
                    )}
                  </div>

                  <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-line pt-4">
                    <a
                      href={`${BACKEND_SLOTS.baseUrl}${BACKEND_SLOTS.policyPdfPath(v.vertragsId)}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <Button variant="outline" size="sm" className="gap-1.5">
                        <FileDownIcon className="size-3.5" />
                        PDF-Police
                      </Button>
                    </a>
                    {v.processInstanceKey && (
                      <Link href={`/status?key=${v.processInstanceKey}`}>
                        <Button variant="ghost" size="sm">
                          BPMN-Tracker
                        </Button>
                      </Link>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      className="gap-1"
                      onClick={() =>
                        openSupportModal({
                          vertragId: String(v.vertragsId),
                          kategorie: "Frage zu Vertrag oder Tarif",
                        })
                      }
                    >
                      <LifeBuoyIcon className="size-3.5" />
                      Support
                    </Button>
                    {v.vertragsstatus === "AKTIVIERT" && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setCancelTarget(v)}
                        className="ml-auto text-risk-red"
                      >
                        Kündigen
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      ) : (
        <div className="space-y-3">
          {mails.length === 0 ? (
            <div className="rounded-2xl border border-line bg-surface p-8 text-center text-sm text-slate">
              Noch keine E-Mails versendet. Sobald Sie einen Antrag starten, aktivieren oder ablehnen, erscheinen hier automatisch alle generierten Kunden-E-Mails (und werden parallel an Mailpit Port 1025 übergeben).
            </div>
          ) : (
            mails.map((m) => (
              <div
                key={m.id}
                onClick={() => !m.gelesen && void handleMarkMailRead(m.id)}
                className={cn(
                  "cursor-pointer rounded-2xl border p-5 transition-colors",
                  m.gelesen ? "border-line bg-surface" : "border-emerald bg-emerald-tint/20"
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {m.gelesen ? (
                      <MailOpenIcon className="size-4 text-slate" />
                    ) : (
                      <MailIcon className="size-4 text-emerald" />
                    )}
                    <span className="text-sm font-semibold text-ink">{m.betreff}</span>
                    {m.hatPdfAnhang && (
                      <span className="rounded-full bg-tint px-2 py-0.5 font-mono text-[0.65rem] text-ink">
                        PDF-Police
                      </span>
                    )}
                  </div>
                  <span className="font-mono text-xs text-slate">
                    {m.erstelltAm} · {m.smtpGesendet ? "Mailpit SMTP ✓" : "In-App Postfach ✓"}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate">
                  An: {m.empfaengerName} &lt;{m.empfaengerEmail}&gt;
                </p>
                <pre className="mt-3 whitespace-pre-wrap rounded-xl bg-paper p-3.5 font-sans text-xs leading-relaxed text-ink">
                  {m.inhaltText}
                </pre>
              </div>
            ))
          )}
        </div>
      )}

      {/* Rückgewinnungs- / Kündigungs-Modal (BPA-C-Rueckgewinnung_prototyp) */}
      {cancelTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-md rounded-2xl border border-line bg-surface p-6 shadow-2xl">
            <div className="flex items-center gap-2 text-emerald">
              <GiftIcon className="size-5" />
              <h3 className="text-lg font-semibold text-ink">
                Treue-Angebot vor Kündigung (S4Y-{cancelTarget.vertragsId})
              </h3>
            </div>
            <p className="mt-2 text-sm text-slate">
              Bleiben Sie bei Secure4You und sichern Sie sich sofort <strong>10 % Treuerabatt</strong> auf Ihre Jahresprämie (Camunda-Prozess <code className="font-mono">BPA-C-Rueckgewinnung_prototyp</code>).
            </p>
            <div className="mt-4">
              <label className="text-xs font-medium text-ink">Kündigungsgrund</label>
              <input
                value={kuendigungsgrund}
                onChange={(e) => setKuendigungsgrund(e.target.value)}
                className="mt-1 h-10 w-full rounded-md border border-line bg-paper px-3 text-xs text-ink"
              />
            </div>
            <div className="mt-5 flex flex-col gap-2">
              <Button disabled={busy} onClick={() => void handleRetentionAction("BEHALTEN")}>
                10 % Rabatt aktivieren & Vertrag behalten
              </Button>
              <Button
                variant="destructive"
                disabled={busy}
                onClick={() => void handleRetentionAction("KUENDIGEN")}
              >
                Trotzdem endgültig kündigen
              </Button>
              <Button variant="ghost" onClick={() => setCancelTarget(null)}>
                Abbrechen
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
