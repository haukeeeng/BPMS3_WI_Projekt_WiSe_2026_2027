import Link from "next/link"
import { ArrowRightIcon } from "lucide-react"

import { Button } from "@/components/ui/button"

const FACTS = [
  "Zahnzusatz und Pflegezusatz",
  "Basis, Komfort und Premium",
  "Direkte Risikoprüfung",
  "14 Tage Widerrufsrecht",
] as const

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

const ABLAUF_SCHRITTE = [
  {
    step: "01",
    title: "Tarif und Angaben erfassen",
    text: "Wählen Sie Ihren gewünschten Schutz und ergänzen Sie Ihre persönlichen sowie gesundheitlichen Angaben.",
  },
  {
    step: "02",
    title: "Angaben prüfen und absenden",
    text: "Kontrollieren Sie alle Eingaben in der Übersicht und übermitteln Sie Ihren Antrag verbindlich.",
  },
  {
    step: "03",
    title: "Bearbeitungsstand live verfolgen",
    text: "Sehen Sie nach dem Absenden sofort Ihre Vorgangsnummer und den aktuellen Status in Echtzeit.",
  },
] as const

export default function HomePage() {
  return (
    <div className="bg-paper">
      <section
        aria-labelledby="hero-heading"
        className="py-10 md:py-16"
      >
        <div className="wrap grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p
              style={{ "--i": 0 } as React.CSSProperties}
              className="enter eyebrow"
            >
              Secure4You AG, Online-Gesundheitstarife
            </p>
            <h1
              id="hero-heading"
              style={{ "--i": 1 } as React.CSSProperties}
              className="enter mt-3 font-display text-[length:var(--fs-fluid-h1)] leading-[var(--lh-tight)] font-extrabold tracking-[var(--ls-display)] text-ink"
            >
              Gesundheitszusatzschutz,{" "}
              <span className="text-emerald">direkt online beantragt.</span>
            </h1>
            <p
              style={{ "--i": 2 } as React.CSSProperties}
              className="enter mt-4 max-w-[var(--container-prose)] text-[length:var(--fs-fluid-lead)] leading-relaxed text-slate"
            >
              Beantragen Sie Ihre Zahnzusatz- oder Pflegezusatzversicherung bei
              der Secure4You AG mit transparenter Tarifauswahl, sofortiger
              Prüfung und Live-Status.
            </p>

            <div
              style={{ "--i": 3 } as React.CSSProperties}
              className="enter mt-7 flex flex-wrap items-center gap-3"
            >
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
                Live-Status ansehen
              </Button>
            </div>

            <ul
              aria-label="Auf einen Blick"
              style={{ "--i": 4 } as React.CSSProperties}
              className="enter mt-7 flex flex-wrap gap-2"
            >
              {FACTS.map((fact) => (
                <li
                  key={fact}
                  className="rounded-full border border-line bg-surface px-3 py-1 text-xs font-medium text-ink"
                >
                  {fact}
                </li>
              ))}
            </ul>
          </div>

          <div
            style={{ "--i": 2 } as React.CSSProperties}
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

      <section
        aria-labelledby="ablauf-heading"
        className="border-t border-line py-10 md:py-12"
      >
        <div className="wrap">
          <h2 id="ablauf-heading" className="eyebrow">
            Ablauf des Online-Antrags
          </h2>
          <ol className="mt-5 grid divide-y divide-line border-y border-line md:grid-cols-3 md:divide-x md:divide-y-0">
            {ABLAUF_SCHRITTE.map((item) => (
              <li
                key={item.step}
                className="py-5 md:px-6 md:first:pl-0 md:last:pr-0"
              >
                <span className="font-mono text-xs font-semibold tabular text-emerald">
                  {item.step}
                </span>
                <h3 className="mt-2 text-sm font-semibold text-ink">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate">
                  {item.text}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </div>
  )
}
