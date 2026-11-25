"use client"

import { ChevronDownIcon, LogInIcon } from "lucide-react"
import { toast } from "sonner"

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { ROLES, getRole, isRoleId } from "@/lib/roles"
import { useRole } from "@/lib/use-role"
import { cn } from "@/lib/utils"

/**
 * Rollen-Umschalter als Login-Platzhalter.
 * TODO(Clerk): Trigger durch <UserButton /> ersetzen, Rolle aus Clerk lesen.
 */
export function RoleSwitcher({ className }: { className?: string }) {
  const [roleId, setRole] = useRole()
  const role = getRole(roleId)

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={cn(
          "group/role inline-flex h-10 cursor-pointer items-center gap-2.5 rounded-lg border border-white/15 py-1 pr-2.5 pl-1 text-left text-white transition-[background-color,border-color,transform] duration-150 ease-out-strong outline-none hover:border-white/30 hover:bg-white/6 focus-visible:ring-3 focus-visible:ring-emerald-bright/50 active:scale-[0.97] data-popup-open:border-white/30 data-popup-open:bg-white/6",
          className
        )}
        aria-label={`Ansicht wechseln, aktuell ${role.label}`}
      >
        <span className="grid size-8 place-items-center rounded-md bg-navy-raised text-[0.6875rem] font-semibold tracking-wide text-emerald-bright">
          {role.initials}
        </span>
        <span className="hidden flex-col leading-tight sm:flex">
          <span className="text-[0.6875rem] text-slate-on-navy">Ansicht</span>
          <span className="text-[0.8125rem] font-medium">{role.label}</span>
        </span>
        <ChevronDownIcon className="size-4 text-slate-on-navy transition-transform duration-200 ease-out-strong group-data-popup-open/role:rotate-180" />
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" sideOffset={8} className="w-72 p-1.5">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="px-2 pt-1.5 pb-2">
            Demo-Ansicht wählen
          </DropdownMenuLabel>
          <DropdownMenuRadioGroup
            value={roleId}
            onValueChange={(value) => {
              if (!isRoleId(value) || value === roleId) return
              setRole(value)
              toast.success(`Ansicht: ${getRole(value).label}`, {
                description: getRole(value).description,
              })
            }}
          >
            {ROLES.map((r) => (
              <DropdownMenuRadioItem
                key={r.id}
                value={r.id}
                className="gap-3 rounded-md py-2 pr-9 pl-2 [&_[data-slot=dropdown-menu-radio-item-indicator]_svg]:text-emerald"
              >
                <span
                  className={cn(
                    "grid size-8 shrink-0 place-items-center rounded-md text-[0.6875rem] font-semibold tracking-wide",
                    r.id === roleId
                      ? "bg-emerald-tint text-emerald-deep"
                      : "bg-tint text-slate"
                  )}
                >
                  {r.initials}
                </span>
                <span className="flex min-w-0 flex-col">
                  <span className="font-medium text-ink">{r.label}</span>
                  <span className="truncate text-xs text-slate">
                    {r.description}
                  </span>
                </span>
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
        <DropdownMenuSeparator className="my-1.5" />
        <DropdownMenuItem
          className="gap-3 rounded-md px-2 py-2 text-slate"
          onClick={() =>
            toast.info("Anmeldung folgt mit Clerk", {
              description:
                "Bis dahin steuert der Rollen-Umschalter die Demo-Ansicht.",
            })
          }
        >
          <span className="grid size-8 place-items-center rounded-md border border-dashed border-line-strong">
            <LogInIcon className="size-4" />
          </span>
          Mit Konto anmelden
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
