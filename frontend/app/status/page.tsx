"use client"

import { useUser } from "@clerk/nextjs"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { Suspense, useCallback, useEffect, useRef, useState } from "react"
import {
  AlertCircleIcon,
  ArrowRightIcon,
  CheckIcon,
  ClockIcon,
  RefreshCwIcon,
  ShieldCheckIcon,
  XCircleIcon,
  XIcon,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  BACKEND_SLOTS,
  RECENT_INSTANCES_STORAGE_KEY,
} from "@/lib/backend-slots"
import { isClerkConfigured } from "@/lib/clerk-config"
import { cn } from "@/lib/utils"

interface LiveStatusData {
  processInstanceKey: number
  processState: string
  hasIncident?: boolean
  startDate?: string | null
  endDate?: string | null
  vertragsId?: number | null
  vertragsstatus: string
  kundennummer?: string | null
  vorname?: string | null
  nachname?: string | null
  email?: string | null
  sparteName?: string | null
  tarifId?: number | null
  tarifName?: string | null
  tarifvariante?: string | null
  grundpraemieMonatlich?: number | null
  deckungssumme?: number | null
  zahlungsweise?: string | null
}

interface VertragListItem {
  vertragsId: number
  processInstanceKey?: number | null
  vertragsstatus: string
  kundennummer?: string | null
  vorname?: string | null
  nachname?: string | null
  email?: string | null
  sparteName?: string | null
  tarifName?: string | null
  tarifvariante?: string | null
  grundpraemieMonatlich?: number | null
  deckungssumme?: number | null
  zahlungsweise?: string | null
}

const EUR_FORMATTER = new Intl.NumberFormat("de-DE", {
  style: "currency",
  currency: "EUR",
})

const EUR_INTEGER_FORMATTER = new Intl.NumberFormat("de-DE", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 0,
})

const ZAHLUNGSWEISE_LABELS: Record<string, string> = {
  MONATLICH: "Monatlich",
  VIERTELJAEHRLICH: "Vierteljährlich",
  HALBJAEHRLICH: "Halbjährlich",
  JAEHRLICH: "Jährlich",
}

interface StatusPresentation {
  badge: string
  badgeClass: string
  headline: string
  detail: string
}

function getStatusPresentation(status: string): StatusPresentation {
  switch (status) {
    case "AKTIVIERT":
      return {
        badge: "Vertrag aktiviert",
        badgeClass: "bg-risk-green-tint text-risk-green",
        headline: "Ihr Versicherungsvertrag ist aktiv.",
        detail:
          "Die Tarif- und Risikoprüfung wurde abgeschlossen und Ihr Vertrag in den Bestand übernommen.",
      }
    case "IN_PRUEFUNG":
      return {
        badge: "In Risikoprüfung",
        badgeClass: "bg-risk-amber-tint text-ink",
        headline: "Ihr Antrag befindet sich in der fachlichen Risikoprüfung.",
        detail:
          "Unsere Fachabteilung prüft Ihre Angaben. Diese Ansicht aktualisiert sich automatisch, sobald eine Entscheidung vorliegt.",
      }
    case "ABGELEHNT":
      return {
        badge: "Antrag abgelehnt",
        badgeClass: "bg-risk-red-tint text-ink",
        headline: "Ihr Antrag konnte nicht angenommen werden.",
        detail:
          "Auf Basis der Annahmerichtlinien ist kein Vertragsabschluss möglich. Es entstehen Ihnen keine Kosten.",
      }
    case "DEAKTIVIERT":
      return {
        badge: "Vertrag beendet",
        badgeClass: "bg-tint text-slate",
        headline: "Dieser Vertrag ist deaktiviert.",
        detail: "Der Vertrag wird nicht mehr aktiv geführt.",
      }
    default:
      return {
        badge: "Antrag eingegangen",
        badgeClass: "bg-emerald-tint text-emerald-tint-fg",
        headline: "Ihr Antrag wird gerade geprüft.",
        detail:
          "Ihre Angaben werden an die Tarif- und Risikoprüfung übergeben.",
      }
  }
}

function readRecentInstances(): number[] {
  try {
    const raw = window.localStorage.getItem(RECENT_INSTANCES_STORAGE_KEY)
    const parsed = raw ? (JSON.parse(raw) as unknown) : []
    return Array.isArray(parsed)
      ? parsed.filter((entry): entry is number => typeof entry === "number")
      : []
  } catch {
    return []
  }
}

function isPollingStatus(status: string | undefined): boolean {
  return !status || status === "EINGEGANGEN" || status === "IN_PRUEFUNG"
}

function formatTarifTitle(
  tarifName?: string | null,
  tarifvariante?: string | null
): string {
  if (tarifName && tarifvariante) return `${tarifName}, ${tarifvariante}`
  return tarifName || "Gesundheitstarif"
}

function ClerkEmailBridge({
  onEmailChange,
}: {
  onEmailChange: (email: string | null) => void
}) {
  const { user, isLoaded } = useUser()

  useEffect(() => {
    if (!isLoaded) return
    onEmailChange(user?.primaryEmailAddress?.emailAddress ?? null)
  }, [isLoaded, user, onEmailChange])

  return null
}

function StatusPageInner() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const rawInstanceKey = searchParams.get("instanceKey")?.trim() ?? ""
  const instanceKey = /^\d+$/.test(rawInstanceKey) ? rawInstanceKey : null
  const rawVertragId = searchParams.get("vertragId")?.trim() ?? ""
  const selectedVertragId = /^\d+$/.test(rawVertragId)
    ? Number(rawVertragId)
    : null

  const [clerkEmail, setClerkEmail] = useState<string | null>(null)
  const [liveStatus, setLiveStatus] = useState<LiveStatusData | null>(null)
  const [statusError, setStatusError] = useState<{
    key: string
    message: string
  } | null>(null)
  const [contracts, setContracts] = useState<VertragListItem[]>([])
  const [isLoadingStatus, setIsLoadingStatus] = useState<boolean>(false)
  const [isLoadingList, setIsLoadingList] = useState<boolean>(false)
  const [hasLoadedList, setHasLoadedList] = useState<boolean>(false)
  const lastFetchedStatusRef = useRef<string | null>(null)

  const handleClerkEmail = useCallback((email: string | null) => {
    setClerkEmail(email)
  }, [])

  const loadContracts = useCallback(async (): Promise<VertragListItem[] | null> => {
    try {
      const params = new URLSearchParams()
      if (clerkEmail) {
        params.set("email", clerkEmail)
        const recentKeys = readRecentInstances()
        if (recentKeys.length > 0) {
          params.set("keys", recentKeys.join(","))
        }
      }
      const query = params.toString()
      const url = `${BACKEND_SLOTS.baseUrl}${BACKEND_SLOTS.contractsPath}${query ? `?${query}` : ""}`
      const response = await fetch(url, { cache: "no-store" })
      if (!response.ok) return null
      const data = (await response.json()) as VertragListItem[]
      return Array.isArray(data) ? data : null
    } catch {
      return null
    }
  }, [clerkEmail])

  const loadLiveStatus = useCallback(
    async (
      key: string
    ): Promise<
      | { ok: true; data: LiveStatusData }
      | { ok: false; message: string }
    > => {
      try {
        const response = await fetch(
          `${BACKEND_SLOTS.baseUrl}${BACKEND_SLOTS.statusPath}/${key}`,
          { cache: "no-store" }
        )
        const payload = (await response.json()) as Record<string, unknown>
        if (!response.ok) {
          const msg =
            typeof payload?.error === "string"
              ? payload.error
              : typeof payload?.message === "string"
                ? payload.message
                : `Vorgang ${key} konnte nicht geladen werden.`
          return { ok: false, message: msg }
        }
        return { ok: true, data: payload as unknown as LiveStatusData }
      } catch {
        return {
          ok: false,
          message: "Der Statusdienst ist derzeit nicht erreichbar.",
        }
      }
    },
    []
  )

  const applyLiveStatusResult = useCallback(
    (
      key: string,
      res:
        | { ok: true; data: LiveStatusData }
        | { ok: false; message: string },
      cancelled: () => boolean
    ) => {
      if (cancelled()) return
      setIsLoadingStatus(false)
      if (!res.ok) {
        setStatusError({ key, message: res.message })
        return
      }
      setStatusError(null)
      setLiveStatus(res.data)
      if (lastFetchedStatusRef.current !== res.data.vertragsstatus) {
        lastFetchedStatusRef.current = res.data.vertragsstatus
        if (
          res.data.vertragsstatus === "AKTIVIERT" ||
          res.data.vertragsstatus === "ABGELEHNT" ||
          res.data.vertragsstatus === "IN_PRUEFUNG"
        ) {
          void loadContracts().then((list) => {
            if (!cancelled() && list) setContracts(list)
          })
        }
      }
    },
    [loadContracts]
  )

  useEffect(() => {
    let ignore = false
    void loadContracts().then((list) => {
      if (ignore) return
      if (list) setContracts(list)
      setIsLoadingList(false)
      setHasLoadedList(true)
    })
    return () => {
      ignore = true
    }
  }, [loadContracts])

  useEffect(() => {
    lastFetchedStatusRef.current = null
    if (!instanceKey) return
    let ignore = false
    void loadLiveStatus(instanceKey).then((res) =>
      applyLiveStatusResult(instanceKey, res, () => ignore)
    )
    return () => {
      ignore = true
    }
  }, [instanceKey, loadLiveStatus, applyLiveStatusResult])

  const currentLiveStatus =
    instanceKey && liveStatus?.processInstanceKey === Number(instanceKey)
      ? liveStatus
      : null
  const currentStatusError =
    instanceKey && statusError?.key === instanceKey ? statusError.message : null

  const activeStatusValue = currentLiveStatus?.vertragsstatus
  const shouldPoll = Boolean(instanceKey) && isPollingStatus(activeStatusValue)

  useEffect(() => {
    if (!instanceKey || !shouldPoll) return
    let ignore = false

    const pollOnce = () => {
      if (document.visibilityState === "visible") {
        void loadLiveStatus(instanceKey).then((res) =>
          applyLiveStatusResult(instanceKey, res, () => ignore)
        )
      }
    }

    const timer = window.setInterval(pollOnce, 2000)
    document.addEventListener("visibilitychange", pollOnce)

    return () => {
      ignore = true
      window.clearInterval(timer)
      document.removeEventListener("visibilitychange", pollOnce)
    }
  }, [instanceKey, shouldPoll, loadLiveStatus, applyLiveStatusResult])

  const fallbackContract =
    !instanceKey && contracts.length > 0
      ? contracts.find((c) => c.vertragsId === selectedVertragId) ??
        contracts[0]
      : null

  const activeDetail: LiveStatusData | null =
    currentLiveStatus ??
    (fallbackContract
      ? {
          processInstanceKey: fallbackContract.processInstanceKey ?? 0,
          processState:
            fallbackContract.vertragsstatus === "IN_PRUEFUNG"
              ? "ACTIVE"
              : "COMPLETED",
          vertragsId: fallbackContract.vertragsId,
          vertragsstatus: fallbackContract.vertragsstatus,
          kundennummer: fallbackContract.kundennummer,
          vorname: fallbackContract.vorname,
          nachname: fallbackContract.nachname,
          email: fallbackContract.email,
          sparteName: fallbackContract.sparteName,
          tarifName: fallbackContract.tarifName,
          tarifvariante: fallbackContract.tarifvariante,
          grundpraemieMonatlich: fallbackContract.grundpraemieMonatlich,
          deckungssumme: fallbackContract.deckungssumme,
          zahlungsweise: fallbackContract.zahlungsweise,
        }
      : null)

  const currentStatus = activeDetail?.vertragsstatus ?? "EINGEGANGEN"
  const presentation = getStatusPresentation(currentStatus)
  const isFinal =
    currentStatus === "AKTIVIERT" ||
    currentStatus === "ABGELEHNT" ||
    currentStatus === "DEAKTIVIERT"
  const isRejected = currentStatus === "ABGELEHNT"
  const isActivated = currentStatus === "AKTIVIERT"

  const step1Done = true
  const step2Done = isFinal
  const step2Active = currentStatus === "IN_PRUEFUNG" || currentStatus === "EINGEGANGEN"
  const step3Title = isRejected
    ? "Antrag abgelehnt"
    : isActivated
      ? "Vertrag aktiviert"
      : "Vertragsentscheidung"

  const applicantName = [activeDetail?.vorname, activeDetail?.nachname]
    .filter(Boolean)
    .join(" ")

  function handleSelectContract(item: VertragListItem) {
    if (item.processInstanceKey) {
      router.replace(`/status?instanceKey=${item.processInstanceKey}`, {
        scroll: false,
      })
    } else {
      router.replace(`/status?vertragId=${item.vertragsId}`, { scroll: false })
    }
  }

  return (
    <div className="wrap py-10 md:py-14">
      {isClerkConfigured && (
        <ClerkEmailBridge onEmailChange={handleClerkEmail} />
      )}

      <div className="mx-auto max-w-4xl">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
          <div>
            <h1 className="font-display text-[length:var(--fs-fluid-h1)] leading-[var(--lh-heading)] text-ink">
              Antragsstatus und Verträge
            </h1>
            <p className="mt-1.5 text-sm text-slate">
              Verfolgen Sie Ihren aktuellen Antrag und Ihre eingereichten
              Verträge.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isLoadingStatus || isLoadingList}
              onClick={() => {
                setIsLoadingList(true)
                void loadContracts().then((list) => {
                  if (list) setContracts(list)
                  setIsLoadingList(false)
                  setHasLoadedList(true)
                })
                if (instanceKey) {
                  setIsLoadingStatus(true)
                  void loadLiveStatus(instanceKey).then((res) =>
                    applyLiveStatusResult(instanceKey, res, () => false)
                  )
                }
              }}
            >
              <RefreshCwIcon
                className={cn(
                  "size-3.5",
                  (isLoadingStatus || isLoadingList) && "animate-spin"
                )}
                aria-hidden="true"
              />
              Aktualisieren
            </Button>
            <Button
              variant="spot"
              size="sm"
              nativeButton={false}
              render={<Link href="/antrag" />}
            >
              Neuen Antrag stellen
              <ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
            </Button>
          </div>
        </div>

        {currentStatusError && (
          <div
            role="alert"
            className="mt-6 flex items-start gap-2.5 rounded-md border border-[var(--status-danger)] bg-risk-red-tint/60 p-4 text-sm text-ink"
          >
            <AlertCircleIcon
              className="mt-0.5 size-4 shrink-0 text-[var(--status-danger)]"
              aria-hidden="true"
            />
            <span>{currentStatusError}</span>
          </div>
        )}

        {activeDetail ? (
          <section className="mt-8 overflow-hidden rounded-lg border border-line bg-surface shadow-rest">
            <div className="brand-bar h-[3px] w-full" aria-hidden="true" />
            <div className="p-6">
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-5">
                <div>
                  <h2 className="text-lg font-semibold text-ink">
                    {formatTarifTitle(
                      activeDetail.tarifName,
                      activeDetail.tarifvariante
                    )}
                  </h2>
                  <p className="mt-1 text-sm text-ink">
                    {presentation.headline}
                  </p>
                  <p className="mt-1 text-sm text-slate">{presentation.detail}</p>
                </div>
                <span
                  className={cn(
                    "inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold",
                    presentation.badgeClass
                  )}
                >
                  {isActivated ? (
                    <ShieldCheckIcon className="size-3.5" aria-hidden="true" />
                  ) : isRejected ? (
                    <XCircleIcon className="size-3.5" aria-hidden="true" />
                  ) : (
                    <ClockIcon className="size-3.5" aria-hidden="true" />
                  )}
                  {presentation.badge}
                </span>
              </div>

              {/* 3-Stationen-Fortschritt */}
              <ol
                aria-label="Bearbeitungsstand"
                className="mt-6 grid gap-4 border-b border-line pb-6 sm:grid-cols-3"
              >
                <li className="flex items-center gap-3">
                  <span
                    className={cn(
                      "grid size-7 shrink-0 place-items-center rounded-full font-mono text-xs font-semibold",
                      step1Done
                        ? "bg-primary text-primary-foreground"
                        : "border border-line-strong bg-surface text-slate"
                    )}
                  >
                    <CheckIcon className="size-3.5" aria-hidden="true" />
                  </span>
                  <span className="text-sm font-medium text-ink">
                    Antrag eingegangen
                  </span>
                </li>

                <li className="flex items-center gap-3">
                  <span
                    className={cn(
                      "grid size-7 shrink-0 place-items-center rounded-full font-mono text-xs font-semibold",
                      step2Done
                        ? "bg-primary text-primary-foreground"
                        : step2Active
                          ? "border-2 border-emerald bg-emerald-tint text-emerald-tint-fg"
                          : "border border-line-strong bg-surface text-slate"
                    )}
                  >
                    {step2Done ? (
                      <CheckIcon className="size-3.5" aria-hidden="true" />
                    ) : (
                      "2"
                    )}
                  </span>
                  <span className="text-sm font-medium text-ink">
                    Tarif- und Risikoprüfung
                  </span>
                </li>

                <li className="flex items-center gap-3">
                  <span
                    className={cn(
                      "grid size-7 shrink-0 place-items-center rounded-full font-mono text-xs font-semibold",
                      isRejected
                        ? "border-2 border-[var(--status-danger)] bg-risk-red-tint text-ink"
                        : isActivated
                          ? "bg-primary text-primary-foreground"
                          : "border border-line-strong bg-surface text-slate"
                    )}
                  >
                    {isRejected ? (
                      <XIcon className="size-3.5" aria-hidden="true" />
                    ) : isActivated ? (
                      <CheckIcon className="size-3.5" aria-hidden="true" />
                    ) : (
                      "3"
                    )}
                  </span>
                  <span
                    className={cn(
                      "text-sm font-medium",
                      isFinal ? "text-ink" : "text-slate"
                    )}
                  >
                    {step3Title}
                  </span>
                </li>
              </ol>

              {/* Eckdaten */}
              <dl className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <dt className="text-xs text-slate">Vertragsnummer</dt>
                  <dd className="mt-1 font-mono text-xs font-semibold tabular text-ink">
                    {activeDetail.vertragsId
                      ? `#${activeDetail.vertragsId}`
                      : "Wird angelegt"}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate">Versicherte Person</dt>
                  <dd className="mt-1 text-xs font-medium text-ink">
                    {applicantName || "Kundenkonto"}
                    {activeDetail.kundennummer && (
                      <span className="ml-1.5 font-mono tabular text-slate">
                        ({activeDetail.kundennummer})
                      </span>
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate">Beitrag und Zahlweise</dt>
                  <dd className="mt-1 text-xs font-medium text-ink">
                    {activeDetail.grundpraemieMonatlich != null ? (
                      <span className="font-mono tabular">
                        {EUR_FORMATTER.format(
                          activeDetail.grundpraemieMonatlich
                        )}{" "}
                        / Monat
                      </span>
                    ) : (
                      "Gemäß Tarif"
                    )}
                    {activeDetail.zahlungsweise && (
                      <span className="ml-1.5 text-slate">
                        ({ZAHLUNGSWEISE_LABELS[activeDetail.zahlungsweise] ??
                          activeDetail.zahlungsweise})
                      </span>
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate">
                    Deckungssumme und Referenz
                  </dt>
                  <dd className="mt-1 font-mono text-xs tabular text-ink">
                    {activeDetail.deckungssumme != null
                      ? EUR_INTEGER_FORMATTER.format(activeDetail.deckungssumme)
                      : "Tarifgemäß"}
                    {activeDetail.processInstanceKey > 0 && (
                      <span className="ml-2 text-slate">
                        #{activeDetail.processInstanceKey}
                      </span>
                    )}
                  </dd>
                </div>
              </dl>
            </div>
          </section>
        ) : (
          hasLoadedList && !isLoadingList && (
            <section className="mt-8 rounded-lg border border-line bg-surface p-6 shadow-rest">
              <p className="text-sm font-semibold text-ink">
                Es liegen noch keine eingereichten Anträge vor.
              </p>
              <p className="mt-1 text-sm text-slate">
                Starten Sie Ihren ersten Antrag für Zahnzusatz oder
                Pflegezusatz.
              </p>
              <div className="mt-5">
                <Button
                  variant="spot"
                  size="sm"
                  nativeButton={false}
                  render={<Link href="/antrag" />}
                >
                  Antrag stellen
                  <ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
                </Button>
              </div>
            </section>
          )
        )}

        {/* Hairline-Liste aller eingereichten Anträge und Verträge */}
        {contracts.length > 0 && (
          <section className="mt-8 overflow-hidden rounded-lg border border-line bg-surface shadow-rest">
            <div className="flex items-center justify-between border-b border-line px-6 py-4">
              <h2 className="text-base font-semibold text-ink">
                Eingereichte Anträge und Verträge
              </h2>
              <span className="font-mono text-xs tabular text-slate">
                {contracts.length}
              </span>
            </div>
            <ul className="divide-y divide-line">
              {contracts.map((item) => {
                const badge = getStatusPresentation(item.vertragsstatus)
                const selected =
                  activeDetail?.vertragsId === item.vertragsId ||
                  (Boolean(item.processInstanceKey) &&
                    activeDetail?.processInstanceKey ===
                      item.processInstanceKey)
                const person = [item.vorname, item.nachname]
                  .filter(Boolean)
                  .join(" ")
                return (
                  <li key={item.vertragsId}>
                    <button
                      type="button"
                      onClick={() => handleSelectContract(item)}
                      className={cn(
                        "flex min-h-14 w-full cursor-pointer flex-wrap items-center justify-between gap-4 px-6 py-4 text-left transition-colors duration-150",
                        selected ? "bg-tint/70" : "hover:bg-tint/45"
                      )}
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-ink">
                          {formatTarifTitle(item.tarifName, item.tarifvariante)}
                        </p>
                        <p className="mt-0.5 text-xs text-slate">
                          {person || "Kundenkonto"}
                          <span className="ml-2 font-mono tabular">
                            #{item.vertragsId}
                          </span>
                        </p>
                      </div>

                      <div className="flex items-center gap-4">
                        {item.grundpraemieMonatlich != null && (
                          <span className="hidden font-mono text-xs tabular text-slate sm:inline">
                            {EUR_FORMATTER.format(item.grundpraemieMonatlich)} /{" "}
                            {item.zahlungsweise
                              ? (ZAHLUNGSWEISE_LABELS[item.zahlungsweise] ??
                                "Monat")
                              : "Monat"}
                          </span>
                        )}
                        <span
                          className={cn(
                            "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold",
                            badge.badgeClass
                          )}
                        >
                          {badge.badge}
                        </span>
                      </div>
                    </button>
                  </li>
                )
              })}
            </ul>
          </section>
        )}
      </div>
    </div>
  )
}

export default function StatusPage() {
  return (
    <Suspense
      fallback={
        <div className="wrap py-10 md:py-14">
          <div className="mx-auto h-10 max-w-4xl rounded-md bg-tint" />
        </div>
      }
    >
      <StatusPageInner />
    </Suspense>
  )
}
