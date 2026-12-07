import Link from "next/link"
import { ArrowRightIcon } from "lucide-react"

import { Button } from "@/components/ui/button"

const TARIFE = [
  {
    name: "Zahnzusatz",
    price: "ab 14,90 € / Monat",
    variants: "Basis · Komfort · Premium",
  },
  {
    name: "Pflegezusatz",
    price: "ab 29,90 € / Monat",
    variants: "Basis · Komfort · Premium",
  },
] as const

export default function HomePage() {
  return (
    <section className="bg-paper py-14 md:py-24">
      <div className="wrap">
        <div className="max-w-3xl">
          <h1 className="font-display text-[length:var(--fs-fluid-h1)] leading-[var(--lh-tight)] font-extrabold tracking-[var(--ls-display)] text-ink">
            Gesundheitsschutz{" "}
            <span className="font-accent-serif font-normal text-emerald">
              online beantragen.
            </span>
          </h1>
          <p className="mt-4 text-[length:var(--fs-fluid-lead)] leading-relaxed text-slate">
            Zahnzusatz oder Pflegezusatz direkt abschließen – ohne Papierkram.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Button
              variant="spot"
              size="lg"
              nativeButton={false}
              render={<Link href="/antrag" />}
            >
              Antrag starten
              <ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
            </Button>
            <Button
              variant="outline"
              size="lg"
              nativeButton={false}
              render={<Link href="/status" />}
            >
              Live-Status
            </Button>
          </div>

          <div className="mt-12 grid gap-4 sm:grid-cols-2">
            {TARIFE.map((tarif) => (
              <Link
                key={tarif.name}
                href={`/antrag?tarif=${tarif.name}`}
                className="group rounded-lg border border-line bg-surface p-6 shadow-rest transition-colors duration-150 hover:border-emerald"
              >
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-lg font-semibold text-ink">
                    {tarif.name}
                  </h2>
                  <ArrowRightIcon
                    className="size-4 text-slate transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-emerald"
                    aria-hidden="true"
                  />
                </div>
                <p className="mt-2 font-mono text-sm font-medium tabular text-emerald">
                  {tarif.price}
                </p>
                <p className="mt-1 text-xs text-slate">{tarif.variants}</p>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
