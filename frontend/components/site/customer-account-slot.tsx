"use client"

import Link from "next/link"
import {
  ChevronDownIcon,
  FilePlus2Icon,
  LogInIcon,
  MailIcon,
  ShieldCheckIcon,
} from "lucide-react"
import { toast } from "sonner"

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { BACKEND_SLOTS, DEMO_CUSTOMER } from "@/lib/backend-slots"
import { cn } from "@/lib/utils"

/**
 * Kundenbereich-Platzhalter im Header (reine Kundensicht ohne Mitarbeiter-Rollen).
 * TODO(Auth / Backend :9090): Durch echte Kunden-Session ersetzen;
 * Vorgänge werden serverseitig strikt anhand der Kunden-ID gefiltert.
 */
export function CustomerAccountSlot({ className }: { className?: string }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(
          "group/account inline-flex min-h-11 lg:min-h-10 cursor-pointer items-center gap-2.5 rounded-full border border-line-strong bg-surface py-1 pr-3 pl-1 text-left text-ink transition-[background-color,border-color,transform] duration-150 ease-out-strong outline-none hover:border-emerald/50 hover:bg-tint focus-visible:ring-3 focus-visible:ring-ring/40 active:scale-[0.97] data-popup-open:border-emerald/50 data-popup-open:bg-tint",
          className
        )}
        aria-label={`Kundenbereich, angemeldet als ${DEMO_CUSTOMER.name}`}
      >
        <span className="grid size-8 place-items-center rounded-full bg-emerald-tint text-[0.6875rem] font-semibold tracking-wide text-emerald-tint-fg">
          {DEMO_CUSTOMER.initials}
        </span>
        <span className="hidden flex-col leading-tight sm:flex">
          <span className="text-[0.6875rem] text-slate">
            Kundenbereich
          </span>
          <span className="text-[0.8125rem] font-medium text-ink">
            {DEMO_CUSTOMER.name}
          </span>
        </span>
        <ChevronDownIcon className="size-4 text-slate transition-transform duration-200 ease-out-strong group-data-popup-open/account:rotate-180" />
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" sideOffset={8} className="w-72 p-1.5">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="px-2 pt-1.5 pb-0.5 text-sm font-semibold text-ink">
            {DEMO_CUSTOMER.name}
          </DropdownMenuLabel>
          <div className="px-2 pb-2">
            <p className="font-mono text-[0.6875rem] tabular text-slate">
              Kunden-Nr. {DEMO_CUSTOMER.id}, Beispielkonto
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-slate">
              Sie sehen ausschließlich Ihre eigenen Anträge und Policen.
            </p>
          </div>
        </DropdownMenuGroup>

        <DropdownMenuSeparator className="my-1.5" />

        <DropdownMenuGroup>
          <DropdownMenuItem
            className="cursor-pointer gap-3 rounded-md px-2 py-2"
            render={<Link href="/status" />}
          >
            <span className="grid size-8 shrink-0 place-items-center rounded-md bg-emerald-tint text-emerald-deep">
              <ShieldCheckIcon className="size-4" />
            </span>
            <span className="flex min-w-0 flex-col">
              <span className="font-medium text-ink">
                Live-Status
              </span>
              <span className="truncate text-xs text-slate">
                Aktiver Antrag und Bearbeitungsstand
              </span>
            </span>
          </DropdownMenuItem>

          <DropdownMenuItem
            className="cursor-pointer gap-3 rounded-md px-2 py-2"
            render={<Link href="/postfach" />}
          >
            <span className="grid size-8 shrink-0 place-items-center rounded-md bg-tint text-ink">
              <MailIcon className="size-4" />
            </span>
            <span className="flex min-w-0 flex-col">
              <span className="font-medium text-ink">Digitales Postfach</span>
              <span className="truncate text-xs text-slate">
                Alle Verträge und Versicherungsscheine
              </span>
            </span>
          </DropdownMenuItem>

          <DropdownMenuItem
            className="cursor-pointer gap-3 rounded-md px-2 py-2"
            render={<Link href="/antrag" />}
          >
            <span className="grid size-8 shrink-0 place-items-center rounded-md bg-tint text-ink">
              <FilePlus2Icon className="size-4" />
            </span>
            <span className="flex min-w-0 flex-col">
              <span className="font-medium text-ink">Neuen Antrag starten</span>
              <span className="truncate text-xs text-slate">
                Sach, KFZ oder Gesundheit
              </span>
            </span>
          </DropdownMenuItem>
        </DropdownMenuGroup>

        <DropdownMenuSeparator className="my-1.5" />

        <DropdownMenuItem
          className="cursor-pointer gap-3 rounded-md px-2 py-2 text-slate"
          onClick={() =>
            toast.info("Kunden-Anmeldung folgt", {
              description: `Die serverseitige Anmeldung und Prüfung der Kunden-ID erfolgt mit der Backend-Anbindung (${BACKEND_SLOTS.displayHost}).`,
            })
          }
        >
          <span className="grid size-8 shrink-0 place-items-center rounded-md border border-dashed border-line-strong">
            <LogInIcon className="size-4" />
          </span>
          Kunden-Anmeldung (Platzhalter)
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
