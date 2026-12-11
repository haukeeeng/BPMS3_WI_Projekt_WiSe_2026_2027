"use client"

import { CheckIcon, MoonIcon, PaletteIcon, SunIcon } from "lucide-react"

import { useThemeState } from "@/components/site/theme-provider"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { THEME_OPTIONS, isDarkTheme } from "@/lib/theme"
import { cn } from "@/lib/utils"

/**
 * Farbschema-Wähler im Header (System, Hell, Dunkel sowie Live-Vorschau für Tanne, Mitternacht und Creme).
 */
export function ThemeToggle({
  surface = "bar",
  className,
}: {
  surface?: "bar" | "header" | "sheet"
  className?: string
}) {
  const { preference, resolvedTheme, setPreference } = useThemeState()
  const isCustomPreview =
    resolvedTheme === "tanne" ||
    resolvedTheme === "mitternacht" ||
    resolvedTheme === "creme"
  const isDark = isDarkTheme(resolvedTheme)

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Farbschema wählen"
        title="Farbschema wählen"
        className={cn(
          "inline-grid size-11 shrink-0 cursor-pointer place-items-center rounded-full border transition-[background-color,border-color,transform] duration-150 ease-out-strong outline-none active:scale-[0.97] lg:size-10",
          surface === "sheet"
            ? "border-line-strong bg-surface text-ink hover:bg-tint focus-visible:ring-3 focus-visible:ring-ring/40"
            : "border-line-strong bg-surface text-ink hover:bg-tint focus-visible:ring-3 focus-visible:ring-ring/40",
          className
        )}
      >
        {isCustomPreview ? (
          <PaletteIcon className="size-4" strokeWidth={1.9} aria-hidden="true" />
        ) : isDark ? (
          <MoonIcon className="size-4" strokeWidth={1.9} aria-hidden="true" />
        ) : (
          <SunIcon className="size-4" strokeWidth={1.9} aria-hidden="true" />
        )}
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        sideOffset={8}
        style={{ width: "15.5rem" }}
        className="border border-line-strong bg-surface p-1.5 text-ink shadow-raised"
      >
        <DropdownMenuGroup>
          <DropdownMenuLabel className="px-2 py-1.5 text-[0.6875rem] font-semibold tracking-wider text-slate uppercase">
            Farbschema
          </DropdownMenuLabel>
          {THEME_OPTIONS.map((opt) => {
            const active = preference === opt.value
            return (
              <DropdownMenuItem
                key={opt.value}
                onClick={() => setPreference(opt.value)}
                className={cn(
                  "flex cursor-pointer items-center justify-between gap-2.5 rounded-md px-2 py-2 text-xs transition-colors",
                  active
                    ? "bg-emerald-tint/60 font-semibold text-ink dark:bg-emerald-tint dark:text-emerald-tint-fg"
                    : "text-ink hover:bg-tint focus:bg-tint"
                )}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <span
                    aria-hidden="true"
                    className="grid size-5 shrink-0 grid-cols-2 overflow-hidden rounded-full border border-line-strong"
                  >
                    <span style={{ backgroundColor: opt.swatchBg }} />
                    <span style={{ backgroundColor: opt.swatchAccent }} />
                  </span>
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate text-xs font-medium">
                      {opt.label}
                    </span>
                    <span
                      className={cn(
                        "truncate text-[0.6875rem]",
                        active
                          ? "text-slate dark:text-emerald-tint-fg/85"
                          : "text-slate"
                      )}
                    >
                      {opt.hint}
                    </span>
                  </span>
                </span>
                {active && (
                  <CheckIcon className="size-3.5 shrink-0" aria-hidden="true" />
                )}
              </DropdownMenuItem>
            )
          })}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
