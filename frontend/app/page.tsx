import Link from "next/link"
import { ArrowRightIcon } from "lucide-react"

import { Button } from "@/components/ui/button"

const TARIFE = [
  {
    name: "Zahnzusatz",
    title: "Zahnzusatzversicherung",
    price: "ab 14,90 € / Monat",
    scope:
      "Zahnbehandlung, Prophylaxe und Zahnersatz mit bis zu 10.000 € Deckungssumme.",
  },
  {
    name: "Pflegezusatz",
    title: "Pflegezusatzversicherung",
    price: "ab 29,90 € / Monat",
    scope:
      "Pflegetagegeld für ambulante und stationäre Pflege mit bis zu 4.000 € Deckungssumme.",
  },
] as const

export default function HomePage() {
  return (
    <section className="bg-paper py-12 md:py-20">
      <div className="wrap grid items-start gap-10 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <h1
            style={{ "--i": 0 } as React.CSSProperties}
            className="enter font-display text-[length:var(--fs-fluid-h1)] leading-[var(--lh-tight)] font-extrabold tracking-[var(--ls-display)] text-ink"
          >
            Gesundheitszusatzschutz,{" "}
            <span className="font-accent-serif font-normal text-emerald">
              direkt online abgeschlossen.
            </span>
          </h1>
          <p
            style={{ "--i": 1 } as React.CSSProperties}
            className="enter mt-4 max-w-[var(--container-prose)] text-[length:var(--fs-fluid-lead)] leading-relaxed text-slate"
          >
            Beantragen Sie Ihre Zahnzusatz- oder Pflegezusatzversicherung bei
            der Secure4You AG mit direkter Tarif- und Risikoprüfung.
          </p>

          <div
            style={{ "--i": 2 } as React.CSSProperties}
            className="enter mt-7 flex flex-wrap items-center gap-3"
          >
            <Button
              variant="spot"
              size="lg"
              nativeButton={false}
              render={<Link href="/antrag" />}
            >
              Antrag stellen
              <ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
            </Button>
            <Button
              variant="outline"
              size="lg"
              nativeButton={false}
              render={<Link href="/status" />}
            >
              Antragsstatus einsehen
            </Button>
          </div>

          <dl
            style={{ "--i": 3 } as React.CSSProperties}
            className="enter mt-10 grid divide-y divide-line border-y border-line sm:grid-cols-3 sm:divide-x sm:divide-y-0"
          >
            <div className="py-4 sm:pr-5">
              <dt className="text-xs text-slate">Tarife</dt>
              <dd className="mt-1 text-sm font-semibold text-ink">
                Zahn und Pflege
              </dd>
            </div>
            <div className="py-4 sm:px-5">
              <dt className="text-xs text-slate">Leistungsstufen</dt>
              <dd className="mt-1 text-sm font-semibold text-ink">
                Basis, Komfort, Premium
              </dd>
            </div>
            <div className="py-4 sm:pl-5">
              <dt className="text-xs text-slate">Zahlungsweise</dt>
              <dd className="mt-1 text-sm font-semibold text-ink">
                Monatlich bis jährlich
              </dd>
            </div>
          </dl>
        </div>

        <div
          style={{ "--i": 1 } as React.CSSProperties}
          className="enter lg:col-span-5"
        >
          <div className="overflow-hidden rounded-lg border border-line bg-surface shadow-rest">
            <div className="brand-bar h-[3px] w-full" aria-hidden="true" />
            <div className="flex items-center justify-between border-b border-line px-6 py-3.5 text-xs font-medium text-slate">
              <span>Gesundheitstarife</span>
              <span>Grundbeitrag</span>
            </div>
            <div className="divide-y divide-line">
              {TARIFE.map((tarif) => (
                <Link
                  key={tarif.name}
                  href={`/antrag?tarif=${tarif.name}`}
                  className="group block px-6 py-5 transition-colors duration-150 hover:bg-tint/55"
                >
                  <div className="flex items-baseline justify-between gap-4">
                    <h2 className="text-base font-semibold text-ink">
                      {tarif.title}
                    </h2>
                    <span className="shrink-0 font-mono text-sm font-semibold tabular text-emerald">
                      {tarif.price}
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-slate">
                    {tarif.scope}
                  </p>
                  <span className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-ink transition-colors group-hover:text-emerald">
                    Tarif auswählen
                    <ArrowRightIcon
                      className="size-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
