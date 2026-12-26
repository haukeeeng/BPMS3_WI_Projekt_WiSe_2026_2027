import Link from "next/link"
import { ArrowRightIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { SPARTEN_META } from "@/lib/sparten-catalog"

const FACTS = [
  "5 Versicherungssparten",
  "Automatische Tarif- & Risikoprüfung",
  "Digitales Postfach & PDF-Police",
  "Sofort-Widerruf & Kündigungsschutz",
] as const

const ABLAUF_SCHRITTE = [
  {
    step: "01",
    title: "Sparte und Angaben erfassen",
    text: "Wählen Sie aus fünf Versicherungssparten, übernehmen Sie Daten optional per Bonitätsnachweis und ergänzen Sie Ihre Risikoangaben.",
  },
  {
    step: "02",
    title: "Angaben prüfen und absenden",
    text: "Kontrollieren Sie alle Eingaben inklusive transparenter Beitragsvorschau in der Übersicht und übermitteln Sie Ihren Antrag verbindlich.",
  },
  {
    step: "03",
    title: "Live-Status, Widerruf und Police",
    text: "Verfolgen Sie die Entscheidung in Echtzeit, nutzen Sie bei Bedarf das Sofort-Widerrufsfenster und rufen Sie Ihre PDF-Police im Postfach ab.",
  },
] as const

export default function HomePage() {
  return (
    <div className="bg-paper">
      <section aria-labelledby="hero-heading" className="py-10 md:py-14">
        <div className="wrap grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p
              style={{ "--i": 0 } as React.CSSProperties}
              className="enter eyebrow"
            >
              Secure4You AG · Digitaler Versicherungsschutz
            </p>
            <h1
              id="hero-heading"
              style={{ "--i": 1 } as React.CSSProperties}
              className="enter mt-3 font-display text-[length:var(--fs-fluid-h1)] leading-[var(--lh-tight)] font-extrabold tracking-[var(--ls-display)] text-ink"
            >
              Versicherungsschutz in fünf Sparten,{" "}
              <span className="text-emerald">direkt online beantragt.</span>
            </h1>
            <p
              style={{ "--i": 2 } as React.CSSProperties}
              className="enter mt-4 max-w-[var(--container-prose)] text-[length:var(--fs-fluid-lead)] leading-relaxed text-slate"
            >
              Beantragen Sie Zahnzusatz, Pflegezusatz, KFZ, Hausrat oder
              Privathaftpflicht bei der Secure4You AG – mit nachvollziehbarer
              Beitragsberechnung, sofortiger Prüfung und Digitalem Postfach.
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
              <div className="flex items-center justify-between border-b border-line px-6 py-3 text-xs font-medium text-slate">
                <span>Unsere 5 Tarife</span>
                <span>Orientierungsbeitrag</span>
              </div>
              <div className="divide-y divide-line">
                {SPARTEN_META.map((sparte) => (
                  <Link
                    key={sparte.key}
                    href={`/antrag?sparte=${encodeURIComponent(sparte.key)}`}
                    className="group block px-6 py-3.5 transition-colors duration-150 hover:bg-tint/55"
                  >
                    <div className="flex items-baseline justify-between gap-4">
                      <h2 className="text-sm font-semibold text-ink group-hover:text-emerald">
                        {sparte.tarifName}
                      </h2>
                      <span className="shrink-0 font-mono text-xs font-semibold tabular text-emerald">
                        {sparte.priceHint}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center justify-between gap-3">
                      <p className="text-xs text-slate">{sparte.scopeHint}</p>
                      <ArrowRightIcon
                        className="size-3.5 shrink-0 text-slate transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-emerald"
                        aria-hidden="true"
                      />
                    </div>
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
