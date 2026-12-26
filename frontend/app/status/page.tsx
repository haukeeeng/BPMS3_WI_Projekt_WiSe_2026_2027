"use client"

import { useUser } from "@clerk/nextjs"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import {
  Suspense,
  useCallback,
  useEffect,
  useState,
  useSyncExternalStore,
} from "react"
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
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  getActiveInstanceKeySnapshot,
  readActiveAntragMeta,
  readRecentInstanceKeys,
  subscribeActiveAntrag,
} from "@/lib/active-antrag-storage"
import { BACKEND_SLOTS } from "@/lib/backend-slots"
import { isClerkConfigured } from "@/lib/clerk-config"
import { syncVisiblePostfachUnread } from "@/lib/postfach-read-storage"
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
  sparteKey?: string | null
  sparteName?: string | null
  tarifId?: number | null
  tarifName?: string | null
  tarifvariante?: string | null
  grundpraemieMonatlich?: number | null
  basisJahrespraemie?: number | null
  dmnZuschlagJahrEuro?: number | null
  berechneteJahrespraemie?: number | null
  monatsbeitrag?: number | null
  treuerabattAngewendet?: boolean
  deckungssumme?: number | null
  zahlungsweise?: string | null
  widerrufAktiv?: boolean
  remainingWiderrufSeconds?: number
  ablehnungsgrund?: string | null
  pruefnotiz?: string | null
}

interface VertragListItem {
  vertragsId: number
  processInstanceKey?: number | null
  vertragsstatus: string
  kundennummer?: string | null
  vorname?: string | null
  nachname?: string | null
  email?: string | null
  sparteKey?: string | null
  sparteName?: string | null
  tarifName?: string | null
  tarifvariante?: string | null
  grundpraemieMonatlich?: number | null
  basisJahrespraemie?: number | null
  dmnZuschlagJahrEuro?: number | null
  berechneteJahrespraemie?: number | null
  monatsbeitrag?: number | null
  treuerabattAngewendet?: boolean
  deckungssumme?: number | null
  zahlungsweise?: string | null
  ablehnungsgrund?: string | null
  pruefnotiz?: string | null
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
  const searchParams = useSearchParams()
  const rawInstanceKey = searchParams.get("instanceKey")?.trim() ?? ""
  const urlInstanceKey = /^\d+$/.test(rawInstanceKey) ? rawInstanceKey : null

  const storedInstanceKey = useSyncExternalStore(
    subscribeActiveAntrag,
    getActiveInstanceKeySnapshot,
    () => null
  )

  const [clerkEmail, setClerkEmail] = useState<string | null>(null)
  const [staleStoredKey, setStaleStoredKey] = useState<string | null>(null)
  const [liveStatus, setLiveStatus] = useState<LiveStatusData | null>(null)
  const [latestContract, setLatestContract] = useState<VertragListItem | null>(
    null
  )
  const [statusError, setStatusError] = useState<{
    key: string
    message: string
  } | null>(null)
  const [isLoadingStatus, setIsLoadingStatus] = useState<boolean>(false)
  const [hasResolvedFallback, setHasResolvedFallback] = useState<boolean>(false)
  const [widerrufGrund, setWiderrufGrund] = useState<string>("")
  const [isRevoking, setIsRevoking] = useState<boolean>(false)
  const [countdownSec, setCountdownSec] = useState<number>(0)

  const handleClerkEmail = useCallback((email: string | null) => {
    setClerkEmail(email)
  }, [])

  const usableStoredKey =
    storedInstanceKey && storedInstanceKey !== staleStoredKey
      ? storedInstanceKey
      : null

  const targetInstanceKey =
    urlInstanceKey ??
    usableStoredKey ??
    (latestContract?.processInstanceKey
      ? String(latestContract.processInstanceKey)
      : null)

  const loadLatestContract =
    useCallback(async (): Promise<VertragListItem | null> => {
      try {
        if (clerkEmail) {
          const params = new URLSearchParams()
          params.set("email", clerkEmail)
          const recentKeys = readRecentInstanceKeys()
          if (recentKeys.length > 0) {
            params.set("keys", recentKeys.join(","))
          }
          const filteredRes = await fetch(
            `${BACKEND_SLOTS.baseUrl}${BACKEND_SLOTS.contractsPath}?${params.toString()}`,
            { cache: "no-store" }
          )
          if (filteredRes.ok) {
            const filteredList = (await filteredRes.json()) as VertragListItem[]
            if (Array.isArray(filteredList) && filteredList.length > 0) {
              return filteredList[0]
            }
          }
        }

        const fallbackRes = await fetch(
          `${BACKEND_SLOTS.baseUrl}${BACKEND_SLOTS.contractsPath}`,
          { cache: "no-store" }
        )
        if (!fallbackRes.ok) return null
        const data = (await fallbackRes.json()) as VertragListItem[]
        return Array.isArray(data) && data.length > 0 ? data[0] : null
      } catch {
        return null
      }
    }, [clerkEmail])

  const loadLiveStatus = useCallback(
    async (
      key: string
    ): Promise<
      | { ok: true; data: LiveStatusData }
      | { ok: false; statusCode: number; message: string }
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
          return { ok: false, statusCode: response.status, message: msg }
        }
        return { ok: true, data: payload as unknown as LiveStatusData }
      } catch {
        return {
          ok: false,
          statusCode: 0,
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
        | { ok: false; statusCode: number; message: string },
      cancelled: () => boolean
    ) => {
      if (cancelled()) return
      setIsLoadingStatus(false)
      if (!res.ok) {
        if (!urlInstanceKey && key === storedInstanceKey && res.statusCode === 404) {
          setStaleStoredKey(key)
          return
        }
        setStatusError({ key, message: res.message })
        return
      }
      setStatusError(null)
      setLiveStatus(res.data)
      setCountdownSec(
        res.data.widerrufAktiv ? (res.data.remainingWiderrufSeconds ?? 0) : 0
      )
    },
    [urlInstanceKey, storedInstanceKey]
  )

  useEffect(() => {
    if (urlInstanceKey || usableStoredKey) return
    let ignore = false
    void loadLatestContract().then((item) => {
      if (ignore) return
      setLatestContract(item)
      setHasResolvedFallback(true)
    })
    return () => {
      ignore = true
    }
  }, [urlInstanceKey, usableStoredKey, loadLatestContract])

  useEffect(() => {
    if (!targetInstanceKey) return
    let ignore = false
    void loadLiveStatus(targetInstanceKey).then((res) =>
      applyLiveStatusResult(targetInstanceKey, res, () => ignore)
    )
    return () => {
      ignore = true
    }
  }, [targetInstanceKey, loadLiveStatus, applyLiveStatusResult])

  const currentLiveStatus =
    targetInstanceKey &&
    String(liveStatus?.processInstanceKey) === targetInstanceKey
      ? liveStatus
      : null
  const currentStatusError =
    targetInstanceKey && statusError?.key === targetInstanceKey
      ? statusError.message
      : null

  const activeStatusValue = currentLiveStatus?.vertragsstatus
  const shouldPoll =
    Boolean(targetInstanceKey) &&
    (isPollingStatus(activeStatusValue) ||
      Boolean(currentLiveStatus?.widerrufAktiv))

  useEffect(() => {
    if (!currentLiveStatus?.widerrufAktiv) return
    const tick = window.setInterval(() => {
      setCountdownSec((prev) => (prev > 0 ? prev - 1 : 0))
    }, 1000)
    return () => window.clearInterval(tick)
  }, [currentLiveStatus?.widerrufAktiv])

  const handleSofortWiderruf = useCallback(async () => {
    if (!targetInstanceKey) return
    setIsRevoking(true)
    try {
      const response = await fetch(
        `${BACKEND_SLOTS.baseUrl}${BACKEND_SLOTS.widerruf30sPath(targetInstanceKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            kuendigungsgrund:
              widerrufGrund.trim() ||
              "Sofort-Widerruf innerhalb des 30-Sekunden-Widerrufsfensters",
          }),
        }
      )
      const payload = (await response.json().catch(() => ({}))) as Record<
        string,
        unknown
      >
      if (!response.ok) {
        const msg =
          typeof payload.error === "string"
            ? payload.error
            : "Das 30-Sekunden-Widerrufsfenster ist bereits abgelaufen."
        toast.error("Widerruf nicht mehr möglich", { description: msg })
        return
      }
      toast.success("Sofort-Widerruf ausgeführt", {
        description:
          "Der Vertrag wird im laufenden Prozess deaktiviert. Die Bestätigung erscheint im Digitalen Postfach.",
      })
      setCountdownSec(0)
      const refreshed = await loadLiveStatus(targetInstanceKey)
      applyLiveStatusResult(targetInstanceKey, refreshed, () => false)
      window.setTimeout(() => {
        void loadLiveStatus(targetInstanceKey).then((res) =>
          applyLiveStatusResult(targetInstanceKey, res, () => false)
        )
        void syncVisiblePostfachUnread(clerkEmail)
      }, 900)
    } catch {
      toast.error("Verbindungsfehler", {
        description: "Der Statusdienst ist derzeit nicht erreichbar.",
      })
    } finally {
      setIsRevoking(false)
    }
  }, [targetInstanceKey, widerrufGrund, loadLiveStatus, applyLiveStatusResult, clerkEmail])

  useEffect(() => {
    if (!targetInstanceKey || !shouldPoll) return
    let ignore = false

    const pollOnce = () => {
      if (document.visibilityState === "visible") {
        void loadLiveStatus(targetInstanceKey).then((res) =>
          applyLiveStatusResult(targetInstanceKey, res, () => ignore)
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
  }, [targetInstanceKey, shouldPoll, loadLiveStatus, applyLiveStatusResult])

  useEffect(() => {
    if (!currentLiveStatus?.vertragsId) return
    void syncVisiblePostfachUnread(clerkEmail)
  }, [currentLiveStatus?.vertragsId, currentLiveStatus?.vertragsstatus, clerkEmail])

  const storedMeta = readActiveAntragMeta(targetInstanceKey)

  const activeDetail: LiveStatusData | null =
    currentLiveStatus ??
    (storedMeta && !currentStatusError
      ? {
          processInstanceKey: storedMeta.processInstanceKey,
          processState: "ACTIVE",
          vertragsId: null,
          vertragsstatus: "EINGEGANGEN",
          kundennummer: null,
          vorname: storedMeta.vorname,
          nachname: storedMeta.nachname,
          email: storedMeta.email,
          sparteName: "Gesundheit",
          tarifName: storedMeta.tarifName,
          tarifvariante: storedMeta.tarifvariante,
          grundpraemieMonatlich: storedMeta.grundpraemieMonatlich,
          deckungssumme: storedMeta.deckungssumme,
          zahlungsweise: storedMeta.zahlungsweise,
        }
      : !targetInstanceKey && latestContract
        ? {
            processInstanceKey: latestContract.processInstanceKey ?? 0,
            processState:
              latestContract.vertragsstatus === "IN_PRUEFUNG"
                ? "ACTIVE"
                : "COMPLETED",
            vertragsId: latestContract.vertragsId,
            vertragsstatus: latestContract.vertragsstatus,
            kundennummer: latestContract.kundennummer,
            vorname: latestContract.vorname,
            nachname: latestContract.nachname,
            email: latestContract.email,
            sparteName: latestContract.sparteName,
            tarifName: latestContract.tarifName,
            tarifvariante: latestContract.tarifvariante,
            grundpraemieMonatlich: latestContract.grundpraemieMonatlich,
            deckungssumme: latestContract.deckungssumme,
            zahlungsweise: latestContract.zahlungsweise,
            ablehnungsgrund: latestContract.ablehnungsgrund,
            pruefnotiz: latestContract.pruefnotiz,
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
  const step2Active =
    currentStatus === "IN_PRUEFUNG" || currentStatus === "EINGEGANGEN"
  const step3Title = isRejected
    ? "Antrag abgelehnt"
    : isActivated
      ? "Vertrag aktiviert"
      : "Vertragsentscheidung"

  const applicantName = [activeDetail?.vorname, activeDetail?.nachname]
    .filter(Boolean)
    .join(" ")

  const isWaitingForInitialResolution =
    !activeDetail &&
    !currentStatusError &&
    (Boolean(targetInstanceKey) || !hasResolvedFallback)

  return (
    <div className="wrap py-10 md:py-14">
      {isClerkConfigured && (
        <ClerkEmailBridge onEmailChange={handleClerkEmail} />
      )}

      <div className="mx-auto max-w-4xl">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
          <div>
            <h1 className="font-display text-[length:var(--fs-fluid-h1)] leading-[var(--lh-heading)] text-ink">
              Live-Status
            </h1>
            <p className="mt-1.5 text-sm text-slate">
              Verfolgen Sie den aktuellen Bearbeitungsstand Ihres aktiven
              Antrags in Echtzeit.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isLoadingStatus}
              onClick={() => {
                if (targetInstanceKey) {
                  setIsLoadingStatus(true)
                  void loadLiveStatus(targetInstanceKey).then((res) =>
                    applyLiveStatusResult(targetInstanceKey, res, () => false)
                  )
                } else {
                  setIsLoadingStatus(true)
                  void loadLatestContract().then((item) => {
                    setLatestContract(item)
                    setHasResolvedFallback(true)
                    setIsLoadingStatus(false)
                  })
                }
              }}
            >
              <RefreshCwIcon
                className={cn(
                  "size-3.5",
                  isLoadingStatus && "animate-spin"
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
            className="mt-6 flex items-start gap-2.5 rounded-lg border border-[var(--status-danger)] bg-risk-red-tint/60 p-4 text-sm text-ink"
          >
            <AlertCircleIcon
              className="mt-0.5 size-4 shrink-0 text-[var(--status-danger)]"
              aria-hidden="true"
            />
            <span>{currentStatusError}</span>
          </div>
        )}

        {activeDetail ? (
          <>
            <section className="mt-8 overflow-hidden rounded-lg border border-line bg-surface shadow-rest">
              <div className="brand-bar h-[3px] w-full" aria-hidden="true" />
              <div className="p-6">
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-5">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h2 className="text-lg font-semibold text-ink">
                        {formatTarifTitle(
                          activeDetail.tarifName,
                          activeDetail.tarifvariante
                        )}
                      </h2>
                      {shouldPoll && (
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-paper px-2.5 py-0.5 text-[0.6875rem] font-medium text-slate">
                          <span
                            className="size-1.5 rounded-full bg-emerald"
                            aria-hidden="true"
                          />
                          Live-Aktualisierung aktiv
                        </span>
                      )}
                    </div>
                    <p className="mt-1.5 text-sm font-medium text-ink">
                      {presentation.headline}
                    </p>
                    <p className="mt-1 text-sm text-slate">
                      {presentation.detail}
                    </p>
                  </div>
                  <span
                    className={cn(
                      "inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold",
                      presentation.badgeClass
                    )}
                  >
                    {isActivated ? (
                      <ShieldCheckIcon
                        className="size-3.5"
                        aria-hidden="true"
                      />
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

                  <li
                    aria-current={step2Active ? "step" : undefined}
                    className="flex items-center gap-3"
                  >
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

                  <li
                    aria-current={isFinal ? "step" : undefined}
                    className="flex items-center gap-3"
                  >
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

                {/* Eckdaten des aktiven Antrags */}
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
                      {activeDetail.monatsbeitrag != null ||
                      activeDetail.grundpraemieMonatlich != null ? (
                        <span className="font-mono tabular">
                          {EUR_FORMATTER.format(
                            activeDetail.monatsbeitrag ??
                              activeDetail.grundpraemieMonatlich ??
                              0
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
                      {activeDetail.berechneteJahrespraemie != null && (
                        <span className="mt-0.5 block font-mono text-[0.6875rem] tabular text-slate">
                          {EUR_FORMATTER.format(
                            activeDetail.berechneteJahrespraemie
                          )}{" "}
                          / Jahr
                          {activeDetail.dmnZuschlagJahrEuro != null &&
                            activeDetail.basisJahrespraemie != null && (
                              <>
                                {" "}
                                ({EUR_FORMATTER.format(
                                  activeDetail.basisJahrespraemie
                                )}{" "}
                                +{" "}
                                {EUR_FORMATTER.format(
                                  activeDetail.dmnZuschlagJahrEuro
                                )}
                                )
                              </>
                            )}
                          {activeDetail.treuerabattAngewendet && (
                            <span className="ml-1 font-sans font-semibold text-emerald">
                              · 10 % Treuerabatt
                            </span>
                          )}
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
                        ? EUR_INTEGER_FORMATTER.format(
                            activeDetail.deckungssumme
                          )
                        : "Tarifgemäß"}
                      {activeDetail.processInstanceKey > 0 && (
                        <span className="ml-2 text-slate">
                          #{activeDetail.processInstanceKey}
                        </span>
                      )}
                    </dd>
                  </div>
                </dl>

                {isActivated &&
                  activeDetail.widerrufAktiv &&
                  countdownSec > 0 && (
                    <div
                      role="region"
                      aria-label="Sofort-Widerrufsfenster"
                      className="mt-6 rounded-lg border border-emerald/40 bg-emerald-tint/30 p-4 dark:bg-emerald-tint/50"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <h3 className="text-sm font-semibold text-ink dark:text-emerald-tint-fg">
                            Sofort-Widerrufsfenster aktiv (noch{" "}
                            <span className="font-mono tabular">
                              {countdownSec} s
                            </span>
                            )
                          </h3>
                          <p className="mt-1 text-xs leading-relaxed text-slate dark:text-emerald-tint-fg/85">
                            Demo-Abbildung des 14-tägigen Widerrufsrechts im
                            laufenden Prozess (Timer{" "}
                            <span className="font-mono">PT30S</span>). Nach
                            Ablauf bleibt Ihr Vertrag dauerhaft aktiviert.
                          </p>
                        </div>
                        <span className="inline-flex shrink-0 items-center rounded-full border border-emerald/35 bg-surface px-2.5 py-0.5 font-mono text-xs font-semibold tabular text-emerald">
                          {countdownSec} s
                        </span>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          value={widerrufGrund}
                          onChange={(e) => setWiderrufGrund(e.target.value)}
                          placeholder="Optionaler Grund für den Widerruf"
                          className="h-9 min-w-56 flex-1 rounded-md border border-[var(--border-control)] bg-surface px-3 text-xs text-ink outline-none placeholder:text-slate focus-visible:ring-2 focus-visible:ring-ring"
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isRevoking}
                          onClick={() => void handleSofortWiderruf()}
                        >
                          {isRevoking
                            ? "Wird widerrufen…"
                            : "Vertrag jetzt widerrufen"}
                        </Button>
                      </div>
                    </div>
                  )}

                {isRejected && (
                  <div
                    role="status"
                    className="mt-6 rounded-lg border border-[var(--status-danger)]/35 bg-risk-red-tint/45 p-4"
                  >
                    <div className="flex items-start gap-3">
                      <XCircleIcon
                        className="mt-0.5 size-5 shrink-0 text-[var(--status-danger)]"
                        aria-hidden="true"
                      />
                      <div className="min-w-0 flex-1">
                        <h3 className="text-sm font-semibold text-ink">
                          Ablehnungsgrund
                        </h3>
                        <p className="mt-1 text-sm leading-relaxed text-ink">
                          {activeDetail.ablehnungsgrund?.trim() ||
                            "Ablehnung nach Prüfung der Annahmerichtlinien."}
                        </p>
                        <p className="mt-2 text-xs leading-relaxed text-slate">
                          Ihr ausführlicher Ablehnungsbescheid liegt im{" "}
                          <Link
                            href="/postfach"
                            className="font-medium text-ink underline underline-offset-4 hover:no-underline"
                          >
                            Digitalen Postfach
                          </Link>{" "}
                          zum Abruf bereit und wurde zusätzlich automatisiert
                          per E-Mail versendet.
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </section>

            <p className="mt-4">
              <Link
                href="/postfach"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-emerald underline underline-offset-4 hover:no-underline"
              >
                Alle Verträge im Postfach ansehen
                <ArrowRightIcon className="size-3.5" aria-hidden="true" />
              </Link>
            </p>
          </>
        ) : isWaitingForInitialResolution ? (
          <section className="mt-8 rounded-lg border border-line bg-surface p-6 shadow-rest">
            <p className="text-sm font-medium text-ink">
              Aktueller Bearbeitungsstand wird geladen.
            </p>
          </section>
        ) : (
          <section className="mt-8 rounded-lg border border-line bg-surface p-6 shadow-rest">
            <p className="text-sm font-semibold text-ink">
              Aktuell liegt kein aktiver Antrag vor.
            </p>
            <p className="mt-1 text-sm text-slate">
              Starten Sie Ihren Antrag für Zahnzusatz oder Pflegezusatz, um den
              Bearbeitungsstand hier in Echtzeit zu verfolgen.
            </p>
            <div className="mt-5">
              <Button
                variant="spot"
                size="sm"
                nativeButton={false}
                render={<Link href="/antrag" />}
              >
                Antrag starten
                <ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
              </Button>
            </div>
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
