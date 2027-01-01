"use client"

import Link from "next/link"
import { ArrowRightIcon, RefreshCwIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  formatAbJahr,
  getDirectTarif,
  getMinimumFahrzeugBasisJahr,
  getSparteMeta,
  getTarifBasisJahr,
  KFZ_DECKUNGEN,
  SPARTEN_META,
  type PublicTarifItem,
  type SparteKey,
} from "@/lib/sparten-catalog"
import { usePublicStammdaten } from "@/lib/use-public-stammdaten"

interface HomeTarifEntry {
  sparte: SparteKey
  tarif: PublicTarifItem
}

export function HomeTarifCards() {
  const { data, status, retry } = usePublicStammdaten()
  const tarife = data?.tarife ?? []
  const minimumKfzBasisJahr = getMinimumFahrzeugBasisJahr(data?.fahrzeuge ?? [])
  const entries: HomeTarifEntry[] = SPARTEN_META.flatMap((meta) => {
    if (meta.key === "KFZ") {
      return KFZ_DECKUNGEN.flatMap((deckung) => {
        const tarif = getDirectTarif(tarife, "KFZ", deckung.value)
        return tarif ? [{ sparte: meta.key, tarif }] : []
      })
    }

    const tarif = getDirectTarif(tarife, meta.key)
    return tarif ? [{ sparte: meta.key, tarif }] : []
  })

  if (status === "loading") {
    return (
      <p className="px-6 py-5 text-sm text-slate" role="status">
        Tarife werden aus der Datenbank geladen …
      </p>
    )
  }

  if (status === "error") {
    return (
      <div className="flex flex-col items-start gap-3 px-6 py-5" role="alert">
        <p className="text-sm text-slate">
          Die Datenbank-Tarife konnten nicht geladen werden.
        </p>
        <Button type="button" variant="outline" size="sm" onClick={retry}>
          <RefreshCwIcon aria-hidden="true" />
          Erneut laden
        </Button>
      </div>
    )
  }

  if (entries.length === 0) {
    return (
      <p className="px-6 py-5 text-sm text-slate">
        Aktuell sind keine Direkt-/Standard-Tarife in der Datenbank verfügbar.
      </p>
    )
  }

  return (
    <div className="divide-y divide-line">
      {entries.map(({ sparte, tarif }) => {
        const meta = getSparteMeta(sparte)
        const tarifBasis =
          sparte === "KFZ"
            ? minimumKfzBasisJahr
            : getTarifBasisJahr(tarif)
        const title = tarif.tarifName ?? meta.label
        const description =
          tarif.beschreibung?.trim() || "Keine Tarifbeschreibung hinterlegt."
        const href =
          sparte === "KFZ" && tarif.tarifvariante
            ? `/antrag?sparte=${encodeURIComponent(sparte)}&tarif=${encodeURIComponent(tarif.tarifvariante)}`
            : `/antrag?sparte=${encodeURIComponent(sparte)}`

        return (
          <Link
            key={tarif.id ?? `${sparte}-${tarif.tarifvariante}`}
            href={href}
            className="group block px-6 py-3.5 transition-colors duration-150 hover:bg-tint/55"
          >
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="text-sm font-semibold text-ink group-hover:text-emerald">
                {title}
              </h2>
              <span className="shrink-0 font-mono text-xs font-semibold tabular text-emerald">
                {formatAbJahr(tarifBasis)}
              </span>
            </div>
            <div className="mt-1 flex items-center justify-between gap-3">
              <p className="text-xs text-slate">{description}</p>
              <ArrowRightIcon
                className="size-3.5 shrink-0 text-slate transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-emerald"
                aria-hidden="true"
              />
            </div>
          </Link>
        )
      })}
    </div>
  )
}
