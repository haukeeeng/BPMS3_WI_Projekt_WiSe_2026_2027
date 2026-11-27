import Link from "next/link"
import { ArrowUpRightIcon } from "lucide-react"

import { Logo } from "@/components/brand/logo"
import { ThemeSelect } from "@/components/site/theme-select"
import { NAV_ITEMS } from "@/lib/nav"

export function SiteFooter() {
  return (
    <footer className="mt-auto bg-navy text-slate-on-navy">
      <div className="brand-bar h-[3px] w-full" aria-hidden="true" />
      <div className="wrap flex flex-col gap-10 py-14 md:flex-row md:items-start md:justify-between">
        <div className="max-w-sm">
          <Logo />
          <p className="mt-4 text-sm leading-relaxed">
            Sach-, KFZ- und Gesundheitsversicherung, online beantragt und
            nachvollziehbar bis zur aktiven Police.
          </p>
        </div>
        <nav aria-label="Fußnavigation">
          <ul className="grid grid-cols-2 gap-x-10 gap-y-1 text-sm sm:flex sm:gap-8">
            {NAV_ITEMS.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className="link-draw inline-flex min-h-11 items-center text-white/90 transition-colors hover:text-white"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="border-t border-white/10">
        <div className="wrap flex flex-col gap-3 py-5 text-xs sm:flex-row sm:items-center sm:justify-between">
          <span>
            © Secure4You AG, Prototyp mit Beispieldaten (Camunda 8 und
            Backend :9090 vorbereitet)
          </span>
          <div className="flex flex-wrap items-center gap-4">
            <ThemeSelect />
            <Link
              href="/dashboard"
              className="link-draw inline-flex w-fit items-center gap-1.5 text-slate-on-navy transition-colors hover:text-white"
            >
              Interne Vorschau: Mitarbeiter-Dashboard (pausiert)
              <ArrowUpRightIcon className="size-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
