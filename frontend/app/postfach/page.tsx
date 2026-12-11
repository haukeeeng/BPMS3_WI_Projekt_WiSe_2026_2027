"use client"

import { useUser } from "@clerk/nextjs"
import Link from "next/link"
import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react"
import {
  AlertCircleIcon,
  ArrowRightIcon,
  CheckCheckIcon,
  ClockIcon,
  DownloadIcon,
  FileTextIcon,
  FileX2Icon,
  MailIcon,
  PrinterIcon,
  RefreshCwIcon,
  ShieldCheckIcon,
  XCircleIcon,
  XIcon,
} from "lucide-react"
import { toast } from "sonner"

import { Logo } from "@/components/brand/logo"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { readRecentInstanceKeys } from "@/lib/active-antrag-storage"
import { BACKEND_SLOTS, CAMUNDA_SLOTS } from "@/lib/backend-slots"
import { isClerkConfigured } from "@/lib/clerk-config"
import {
  getReadPostfachIdsRawSnapshot,
  markAllPostfachIdsRead,
  markPostfachIdRead,
  parseReadPostfachIds,
  saveKnownPostfachIds,
  subscribePostfachRead,
} from "@/lib/postfach-read-storage"
import { cn } from "@/lib/utils"

interface VertragItem {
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

type PostfachTab = "vertraege" | "dokumente"

interface PostfachDocument {
  id: string
  contract: VertragItem
  category: "Police" | "Mitteilung" | "Bescheid"
  title: string
  summary: string
  actionLabel: string
  letterHeading: string
  letterBody: string
  extraHint?: string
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

const BERLIN_DATE_FORMATTER = new Intl.DateTimeFormat("de-DE", {
  dateStyle: "medium",
  timeZone: "Europe/Berlin",
})

const ZAHLUNGSWEISE_LABELS: Record<string, string> = {
  MONATLICH: "Monatlich",
  VIERTELJAEHRLICH: "Vierteljährlich",
  HALBJAEHRLICH: "Halbjährlich",
  JAEHRLICH: "Jährlich",
}

function formatTarifTitle(
  tarifName?: string | null,
  tarifvariante?: string | null
): string {
  if (tarifName && tarifvariante) return `${tarifName}, ${tarifvariante}`
  return tarifName || "Gesundheitstarif"
}

function getStatusPresentation(status: string) {
  switch (status) {
    case "AKTIVIERT":
      return {
        label: "AKTIVIERT",
        readable: "Vertrag aktiviert",
        badgeClass: "bg-risk-green-tint text-risk-green",
        icon: ShieldCheckIcon,
      }
    case "IN_PRUEFUNG":
      return {
        label: "IN_PRUEFUNG",
        readable: "In Risikoprüfung",
        badgeClass: "bg-risk-amber-tint text-ink",
        icon: ClockIcon,
      }
    case "ABGELEHNT":
      return {
        label: "ABGELEHNT",
        readable: "Antrag abgelehnt",
        badgeClass: "bg-risk-red-tint text-ink",
        icon: XCircleIcon,
      }
    case "DEAKTIVIERT":
      return {
        label: "DEAKTIVIERT",
        readable: "Vertrag beendet",
        badgeClass: "bg-tint text-slate",
        icon: ClockIcon,
      }
    default:
      return {
        label: status || "EINGEGANGEN",
        readable: "Antrag eingegangen",
        badgeClass: "bg-emerald-tint text-emerald-tint-fg",
        icon: ClockIcon,
      }
  }
}

function buildDocumentForContract(contract: VertragItem): PostfachDocument {
  const tarifTitle = formatTarifTitle(
    contract.tarifName,
    contract.tarifvariante
  )
  switch (contract.vertragsstatus) {
    case "AKTIVIERT":
      return {
        id: `doc-${contract.vertragsId}-police`,
        contract,
        category: "Police",
        title: "Versicherungsschein (PDF)",
        summary:
          "Ihr Versicherungsschutz ist aktiv. Der Versicherungsschein steht zur Ansicht und zum Drucken bereit.",
        actionLabel: "Versicherungsschein ansehen / drucken",
        letterHeading: `Versicherungsschein zu Vertrag #${contract.vertragsId}`,
        letterBody: `Wir bestätigen Ihren aktiven Versicherungsschutz im Tarif ${tarifTitle} bei der Secure4You AG. Alle vereinbarten Leistungen gelten ab sofort im Rahmen der unten aufgeführten Vertragskonditionen.`,
        extraHint:
          "Widerrufsbelehrung: Sie können Ihre Vertragserklärung innerhalb von 14 Tagen ohne Angabe von Gründen in Textform widerrufen.",
      }
    case "IN_PRUEFUNG":
      return {
        id: `doc-${contract.vertragsId}-pruefung`,
        contract,
        category: "Mitteilung",
        title: "Eingangsbestätigung und Risikoprüfung",
        summary:
          "Ihr Antrag ist eingegangen und befindet sich in der fachlichen Risikoprüfung.",
        actionLabel: "Bestätigung ansehen / drucken",
        letterHeading: `Eingangsbestätigung zu Antrag #${contract.vertragsId}`,
        letterBody: `Vielen Dank für Ihren Antrag auf den Tarif ${tarifTitle}. Ihre Angaben befinden sich derzeit in der fachlichen Risikoprüfung durch unsere Abteilung. Sobald eine Entscheidung vorliegt, wird Ihr Status automatisch aktualisiert.`,
      }
    case "ABGELEHNT":
      return {
        id: `doc-${contract.vertragsId}-bescheid`,
        contract,
        category: "Bescheid",
        title: "Prüfbescheid zum Antrag",
        summary:
          "Ihr Antrag konnte nach Prüfung der Annahmerichtlinien nicht angenommen werden.",
        actionLabel: "Bescheid ansehen / drucken",
        letterHeading: `Prüfbescheid zu Antrag #${contract.vertragsId}`,
        letterBody: `Nach Prüfung Ihrer Angaben zum Tarif ${tarifTitle} können wir leider keinen Versicherungsvertrag anbieten. Aus diesem Antrag entstehen Ihnen keinerlei Kosten oder Verpflichtungen.`,
      }
    case "DEAKTIVIERT":
      return {
        id: `doc-${contract.vertragsId}-deaktiviert`,
        contract,
        category: "Mitteilung",
        title: "Vertragsinformation",
        summary: "Dieser Vertrag wird nicht mehr aktiv geführt.",
        actionLabel: "Dokument ansehen / drucken",
        letterHeading: `Vertragsinformation zu Vertrag #${contract.vertragsId}`,
        letterBody: `Der Versicherungsvertrag im Tarif ${tarifTitle} ist deaktiviert und wird nicht mehr aktiv im Bestand geführt.`,
      }
    default:
      return {
        id: `doc-${contract.vertragsId}-eingang`,
        contract,
        category: "Mitteilung",
        title: "Antragseingang bestätigt",
        summary: "Ihr Antrag wurde an die Tarif- und Risikoprüfung übergeben.",
        actionLabel: "Bestätigung ansehen / drucken",
        letterHeading: `Antragseingang zu Vorgang #${contract.vertragsId}`,
        letterBody: `Ihr Antrag zum Tarif ${tarifTitle} ist bei der Secure4You AG eingegangen und wird automatisiert geprüft.`,
      }
  }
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

function PostfachPageInner() {
  const [clerkEmail, setClerkEmail] = useState<string | null>(null)
  const [contracts, setContracts] = useState<VertragItem[]>([])
  const [isLoading, setIsLoading] = useState<boolean>(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<PostfachTab>("vertraege")
  const [selectedDoc, setSelectedDoc] = useState<PostfachDocument | null>(null)
  const readIdsRaw = useSyncExternalStore(
    subscribePostfachRead,
    getReadPostfachIdsRawSnapshot,
    () => "[]"
  )
  const readIdSet = useMemo(() => parseReadPostfachIds(readIdsRaw), [readIdsRaw])
  const unreadCount = useMemo(
    () => contracts.filter((item) => !readIdSet.has(item.vertragsId)).length,
    [contracts, readIdSet]
  )

  const handleClerkEmail = useCallback((email: string | null) => {
    setClerkEmail(email)
  }, [])

  const fetchContracts = useCallback(async (): Promise<{
    ok: true
    items: VertragItem[]
  } | {
    ok: false
    message: string
  }> => {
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
          const filteredData = (await filteredRes.json()) as VertragItem[]
          if (Array.isArray(filteredData) && filteredData.length > 0) {
            const sorted = [...filteredData].sort(
              (a, b) => b.vertragsId - a.vertragsId
            )
            return { ok: true, items: sorted }
          }
        }
      }

      const response = await fetch(
        `${BACKEND_SLOTS.baseUrl}${BACKEND_SLOTS.contractsPath}`,
        { cache: "no-store" }
      )
      if (!response.ok) {
        return {
          ok: false,
          message: `Vertragsdaten konnten nicht geladen werden (HTTP ${response.status}).`,
        }
      }
      const data = (await response.json()) as VertragItem[]
      const sorted = Array.isArray(data)
        ? [...data].sort((a, b) => b.vertragsId - a.vertragsId)
        : []
      return { ok: true, items: sorted }
    } catch {
      return {
        ok: false,
        message: "Der Vertragsdienst ist derzeit nicht erreichbar.",
      }
    }
  }, [clerkEmail])

  const applyContractsResult = useCallback(
    (
      result:
        | { ok: true; items: VertragItem[] }
        | { ok: false; message: string },
      cancelled: () => boolean
    ) => {
      if (cancelled()) return
      setIsLoading(false)
      if (!result.ok) {
        setLoadError(result.message)
        return
      }
      setLoadError(null)
      setContracts(result.items)
      saveKnownPostfachIds(result.items.map((item) => item.vertragsId))
    },
    []
  )

  useEffect(() => {
    let ignore = false
    void fetchContracts().then((res) =>
      applyContractsResult(res, () => ignore)
    )
    return () => {
      ignore = true
    }
  }, [fetchContracts, applyContractsResult])

  useEffect(() => {
    if (!selectedDoc) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSelectedDoc(null)
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [selectedDoc])

  const documents = contracts.map(buildDocumentForContract)
  const todayFormatted = BERLIN_DATE_FORMATTER.format(new Date())

  return (
    <div className={cn("wrap py-10 md:py-14", selectedDoc && "s4y-print-root")}>
      {isClerkConfigured && (
        <ClerkEmailBridge onEmailChange={handleClerkEmail} />
      )}

      <div className={cn("mx-auto max-w-4xl", selectedDoc && "s4y-no-print")}>
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
          <div>
            <h1 className="font-display text-[length:var(--fs-fluid-h1)] leading-[var(--lh-heading)] text-ink">
              Digitales Postfach
            </h1>
            <p className="mt-1.5 text-sm text-slate">
              Hier finden Sie all Ihre eingereichten Verträge,
              Versicherungsscheine und Prüfbescheide an einem Ort.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {unreadCount > 0 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() =>
                  markAllPostfachIdsRead(
                    contracts.map((item) => item.vertragsId)
                  )
                }
              >
                <CheckCheckIcon className="size-3.5" aria-hidden="true" />
                Alle als gelesen markieren
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={isLoading}
              onClick={() => {
                setIsLoading(true)
                void fetchContracts().then((res) =>
                  applyContractsResult(res, () => false)
                )
              }}
            >
              <RefreshCwIcon
                className={cn("size-3.5", isLoading && "animate-spin")}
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

        {loadError && (
          <div
            role="alert"
            className="mt-6 flex items-start gap-2.5 rounded-lg border border-[var(--status-danger)] bg-risk-red-tint/60 p-4 text-sm text-ink"
          >
            <AlertCircleIcon
              className="mt-0.5 size-4 shrink-0 text-[var(--status-danger)]"
              aria-hidden="true"
            />
            <span>{loadError}</span>
          </div>
        )}

        {isLoading && contracts.length === 0 ? (
          <section className="mt-8 rounded-lg border border-line bg-surface p-6 shadow-rest">
            <p className="text-sm font-medium text-ink">
              Verträge und Dokumente werden geladen.
            </p>
          </section>
        ) : contracts.length === 0 ? (
          <section className="mt-8 rounded-lg border border-line bg-surface p-6 shadow-rest md:p-8">
            <div className="flex items-start gap-3">
              <MailIcon
                className="mt-0.5 size-5 shrink-0 text-slate"
                aria-hidden="true"
              />
              <div>
                <h2 className="text-base font-semibold text-ink">
                  Noch keine Verträge oder Dokumente vorhanden
                </h2>
                <p className="mt-1 text-sm text-slate">
                  Sobald Sie Ihren ersten Gesundheitstarif beantragen,
                  erscheinen hier Ihr Vertrag sowie die zugehörigen Dokumente
                  und Bescheide.
                </p>
                <div className="mt-5">
                  <Button
                    variant="spot"
                    size="sm"
                    nativeButton={false}
                    render={<Link href="/antrag" />}
                  >
                    Ersten Antrag starten
                    <ArrowRightIcon
                      data-icon="inline-end"
                      aria-hidden="true"
                    />
                  </Button>
                </div>
              </div>
            </div>
          </section>
        ) : (
          <Tabs
            value={activeTab}
            onValueChange={(value) => setActiveTab(value as PostfachTab)}
            className="mt-8 gap-6"
          >
            <TabsList className="h-auto w-full flex-wrap justify-start gap-1 rounded-lg border border-line bg-surface p-1 sm:w-fit">
              <TabsTrigger
                value="vertraege"
                className="min-h-10 rounded-md px-4 text-sm"
              >
                Meine Verträge ({contracts.length})
              </TabsTrigger>
              <TabsTrigger
                value="dokumente"
                className="min-h-10 rounded-md px-4 text-sm"
              >
                Dokumente und Nachrichten ({documents.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="vertraege">
              <section
                aria-label="Meine Verträge"
                className="overflow-hidden rounded-lg border border-line bg-surface shadow-rest"
              >
                <div className="brand-bar h-[3px] w-full" aria-hidden="true" />
                <ul className="divide-y divide-line">
                  {contracts.map((item) => {
                    const status = getStatusPresentation(item.vertragsstatus)
                    const StatusIcon = status.icon
                    const isUnread = !readIdSet.has(item.vertragsId)
                    const isActiveContract = item.vertragsstatus === "AKTIVIERT"
                    const personName = [item.vorname, item.nachname]
                      .filter(Boolean)
                      .join(" ")
                    const statusHref = item.processInstanceKey
                      ? `/status?instanceKey=${item.processInstanceKey}`
                      : "/status"

                    return (
                      <li key={item.vertragsId} className="p-6">
                        <div className="flex flex-wrap items-start justify-between gap-4">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2.5">
                              {isUnread && (
                                <>
                                  <span
                                    className="size-2 shrink-0 rounded-full bg-emerald"
                                    title="Ungelesen"
                                    aria-hidden="true"
                                  />
                                  <span className="sr-only">Ungelesen: </span>
                                </>
                              )}
                              <span className="font-mono text-xs font-semibold tabular text-slate">
                                #{item.vertragsId}
                              </span>
                              <h2 className="text-base font-semibold text-ink">
                                {formatTarifTitle(
                                  item.tarifName,
                                  item.tarifvariante
                                )}
                              </h2>
                            </div>
                            <p className="mt-1 text-xs text-slate">
                              {personName || "Kundenkonto"}
                              {item.kundennummer && (
                                <span className="ml-2 font-mono tabular">
                                  ({item.kundennummer})
                                </span>
                              )}
                            </p>
                          </div>

                          <span
                            className={cn(
                              "inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold",
                              status.badgeClass
                            )}
                          >
                            <StatusIcon
                              className="size-3.5"
                              aria-hidden="true"
                            />
                            <span>{status.readable}</span>
                            <span className="font-mono text-[0.6875rem] opacity-80">
                              ({status.label})
                            </span>
                          </span>
                        </div>

                        <dl
                          className={cn(
                            "mt-4 grid gap-4 border-t border-line pt-4",
                            isActiveContract
                              ? "sm:grid-cols-2 lg:grid-cols-4"
                              : "sm:grid-cols-3"
                          )}
                        >
                          <div>
                            <dt className="text-xs text-slate">
                              Monatsbeitrag
                            </dt>
                            <dd className="mt-1 font-mono text-xs font-semibold tabular text-ink">
                              {item.grundpraemieMonatlich != null
                                ? `${EUR_FORMATTER.format(item.grundpraemieMonatlich)} / Monat`
                                : "Gemäß Tarif"}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-xs text-slate">
                              Deckungssumme
                            </dt>
                            <dd className="mt-1 font-mono text-xs font-semibold tabular text-ink">
                              {item.deckungssumme != null
                                ? EUR_INTEGER_FORMATTER.format(
                                    item.deckungssumme
                                  )
                                : "Tarifgemäß"}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-xs text-slate">Zahlungsweise</dt>
                            <dd className="mt-1 text-xs font-medium text-ink">
                              {item.zahlungsweise
                                ? (ZAHLUNGSWEISE_LABELS[item.zahlungsweise] ??
                                  item.zahlungsweise)
                                : "Monatlich"}
                            </dd>
                          </div>
                          {isActiveContract && (
                            <div>
                              <dt className="text-xs text-slate">Laufzeit</dt>
                              <dd className="mt-1 text-xs font-medium text-ink">
                                Unbefristet (12 Mon. Mindestlaufzeit)
                              </dd>
                            </div>
                          )}
                        </dl>

                        <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-line pt-3.5">
                          {isActiveContract && (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              data-slot="camunda-cancel-retention"
                              className="text-slate hover:border-[var(--status-danger)]/50 hover:text-[var(--risk-red)]"
                              onClick={() =>
                                toast.info("Kündigung / Widerruf vorbereitet", {
                                  description: `Der Kündigungs- und Rückgewinnungsprozess für Vertrag #${item.vertragsId} (Camunda-Message ${CAMUNDA_SLOTS.revocationMessageName}, Slot ${BACKEND_SLOTS.endpoints.revokeProcess}) wird im nächsten Schritt direkt angebunden.`,
                                })
                              }
                            >
                              <FileX2Icon
                                className="size-3.5"
                                aria-hidden="true"
                              />
                              Kündigen / Widerrufen
                            </Button>
                          )}
                          <Button
                            variant="outline"
                            size="sm"
                            nativeButton={false}
                            render={
                              <Link
                                href={statusHref}
                                onClick={() =>
                                  markPostfachIdRead(item.vertragsId)
                                }
                              />
                            }
                          >
                            Live-Status öffnen
                            <ArrowRightIcon
                              data-icon="inline-end"
                              aria-hidden="true"
                            />
                          </Button>
                        </div>
                      </li>
                    )
                  })}
                </ul>
              </section>
            </TabsContent>

            <TabsContent value="dokumente">
              <section
                aria-label="Dokumente und Nachrichten"
                className="overflow-hidden rounded-lg border border-line bg-surface shadow-rest"
              >
                <div className="brand-bar h-[3px] w-full" aria-hidden="true" />
                <ul className="divide-y divide-line">
                  {documents.map((doc) => {
                    const status = getStatusPresentation(
                      doc.contract.vertragsstatus
                    )
                    const StatusIcon = status.icon
                    const isUnread = !readIdSet.has(doc.contract.vertragsId)
                    const tarifTitle = formatTarifTitle(
                      doc.contract.tarifName,
                      doc.contract.tarifvariante
                    )

                    return (
                      <li
                        key={doc.id}
                        className="flex flex-col justify-between gap-4 p-6 sm:flex-row sm:items-center"
                      >
                        <div className="flex min-w-0 items-start gap-3.5">
                          <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-md border border-line bg-paper text-ink">
                            <FileTextIcon
                              className="size-4"
                              aria-hidden="true"
                            />
                          </span>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              {isUnread && (
                                <>
                                  <span
                                    className="size-2 shrink-0 rounded-full bg-emerald"
                                    title="Ungelesen"
                                    aria-hidden="true"
                                  />
                                  <span className="sr-only">Ungelesen: </span>
                                </>
                              )}
                              <h2 className="text-sm font-semibold text-ink">
                                {doc.title}
                              </h2>
                              <span className="rounded-full border border-line bg-paper px-2 py-0.5 text-[0.6875rem] font-medium text-slate">
                                {doc.category}
                              </span>
                              <span
                                className={cn(
                                  "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[0.6875rem] font-semibold",
                                  status.badgeClass
                                )}
                              >
                                <StatusIcon
                                  className="size-3"
                                  aria-hidden="true"
                                />
                                {status.readable}
                              </span>
                            </div>
                            <p className="mt-1 text-xs text-slate">
                              Vertrag #{doc.contract.vertragsId}, {tarifTitle}
                            </p>
                            <p className="mt-1.5 text-xs leading-relaxed text-slate">
                              {doc.summary}
                            </p>
                          </div>
                        </div>

                        <div className="shrink-0">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              markPostfachIdRead(doc.contract.vertragsId)
                              setSelectedDoc(doc)
                            }}
                          >
                            {doc.actionLabel}
                          </Button>
                        </div>
                      </li>
                    )
                  })}
                </ul>
              </section>
            </TabsContent>
          </Tabs>
        )}
      </div>

      {/* Dokumenten- und Policen-Vorschau inkl. Druckansicht */}
      {selectedDoc && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="doc-preview-title"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedDoc(null)
            }
          }}
          className="s4y-print-backdrop fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/70 p-4 sm:p-6 md:p-10"
        >
          <div className="s4y-print-dialog w-full max-w-3xl overflow-hidden rounded-lg border border-line-strong bg-surface shadow-raised">
            <div className="s4y-no-print flex flex-wrap items-center justify-between gap-3 border-b border-line bg-paper px-5 py-3.5">
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="spot"
                  size="sm"
                  onClick={() => window.print()}
                >
                  <PrinterIcon className="size-3.5" aria-hidden="true" />
                  Als PDF drucken / speichern
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    toast.info("Server-PDF-Download vorbereitet", {
                      description: `Der direkte PDF-Endpunkt ${BACKEND_SLOTS.policyPdfPath(selectedDoc.contract.vertragsId)} wird mit der Backend-Generierung freigeschaltet.`,
                    })
                  }
                >
                  <DownloadIcon className="size-3.5" aria-hidden="true" />
                  Server-PDF (vorbereitet)
                </Button>
              </div>

              <button
                type="button"
                onClick={() => setSelectedDoc(null)}
                aria-label="Vorschau schließen"
                className="inline-grid size-10 cursor-pointer place-items-center rounded-full border border-line-strong bg-surface text-ink transition-colors hover:bg-tint focus-visible:ring-2 focus-visible:ring-ring"
              >
                <XIcon className="size-4" aria-hidden="true" />
              </button>
            </div>

            <article className="s4y-print-sheet bg-surface p-6 text-ink md:p-10">
              <div className="s4y-print-header flex flex-wrap items-start justify-between gap-4 border-b border-line pb-6">
                <div>
                  <Logo tone="dark" />
                  <p className="mt-2 text-xs text-slate">
                    Secure4You AG, Rheinauhafen 1, 50678 Köln
                  </p>
                </div>
                <div className="text-left sm:text-right">
                  <p className="text-xs font-medium text-slate">
                    Ausstellungsdatum
                  </p>
                  <p className="mt-0.5 font-mono text-xs font-semibold tabular text-ink">
                    {todayFormatted}
                  </p>
                </div>
              </div>

              <div className="s4y-print-intro mt-6">
                <span className="eyebrow">{selectedDoc.category}</span>
                <h2
                  id="doc-preview-title"
                  className="mt-1.5 font-display text-2xl text-ink"
                >
                  {selectedDoc.letterHeading}
                </h2>
                <p className="mt-4 text-sm leading-relaxed text-ink">
                  Sehr geehrte(r){" "}
                  {[selectedDoc.contract.vorname, selectedDoc.contract.nachname]
                    .filter(Boolean)
                    .join(" ") || "Versicherungsnehmer"}
                  ,
                </p>
                <p className="mt-2 text-sm leading-relaxed text-slate">
                  {selectedDoc.letterBody}
                </p>
              </div>

              <dl className="s4y-print-dl mt-6 divide-y divide-line border-y border-line text-sm">
                <div className="s4y-print-row flex flex-wrap items-baseline justify-between gap-2 py-3">
                  <dt className="text-xs text-slate">Vertragsnummer</dt>
                  <dd className="font-mono text-xs font-semibold tabular text-ink">
                    #{selectedDoc.contract.vertragsId}
                  </dd>
                </div>
                {selectedDoc.contract.processInstanceKey != null &&
                  selectedDoc.contract.processInstanceKey > 0 && (
                    <div className="s4y-print-row flex flex-wrap items-baseline justify-between gap-2 py-3">
                      <dt className="text-xs text-slate">Vorgangsnummer</dt>
                      <dd className="font-mono text-xs tabular text-ink">
                        #{selectedDoc.contract.processInstanceKey}
                      </dd>
                    </div>
                  )}
                <div className="s4y-print-row flex flex-wrap items-baseline justify-between gap-2 py-3">
                  <dt className="text-xs text-slate">Kundennummer</dt>
                  <dd className="font-mono text-xs tabular text-ink">
                    {selectedDoc.contract.kundennummer || "Wird geführt"}
                  </dd>
                </div>
                <div className="s4y-print-row flex flex-wrap items-baseline justify-between gap-2 py-3">
                  <dt className="text-xs text-slate">Versicherte Person</dt>
                  <dd className="font-medium text-ink">
                    {[
                      selectedDoc.contract.vorname,
                      selectedDoc.contract.nachname,
                    ]
                      .filter(Boolean)
                      .join(" ") || "Kundenkonto"}
                  </dd>
                </div>
                {selectedDoc.contract.email && (
                  <div className="s4y-print-row flex flex-wrap items-baseline justify-between gap-2 py-3">
                    <dt className="text-xs text-slate">E-Mail-Adresse</dt>
                    <dd className="text-ink">{selectedDoc.contract.email}</dd>
                  </div>
                )}
                <div className="s4y-print-row flex flex-wrap items-baseline justify-between gap-2 py-3">
                  <dt className="text-xs text-slate">
                    Tarif und Leistungsstufe
                  </dt>
                  <dd className="font-semibold text-ink">
                    {formatTarifTitle(
                      selectedDoc.contract.tarifName,
                      selectedDoc.contract.tarifvariante
                    )}
                  </dd>
                </div>
                <div className="s4y-print-row flex flex-wrap items-baseline justify-between gap-2 py-3">
                  <dt className="text-xs text-slate">Deckungssumme</dt>
                  <dd className="font-mono text-xs font-semibold tabular text-ink">
                    {selectedDoc.contract.deckungssumme != null
                      ? EUR_INTEGER_FORMATTER.format(
                          selectedDoc.contract.deckungssumme
                        )
                      : "Tarifgemäß"}
                  </dd>
                </div>
                <div className="s4y-print-row flex flex-wrap items-baseline justify-between gap-2 py-3">
                  <dt className="text-xs text-slate">
                    Monatsbeitrag und Zahlungsweise
                  </dt>
                  <dd className="font-mono text-xs font-semibold tabular text-ink">
                    {selectedDoc.contract.grundpraemieMonatlich != null
                      ? `${EUR_FORMATTER.format(selectedDoc.contract.grundpraemieMonatlich)} / Monat`
                      : "Gemäß Tarif"}
                    {selectedDoc.contract.zahlungsweise && (
                      <span className="ml-1.5 font-sans font-normal text-slate">
                        (
                        {ZAHLUNGSWEISE_LABELS[
                          selectedDoc.contract.zahlungsweise
                        ] ?? selectedDoc.contract.zahlungsweise}
                        )
                      </span>
                    )}
                  </dd>
                </div>
                <div className="s4y-print-row flex flex-wrap items-baseline justify-between gap-2 py-3">
                  <dt className="text-xs text-slate">Vertragsstatus</dt>
                  <dd className="font-medium text-ink">
                    {
                      getStatusPresentation(selectedDoc.contract.vertragsstatus)
                        .readable
                    }{" "}
                    <span className="font-mono text-xs text-slate">
                      ({selectedDoc.contract.vertragsstatus})
                    </span>
                  </dd>
                </div>
              </dl>

              {selectedDoc.extraHint && (
                <p className="s4y-print-hint mt-5 rounded-md border border-line bg-paper p-4 text-xs leading-relaxed text-slate">
                  {selectedDoc.extraHint}
                </p>
              )}

              <div className="s4y-print-footer mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4 text-xs text-slate">
                <span>Secure4You AG, Kundenservice Gesundheitstarife</span>
                <span className="s4y-no-print font-mono text-[0.6875rem]">
                  PDF-Slot:{" "}
                  {BACKEND_SLOTS.policyPdfPath(
                    selectedDoc.contract.vertragsId
                  )}
                </span>
              </div>
            </article>
          </div>
        </div>
      )}
    </div>
  )
}

export default function PostfachPage() {
  return (
    <Suspense
      fallback={
        <div className="wrap py-10 md:py-14">
          <div className="mx-auto h-10 max-w-4xl rounded-md bg-tint" />
        </div>
      }
    >
      <PostfachPageInner />
    </Suspense>
  )
}
