import Link from "next/link"
import {
  ArrowRightIcon,
  CarFrontIcon,
  CheckIcon,
  HeartPulseIcon,
  HomeIcon,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"

const SPARTEN = [
  {
    id: "sach",
    title: "Sach & Hausrat",
    summary:
      "Schutz für Hausrat, Wohngebäude und private Haftpflicht – mit klar benannten Deckungssummen und sofortiger Policenvorschau.",
    coverage: [
      "Hausrat & Glasbruch nach Wohnfläche",
      "Privathaftpflicht bis 50 Mio. € Pauschaldeckung",
      "Elementar- und Fahrraddiebstahl-Baustein wählbar",
    ],
    formKey: "camunda-form:sach-antrag-v1",
    tariffHint: "Basis · Komfort · Premium",
    icon: HomeIcon,
  },
  {
    id: "kfz",
    title: "KFZ-Versicherung",
    summary:
      "Haftpflicht, Teil- oder Vollkasko für PKW und E-Fahrzeuge – inklusive SF-Klassen-Übernahme und digitaler eVB-Nummer.",
    coverage: [
      "Kfz-Haftpflicht mit 100 Mio. € Deckungssumme",
      "Vollkasko inkl. Akku- & Ladekabelschutz bei E-Autos",
      "Freie Werkstattwahl und Schutzbrief kombinierbar",
    ],
    formKey: "camunda-form:kfz-antrag-v1",
    tariffHint: "Haftpflicht · Teilkasko · Vollkasko",
    icon: CarFrontIcon,
  },
  {
    id: "gesundheit",
    title: "Gesundheit & Zusatz",
    summary:
      "Ambulante, stationäre und Zahn-Zusatzbausteine mit transparenter Gesundheitsprüfung im geführten Prozess.",
    coverage: [
      "Zahnzusatz bis 90 % für Zahnersatz & Prophylaxe",
      "Stationär mit Ein-/Zweibettzimmer & Wahlarzt",
      "Klare Vorprüfung bei Vorerkrankungen durch unser Underwriting",
    ],
    formKey: "camunda-form:gesundheit-antrag-v1",
    tariffHint: "Ambulant · Zahn · Stationär",
    icon: HeartPulseIcon,
  },
] as const

const ABLAUF = [
  {
    step: "1",
    title: "Sparte & Tarif zusammenstellen",
    text: "Sie wählen Sach, KFZ oder Gesundheit und sehen sofort, welche Angaben im jeweiligen Antragsformular benötigt werden.",
    meta: "Schritt 1 im Self-Service-Wizard",
  },
  {
    step: "2",
    title: "Automatisierte Risiko-Einordnung",
    text: "Standardfälle (Grün) werden direkt policiert. Bei Rückfragen oder erhöhtem Risiko (Gelb/Rot) übernimmt unser Innendienst bzw. die Spartenleitung.",
    meta: "DMN-Regelwerk & Underwriting",
  },
  {
    step: "3",
    title: "Live-Status & 14-Tage-Widerrufsfrist",
    text: "Jeder Schritt von Eingang bis Aktivierung lässt sich wie eine Sendung verfolgen – inklusive digitaler Widerrufs- und Änderungsoption.",
    meta: "Transparenter Prozess-Tracker",
  },
] as const

export default function HomePage() {
  return (
    <div>
      {/* Hero */}
      <section className="border-b border-line bg-paper py-16 md:py-24">
        <div className="wrap grid items-start gap-12 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-7">
            <h1
              style={{ "--i": 0 } as React.CSSProperties}
              className="enter font-display text-[clamp(2.35rem,4.8vw,4.1rem)] leading-[1.05] text-ink"
            >
              Versicherungsschutz beantragen, ohne dass Ihr Antrag im Dunkeln
              verschwindet.
            </h1>
            <p
              style={{ "--i": 1 } as React.CSSProperties}
              className="enter mt-6 max-w-[60ch] text-lg leading-relaxed text-slate"
            >
              Im Self-Service-Portal der Secure4You AG stellen Sie Ihren Antrag
              für Sach-, KFZ- oder Gesundheitsversicherung in drei klaren
              Schritten – und verfolgen anschließend jede Phase der Prüfung live
              bis zur aktiven Police.
            </p>

            <div
              style={{ "--i": 2 } as React.CSSProperties}
              className="enter mt-8 flex flex-wrap items-center gap-3"
            >
              <Button
                size="lg"
                nativeButton={false}
                render={<Link href="/antrag" />}
              >
                Antrag starten
                <ArrowRightIcon data-icon="inline-end" />
              </Button>
              <Button
                variant="outline"
                size="lg"
                nativeButton={false}
                render={<Link href="/status" />}
              >
                Vorgang verfolgen
              </Button>
            </div>

            <dl
              style={{ "--i": 3 } as React.CSSProperties}
              className="enter mt-12 grid grid-cols-3 gap-6 border-t border-line pt-6"
            >
              <div>
                <dt className="text-xs text-slate">Sparten im Portal</dt>
                <dd className="mt-1 font-display text-2xl tabular text-ink">
                  3 Sparten
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate">Prüfphasen im Tracker</dt>
                <dd className="mt-1 font-display text-2xl tabular text-ink">
                  4 Stationen
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate">Gesetzlicher Widerruf</dt>
                <dd className="mt-1 font-display text-2xl tabular text-ink">
                  14 Tage
                </dd>
              </div>
            </dl>
          </div>

          {/* Live-Vorschau eines echten Versicherungsscheins / Prozessstatus */}
          <div
            style={{ "--i": 2 } as React.CSSProperties}
            className="enter lg:col-span-5"
          >
            <div className="rounded-xl border border-line bg-surface p-6 shadow-raised">
              <div className="flex items-start justify-between gap-4 border-b border-line pb-4">
                <div>
                  <p className="text-xs text-slate">
                    Beispiel-Vorgang · Versicherungsschein-Vorschau
                  </p>
                  <p className="mt-1 font-mono text-sm font-medium text-ink">
                    S4Y-2026-04821
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-risk-green-tint px-2.5 py-1 text-xs font-medium text-risk-green">
                  <span className="size-1.5 rounded-full bg-risk-green" />
                  Risiko Grün
                </span>
              </div>

              <dl className="mt-4 grid grid-cols-2 gap-y-3 border-b border-line pb-4 text-sm">
                <div>
                  <dt className="text-xs text-slate">Sparte & Tarif</dt>
                  <dd className="mt-0.5 font-medium text-ink">
                    Sach & Hausrat · Komfort
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate">Antragstellerin</dt>
                  <dd className="mt-0.5 font-medium text-ink">
                    Mara Lindqvist
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate">Versicherungsbeginn</dt>
                  <dd className="mt-0.5 font-mono text-xs tabular text-ink">
                    01.12.2026
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate">Bearbeitungsweg</dt>
                  <dd className="mt-0.5 text-ink">Dunkelverarbeitung</dd>
                </div>
              </dl>

              <div className="mt-4 space-y-2.5">
                <p className="text-xs font-medium text-slate">
                  Prozessstationen (Camunda 8)
                </p>
                {[
                  {
                    label: "Antrag eingegangen",
                    time: "09:14 Uhr",
                    state: "done",
                  },
                  {
                    label: "Risiko-Prüfung (DMN)",
                    time: "09:14 Uhr · Grün",
                    state: "done",
                  },
                  {
                    label: "Genehmigung & Policierung",
                    time: "In Bearbeitung",
                    state: "active",
                  },
                  {
                    label: "Aktiviert · 14 Tage Widerrufsfrist",
                    time: "Ausstehend",
                    state: "open",
                  },
                ].map((row) => (
                  <div
                    key={row.label}
                    className="flex items-center justify-between rounded-lg bg-tint/70 px-3 py-2 text-xs"
                  >
                    <span className="flex items-center gap-2 font-medium text-ink">
                      {row.state === "done" ? (
                        <span className="grid size-4 place-items-center rounded-full bg-emerald text-white">
                          <CheckIcon className="size-2.5" />
                        </span>
                      ) : row.state === "active" ? (
                        <span className="grid size-4 place-items-center rounded-full border-2 border-emerald bg-emerald-tint">
                          <span className="size-1.5 rounded-full bg-emerald" />
                        </span>
                      ) : (
                        <span className="size-4 rounded-full border border-line-strong bg-surface" />
                      )}
                      {row.label}
                    </span>
                    <span className="font-mono text-[0.75rem] tabular text-slate">
                      {row.time}
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-line pt-4 text-xs text-slate">
                <span>Persönlicher Status jederzeit live einsehbar</span>
                <Link
                  href="/status"
                  className="link-draw font-medium text-emerald"
                >
                  Im Live-Tracker öffnen →
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Die 3 Sparten – strukturierte Dossier-Zeilen statt 3 identischer Mini-Karten */}
      <section className="border-b border-line bg-surface py-16 md:py-24">
        <div className="wrap">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <h2 className="font-display text-[clamp(1.875rem,3vw,2.625rem)] leading-[1.12] text-ink">
              Drei Sparten, ein durchgängiger Antragsweg.
            </h2>
            <p className="max-w-md text-sm leading-relaxed text-slate">
              Jede Sparte nutzt denselben dreistufigen Antragsrahmen. Die
              fachlichen Eingabefelder werden pro Sparte als Camunda-Formular
              eingebunden.
            </p>
          </div>

          <div className="mt-10 divide-y divide-line rounded-xl border border-line bg-paper">
            {SPARTEN.map((sparte) => {
              const Icon = sparte.icon
              return (
                <div
                  key={sparte.id}
                  className="grid gap-6 p-6 md:grid-cols-12 md:items-center md:p-8"
                >
                  <div className="md:col-span-4">
                    <div className="flex items-center gap-3">
                      <span className="grid size-10 shrink-0 place-items-center rounded-lg border border-line bg-surface text-emerald">
                        <Icon className="size-5" />
                      </span>
                      <div>
                        <h3 className="text-lg font-semibold text-ink">
                          {sparte.title}
                        </h3>
                        <p className="text-xs text-slate">{sparte.tariffHint}</p>
                      </div>
                    </div>
                    <p className="mt-3 text-sm leading-relaxed text-slate">
                      {sparte.summary}
                    </p>
                  </div>

                  <ul className="space-y-2 text-sm text-ink md:col-span-5">
                    {sparte.coverage.map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <CheckIcon className="mt-0.5 size-4 shrink-0 text-emerald" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="flex flex-col items-start justify-between gap-3 md:col-span-3 md:items-end">
                    <Badge variant="outline" className="font-mono text-[0.7rem]">
                      {sparte.formKey}
                    </Badge>
                    <Button
                      variant="outline"
                      nativeButton={false}
                      render={<Link href={`/antrag?sparte=${sparte.id}`} />}
                    >
                      {sparte.title} wählen
                      <ArrowRightIcon data-icon="inline-end" />
                    </Button>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Vorteile des Self-Service-Onboardings */}
      <section className="border-b border-line bg-paper py-16 md:py-24">
        <div className="wrap grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h2 className="font-display text-[clamp(1.875rem,3vw,2.5rem)] leading-[1.12] text-ink">
              Vom Online-Antrag bis zur Police in einem System.
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-slate">
              Ihr Online-Antrag durchläuft alle Prüfschritte ohne Medienbruch –
              Sie sehen jeden Fortschritt direkt in Ihrem persönlichen
              Status-Tracker.
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-3 lg:col-span-8">
            {ABLAUF.map((item) => (
              <div
                key={item.step}
                className="flex flex-col justify-between rounded-xl border border-line bg-surface p-6 shadow-rest"
              >
                <div>
                  <span className="inline-flex size-7 items-center justify-center rounded-md bg-emerald-tint font-mono text-xs font-semibold text-emerald-deep">
                    {item.step}
                  </span>
                  <h3 className="mt-4 text-base font-semibold text-ink">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate">
                    {item.text}
                  </p>
                </div>
                <p className="mt-6 border-t border-line pt-3 font-mono text-xs text-slate">
                  {item.meta}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Abschluss-CTA in Policen-Navy */}
      <section className="bg-navy py-14 text-white">
        <div className="wrap flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
          <div>
            <h2 className="font-display text-2xl text-white md:text-3xl">
              Bereit für Ihren Antrag – oder möchten Sie einen laufenden Vorgang
              prüfen?
            </h2>
            <p className="mt-2 text-sm text-slate-on-navy">
              Starten Sie Ihren Versicherungsantrag im dreistufigen
              Self-Service-Wizard oder verfolgen Sie Ihre eigenen Anträge live
              bis zur aktiven Police.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Button
              size="lg"
              nativeButton={false}
              render={<Link href="/antrag" />}
            >
              Antrag starten
              <ArrowRightIcon data-icon="inline-end" />
            </Button>
            <Button
              variant="inverse"
              size="lg"
              nativeButton={false}
              render={<Link href="/status" />}
            >
              Live-Status öffnen
            </Button>
          </div>
        </div>
      </section>
    </div>
  )
}
