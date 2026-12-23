"use client"

import { useEffect, useState, useSyncExternalStore } from "react"
import { createPortal } from "react-dom"
import { CheckCircle2Icon, LifeBuoyIcon, XIcon } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { FormField } from "@/components/ui/form-field"
import { BACKEND_SLOTS, DEMO_CUSTOMER } from "@/lib/backend-slots"
import type { PrototypVertragItem } from "@/lib/prototyp-types"
import {
  SUPPORT_KATEGORIEN,
  subscribeSupportModalOpen,
  type SupportKategorie,
  type SupportModalPrefill,
} from "@/lib/support-modal-bus"

const subscribeNoop = () => () => {}

export function SupportModal() {
  const mounted = useSyncExternalStore(subscribeNoop, () => true, () => false)
  const [open, setOpen] = useState(false)
  const [contracts, setContracts] = useState<PrototypVertragItem[]>([])
  const [kategorie, setKategorie] = useState<SupportKategorie>("Frage zu Vertrag oder Tarif")
  const [vertragId, setVertragId] = useState("")
  const [kundenName, setKundenName] = useState<string>(DEMO_CUSTOMER.name)
  const [kundenEmail, setKundenEmail] = useState<string>(DEMO_CUSTOMER.email)
  const [nachricht, setNachricht] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [ticketKey, setTicketKey] = useState<number | null>(null)

  useEffect(() => {
    return subscribeSupportModalOpen((prefill?: SupportModalPrefill) => {
      setTicketKey(null)
      if (prefill?.kategorie) setKategorie(prefill.kategorie)
      if (prefill?.vertragId != null) setVertragId(String(prefill.vertragId))
      if (prefill?.nachricht) setNachricht(prefill.nachricht)
      setOpen(true)
    })
  }, [])

  useEffect(() => {
    if (!open) return
    fetch(`${BACKEND_SLOTS.baseUrl}${BACKEND_SLOTS.contractsPath}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : []))
      .then((data: PrototypVertragItem[]) => setContracts(data))
      .catch(() => setContracts([]))
  }, [open])

  if (!mounted || !open) return null

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSubmitting(true)
    try {
      const res = await fetch(`${BACKEND_SLOTS.baseUrl}${BACKEND_SLOTS.supportAnfragePath}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kategorie,
          vertragId,
          kundenName,
          kundenEmail,
          nachricht,
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || "Support-Anfrage fehlgeschlagen")
        return
      }
      setTicketKey(data.processInstanceKey)
      toast.success(`Support-Ticket #${data.processInstanceKey} im Camunda-Prozess angelegt!`)
    } catch {
      toast.error("Backend auf Port 9090 nicht erreichbar.")
    } finally {
      setSubmitting(false)
    }
  }

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg rounded-2xl border border-line bg-surface p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-line pb-4">
          <div className="flex items-center gap-2.5">
            <LifeBuoyIcon className="size-5 text-emerald" />
            <h2 className="text-lg font-semibold text-ink">Kunden-Support (Camunda Workflow)</h2>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="rounded-full p-1.5 text-slate hover:bg-tint hover:text-ink"
          >
            <XIcon className="size-4" />
          </button>
        </div>

        {ticketKey ? (
          <div className="mt-5 space-y-4">
            <div className="flex items-start gap-3 rounded-xl bg-risk-green-tint p-4 text-ink">
              <CheckCircle2Icon className="mt-0.5 size-5 shrink-0 text-risk-green" />
              <div className="text-sm">
                <p className="font-semibold">Support-Prozess gestartet</p>
                <p className="mt-1 text-slate">
                  Camunda-Instanz <span className="font-mono font-semibold text-ink">#{ticketKey}</span> wurde angelegt und eine Eingangsbestätigung an Ihr E-Mail-Postfach gesendet.
                </p>
              </div>
            </div>
            <Button type="button" className="w-full" onClick={() => setOpen(false)}>
              Schließen
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <FormField id="sup-kat" label="Anliegen / Kategorie" required>
              {(ctrl) => (
                <select
                  id={ctrl.id}
                  value={kategorie}
                  onChange={(e) => setKategorie(e.target.value as SupportKategorie)}
                  className={ctrl.className}
                >
                  {SUPPORT_KATEGORIEN.map((k) => (
                    <option key={k} value={k}>
                      {k}
                    </option>
                  ))}
                </select>
              )}
            </FormField>

            <FormField id="sup-vertrag" label="Betroffener Vertrag (optional)">
              {(ctrl) => (
                <select
                  id={ctrl.id}
                  value={vertragId}
                  onChange={(e) => setVertragId(e.target.value)}
                  className={ctrl.className}
                >
                  <option value="">Kein bestimmter Vertrag</option>
                  {contracts.map((c) => (
                    <option key={c.vertragsId} value={String(c.vertragsId)}>
                      S4Y-{c.vertragsId} · {c.sparteLabel || c.sparte} ({c.vertragsstatus})
                    </option>
                  ))}
                </select>
              )}
            </FormField>

            <div className="grid gap-3 sm:grid-cols-2">
              <FormField id="sup-name" label="Ihr Name" required>
                {(ctrl) => (
                  <input
                    id={ctrl.id}
                    required
                    value={kundenName}
                    onChange={(e) => setKundenName(e.target.value)}
                    className={ctrl.className}
                  />
                )}
              </FormField>
              <FormField id="sup-mail" label="Ihre E-Mail" required>
                {(ctrl) => (
                  <input
                    id={ctrl.id}
                    type="email"
                    required
                    value={kundenEmail}
                    onChange={(e) => setKundenEmail(e.target.value)}
                    className={ctrl.className}
                  />
                )}
              </FormField>
            </div>

            <FormField id="sup-msg" label="Nachricht" required>
              {(ctrl) => (
                <textarea
                  id={ctrl.id}
                  rows={3}
                  required
                  value={nachricht}
                  onChange={(e) => setNachricht(e.target.value)}
                  placeholder="Wie können wir Ihnen helfen?"
                  className={ctrl.className}
                />
              )}
            </FormField>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Abbrechen
              </Button>
              <Button type="submit" disabled={submitting}>
                {submitting ? "Wird gesendet…" : "Support-Ticket absenden"}
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>,
    document.body
  )
}
