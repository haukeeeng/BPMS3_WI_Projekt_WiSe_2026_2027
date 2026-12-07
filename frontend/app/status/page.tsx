"use client"

import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { Suspense } from "react"
import { ArrowRightIcon, CheckIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { CAMUNDA_SLOTS } from "@/lib/backend-slots"
import { cn } from "@/lib/utils"

const STATIONEN = [
  { nr: 1, title: "Eingegangen", state: "done" },
  { nr: 2, title: "DMN-Prüfung", state: "active" },
  { nr: 3, title: "Entscheidung", state: "open" },
] as const

function StatusPageInner() {
  const searchParams = useSearchParams()
  const rawInstanceKey = searchParams.get("instanceKey")?.trim() ?? ""
  const instanceKey = /^\d+$/.test(rawInstanceKey) ? rawInstanceKey : null
  const tarif = searchParams.get("tarif")?.trim() || "Gesundheitstarif"
  const variante = searchParams.get("variante")?.trim() || null

  return (
    <div className="wrap py-10 md:py-14">
      <div className="mx-auto max-w-2xl">
        <h1 className="font-display text-[length:var(--fs-fluid-h1)] leading-[var(--lh-heading)] text-ink">
          Antragsstatus
        </h1>

        {instanceKey ? (
          <section className="mt-6 rounded-lg border border-line bg-surface p-6 shadow-rest">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
              <p className="text-base font-semibold text-ink">
                {variante ? `${tarif} · ${variante}` : tarif}
              </p>
              <span className="inline-flex items-center rounded-full bg-emerald-tint px-2.5 py-1 font-mono text-xs font-semibold text-emerald-tint-fg">
                Eingegangen
              </span>
            </div>

            <dl className="mt-4 grid gap-4 border-b border-line pb-5 sm:grid-cols-3">
              <div>
                <dt className="text-xs text-slate">Vorgangs-ID</dt>
                <dd className="mt-1 font-mono text-xs font-semibold tabular text-ink">
                  {instanceKey}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate">Prozess</dt>
                <dd className="mt-1 font-mono text-xs text-ink">
                  {CAMUNDA_SLOTS.onboardingProcessId}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate">Status</dt>
                <dd className="mt-1 text-xs font-medium text-ink">
                  Wird geprüft
                </dd>
              </div>
            </dl>

            <ol
              aria-label="Prozessstationen"
              className="mt-6 grid gap-4 sm:grid-cols-3"
            >
              {STATIONEN.map((step) => (
                <li key={step.nr} className="flex items-center gap-3">
                  <span
                    className={cn(
                      "grid size-7 shrink-0 place-items-center rounded-full font-mono text-xs font-semibold",
                      step.state === "done"
                        ? "bg-primary text-primary-foreground"
                        : step.state === "active"
                          ? "border-2 border-emerald bg-emerald-tint text-emerald-tint-fg"
                          : "border border-line-strong bg-surface text-slate"
                    )}
                  >
                    {step.state === "done" ? (
                      <CheckIcon className="size-3.5" aria-hidden="true" />
                    ) : (
                      step.nr
                    )}
                  </span>
                  <span
                    className={cn(
                      "text-sm font-medium",
                      step.state === "open" ? "text-slate" : "text-ink"
                    )}
                  >
                    {step.title}
                  </span>
                </li>
              ))}
            </ol>

            <div className="mt-6 border-t border-line pt-5">
              <Button
                variant="outline"
                size="sm"
                nativeButton={false}
                render={<Link href="/antrag" />}
              >
                Neuen Antrag starten
                <ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
              </Button>
            </div>
          </section>
        ) : (
          <section className="mt-6 rounded-lg border border-line bg-surface p-6 shadow-rest">
            <p className="text-sm font-semibold text-ink">
              Kein Vorgang ausgewählt.
            </p>
            <p className="mt-1 text-sm text-slate">
              Nach dem Absenden eines Antrags erscheint hier Ihre Vorgangs-ID.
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
          <div className="mx-auto h-10 max-w-2xl rounded-md bg-tint" />
        </div>
      }
    >
      <StatusPageInner />
    </Suspense>
  )
}
