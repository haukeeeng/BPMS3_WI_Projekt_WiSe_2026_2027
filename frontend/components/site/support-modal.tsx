"use client"

import { useUser } from "@clerk/nextjs"
import { useCallback, useEffect, useState, useSyncExternalStore } from "react"
import { createPortal } from "react-dom"
import {
  AlertCircleIcon,
  CheckCircle2Icon,
  CopyIcon,
  LifeBuoyIcon,
  XIcon,
} from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { FIELD_INPUT_BASE_CLASS, FormField } from "@/components/ui/form-field"
import { BACKEND_SLOTS } from "@/lib/backend-slots"
import { isClerkConfigured } from "@/lib/clerk-config"
import {
  SUPPORT_KATEGORIEN,
  subscribeSupportModalOpen,
  type SupportKategorie,
  type SupportModalPrefill,
} from "@/lib/support-modal-bus"
import { cn } from "@/lib/utils"

interface ContractOption {
  vertragsId: number
  tarifName?: string | null
  tarifvariante?: string | null
  vertragsstatus?: string
}

interface ClerkUserSummary {
  name: string
  email: string
}

function ClerkSupportUserBridge({
  onUserChange,
}: {
  onUserChange: (summary: ClerkUserSummary | null) => void
}) {
  const { user, isLoaded } = useUser()

  useEffect(() => {
    if (!isLoaded) return
    if (!user) {
      onUserChange(null)
      return
    }
    const fullName =
      user.fullName?.trim() ||
      [user.firstName, user.lastName].filter(Boolean).join(" ").trim()
    const email = user.primaryEmailAddress?.emailAddress?.trim() ?? ""
    onUserChange({ name: fullName, email })
  }, [isLoaded, user, onUserChange])

  return null
}

const subscribeNoop = () => () => {}

export function SupportModal() {
  const mounted = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false
  )
  const [open, setOpen] = useState(false)
  const [clerkUser, setClerkUser] = useState<ClerkUserSummary | null>(null)
  const [contracts, setContracts] = useState<ContractOption[]>([])

  const [kategorie, setKategorie] = useState<SupportKategorie>(
    "Frage zu Vertrag oder Tarif"
  )
  const [vertragId, setVertragId] = useState("")
  const [kundenName, setKundenName] = useState("")
  const [kundenEmail, setKundenEmail] = useState("")
  const [nachricht, setNachricht] = useState("")

  const [formError, setFormError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [ticketKey, setTicketKey] = useState<number | null>(null)

  const handleClerkUserChange = useCallback(
    (summary: ClerkUserSummary | null) => {
      setClerkUser(summary)
    },
    []
  )

  useEffect(() => {
    return subscribeSupportModalOpen((prefill: SupportModalPrefill) => {
      setKategorie(prefill.kategorie ?? "Frage zu Vertrag oder Tarif")
      setVertragId(prefill.vertragId ?? "")
      setKundenName(prefill.kundenName ?? clerkUser?.name ?? "")
      setKundenEmail(prefill.kundenEmail ?? clerkUser?.email ?? "")
      setNachricht(prefill.nachricht ?? "")
      setFormError(null)
      setTicketKey(null)
      setOpen(true)
    })
  }, [clerkUser])

  useEffect(() => {
    if (!open) return
    let ignore = false

    const url = new URL(`${BACKEND_SLOTS.baseUrl}${BACKEND_SLOTS.contractsPath}`)
    const emailForLookup = clerkUser?.email?.trim()
    if (emailForLookup) {
      url.searchParams.set("email", emailForLookup)
    }

    void fetch(url.toString(), { cache: "no-store" })
      .then((res) => (res.ok ? (res.json() as Promise<unknown>) : null))
      .then((data) => {
        if (ignore || !Array.isArray(data)) return
        const mapped = data
          .filter(
            (item): item is ContractOption =>
              Boolean(item) &&
              typeof item === "object" &&
              typeof (item as ContractOption).vertragsId === "number"
          )
          .slice(0, 25)
        setContracts(mapped)
      })
      .catch(() => {
        // Stille Degradierung, falls Backend offline ist
      })

    return () => {
      ignore = true
    }
  }, [open, clerkUser])

  useEffect(() => {
    if (!open) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isSubmitting) {
        setOpen(false)
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener("keydown", onKeyDown)
    }
  }, [open, isSubmitting])

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const cleanName = kundenName.trim()
    const cleanEmail = kundenEmail.trim()
    const cleanNachricht = nachricht.trim()

    if (!cleanName || !cleanEmail || !cleanNachricht) {
      setFormError(
        "Bitte füllen Sie Ihren Namen, Ihre E-Mail-Adresse und Ihre Nachricht aus."
      )
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setFormError("Bitte geben Sie eine gültige E-Mail-Adresse ein.")
      return
    }

    setIsSubmitting(true)
    setFormError(null)

    try {
      const response = await fetch(
        `${BACKEND_SLOTS.baseUrl}${BACKEND_SLOTS.supportAnfragePath}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            kategorie,
            vertragId: vertragId.trim() || undefined,
            kundenName: cleanName,
            kundenEmail: cleanEmail,
            nachricht: cleanNachricht,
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
        const message =
          (typeof payload?.error === "string" && payload.error.trim()) ||
          (typeof payload?.message === "string" && payload.message.trim()) ||
          `Anfrage konnte nicht gesendet werden (HTTP ${response.status}).`
        setFormError(message)
        return
      }

      const instanceKey = Number(payload?.processInstanceKey)
      if (!Number.isFinite(instanceKey) || instanceKey <= 0) {
        setFormError("Die Antwort enthält keine gültige Ticket-Referenz.")
        return
      }

      setTicketKey(instanceKey)
      toast.success("Support-Anfrage gesendet", {
        description: `Ticket-Nr. ${instanceKey}`,
      })
    } catch {
      setFormError("Der Support-Service ist derzeit nicht erreichbar.")
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleCopyTicket(value: string) {
    try {
      await navigator.clipboard.writeText(value)
      toast.success("Ticketnummer kopiert")
    } catch {
      toast.error("Kopieren fehlgeschlagen")
    }
  }

  return (
    <>
      {isClerkConfigured && (
        <ClerkSupportUserBridge onUserChange={handleClerkUserChange} />
      )}

      {mounted &&
        open &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="support-modal-title"
            onClick={(event) => {
              if (event.target === event.currentTarget && !isSubmitting) {
                setOpen(false)
              }
            }}
            className="s4y-no-print fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm sm:p-6"
          >
            <div className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-lg border border-line-strong bg-surface text-ink shadow-raised">
              <div className="brand-bar h-[3px] w-full shrink-0" aria-hidden="true" />

              <div className="flex shrink-0 items-start justify-between gap-4 border-b border-line px-6 py-4">
                <div>
                  <span className="eyebrow inline-flex items-center gap-1.5">
                    <LifeBuoyIcon className="size-3.5" aria-hidden="true" />
                    Kundenservice &amp; Support
                  </span>
                  <h2
                    id="support-modal-title"
                    className="mt-1 font-display text-xl text-ink"
                  >
                    {ticketKey !== null
                      ? "Anfrage erfolgreich übermittelt"
                      : "Wie können wir Ihnen helfen?"}
                  </h2>
                </div>

                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() => setOpen(false)}
                  aria-label="Support-Dialog schließen"
                  className="inline-grid size-9 shrink-0 cursor-pointer place-items-center rounded-full border border-line-strong bg-paper text-ink transition-colors hover:bg-tint focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
                >
                  <XIcon className="size-4" aria-hidden="true" />
                </button>
              </div>

              <div className="overflow-y-auto">
                {ticketKey !== null ? (
                  <div className="p-6">
                    <div className="rounded-lg border border-emerald/30 bg-emerald-tint/50 p-4">
                      <div className="flex items-start gap-3">
                        <CheckCircle2Icon
                          className="mt-0.5 size-5 shrink-0 text-emerald"
                          aria-hidden="true"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-ink">
                            Ihre Anfrage ist direkt bei unserem Service-Team
                            eingegangen.
                          </p>
                          <p className="mt-1 text-xs leading-relaxed text-slate">
                            Der Vorgang wurde in unserer Camunda Tasklist
                            (Prozess <code className="font-mono">BPA-C-Support</code>)
                            zur Bearbeitung angelegt.
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-3 rounded-md border border-line bg-paper px-4 py-3">
                      <div>
                        <p className="text-xs text-slate">Ihre Ticketnummer</p>
                        <p className="font-mono text-base font-semibold tabular text-ink">
                          {ticketKey}
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => void handleCopyTicket(String(ticketKey))}
                      >
                        <CopyIcon className="size-3.5" aria-hidden="true" />
                        Kopieren
                      </Button>
                    </div>

                    <dl className="mt-4 space-y-2 border-t border-line pt-4 text-xs">
                      <div className="flex justify-between gap-4">
                        <dt className="text-slate">Kategorie</dt>
                        <dd className="text-right font-medium text-ink">
                          {kategorie}
                        </dd>
                      </div>
                      {vertragId.trim() && (
                        <div className="flex justify-between gap-4">
                          <dt className="text-slate">Vertragsnummer</dt>
                          <dd className="font-mono font-medium tabular text-ink">
                            #{vertragId.trim()}
                          </dd>
                        </div>
                      )}
                      <div className="flex justify-between gap-4">
                        <dt className="text-slate">Status</dt>
                        <dd className="font-mono font-semibold text-emerald">
                          EINGEGANGEN
                        </dd>
                      </div>
                    </dl>

                    <div className="mt-6 flex justify-end gap-2">
                      <Button
                        type="button"
                        variant="spot"
                        size="sm"
                        onClick={() => setOpen(false)}
                      >
                        Schließen
                      </Button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleSubmit} noValidate className="space-y-4 p-6">
                    {formError && (
                      <div
                        role="alert"
                        className="flex items-start gap-2.5 rounded-md border border-[var(--status-danger)] bg-risk-red-tint/60 p-3 text-xs text-ink"
                      >
                        <AlertCircleIcon
                          className="mt-0.5 size-4 shrink-0 text-[var(--status-danger)]"
                          aria-hidden="true"
                        />
                        <span>{formError}</span>
                      </div>
                    )}

                    <FormField id="support-kategorie" label="Anliegen / Kategorie" required>
                      {({ id, className }) => (
                        <select
                          id={id}
                          value={kategorie}
                          onChange={(e) =>
                            setKategorie(e.target.value as SupportKategorie)
                          }
                          className={cn(className, "cursor-pointer")}
                        >
                          {SUPPORT_KATEGORIEN.map((item) => (
                            <option key={item} value={item}>
                              {item}
                            </option>
                          ))}
                        </select>
                      )}
                    </FormField>

                    <div>
                      <label
                        htmlFor="support-vertragId"
                        className="mb-1.5 block text-sm font-medium text-ink"
                      >
                        Vertragsnummer{" "}
                        <span className="text-xs font-normal text-slate">
                          (optional)
                        </span>
                      </label>
                      <div className="flex flex-col gap-2 sm:flex-row">
                        {contracts.length > 0 && (
                          <select
                            aria-label="Vorhandenen Vertrag auswählen"
                            value={
                              contracts.some(
                                (c) => String(c.vertragsId) === vertragId.trim()
                              )
                                ? vertragId.trim()
                                : ""
                            }
                            onChange={(e) => {
                              if (e.target.value) setVertragId(e.target.value)
                            }}
                            className={cn(
                              FIELD_INPUT_BASE_CLASS,
                              "cursor-pointer sm:w-1/2"
                            )}
                          >
                            <option value="">Vertrag wählen…</option>
                            {contracts.map((c) => (
                              <option key={c.vertragsId} value={String(c.vertragsId)}>
                                #{c.vertragsId}{" "}
                                {c.tarifName ? `· ${c.tarifName}` : ""}
                                {c.tarifvariante ? ` (${c.tarifvariante})` : ""}
                              </option>
                            ))}
                          </select>
                        )}
                        <input
                          id="support-vertragId"
                          type="text"
                          inputMode="numeric"
                          placeholder="z. B. 10001"
                          value={vertragId}
                          onChange={(e) => setVertragId(e.target.value)}
                          className={cn(
                            FIELD_INPUT_BASE_CLASS,
                            "font-mono tabular",
                            contracts.length > 0 ? "sm:w-1/2" : "w-full"
                          )}
                        />
                      </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <FormField id="support-name" label="Ihr Name" required>
                        {({ id, className }) => (
                          <input
                            id={id}
                            type="text"
                            required
                            placeholder="Max Mustermann"
                            value={kundenName}
                            onChange={(e) => setKundenName(e.target.value)}
                            className={className}
                          />
                        )}
                      </FormField>

                      <FormField id="support-email" label="E-Mail-Adresse" required>
                        {({ id, className }) => (
                          <input
                            id={id}
                            type="email"
                            required
                            placeholder="name@beispiel.de"
                            value={kundenEmail}
                            onChange={(e) => setKundenEmail(e.target.value)}
                            className={className}
                          />
                        )}
                      </FormField>
                    </div>

                    <FormField
                      id="support-nachricht"
                      label="Ihre Nachricht"
                      hint="Schildern Sie kurz Ihr Anliegen oder welche eingelesenen Daten korrigiert werden sollen."
                      required
                    >
                      {({ id, describedBy, className }) => (
                        <textarea
                          id={id}
                          rows={4}
                          required
                          aria-describedby={describedBy}
                          placeholder="Bitte beschreiben Sie Ihr Anliegen..."
                          value={nachricht}
                          onChange={(e) => setNachricht(e.target.value)}
                          className={cn(className, "min-h-24")}
                        />
                      )}
                    </FormField>

                    <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line pt-4">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={isSubmitting}
                        onClick={() => setOpen(false)}
                      >
                        Abbrechen
                      </Button>
                      <Button
                        type="submit"
                        variant="spot"
                        size="sm"
                        disabled={isSubmitting}
                      >
                        {isSubmitting
                          ? "Wird übermittelt…"
                          : "Anfrage an Support senden"}
                      </Button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  )
}
