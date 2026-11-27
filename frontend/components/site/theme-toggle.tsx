"use client"

import { MoonIcon, SunIcon } from "lucide-react"

import { useThemeState } from "@/components/site/theme-provider"
import { cn } from "@/lib/utils"

/**
 * Zweistufiger Hell/Dunkel-Umschalter nach CBS ThemeToggle-Spezifikation.
 * Zeigt Icon und Label des Ziel-Modus (kein aria-pressed, da das Label wechselt).
 */
export function ThemeToggle({
  surface = "header",
  className,
}: {
  surface?: "header" | "sheet"
  className?: string
}) {
  const { resolvedTheme, toggleTheme } = useThemeState()
  const isDark = resolvedTheme === "dark"
  const actionLabel = isDark
    ? "Zum hellen Modus wechseln"
    : "Zum dunklen Modus wechseln"

  return (
    <button
      type="button"
      onClick={toggleTheme}
      title={actionLabel}
      className={cn(
        "inline-grid size-11 shrink-0 cursor-pointer place-items-center rounded-full border transition-[background-color,border-color,transform] duration-150 ease-out-strong outline-none active:scale-[0.97]",
        surface === "header"
          ? "border-white/20 text-white hover:border-white/40 hover:bg-white/10 focus-visible:ring-3 focus-visible:ring-emerald-bright/50"
          : "border-line-strong bg-surface text-ink hover:bg-tint focus-visible:ring-3 focus-visible:ring-ring/40",
        className
      )}
    >
      {isDark ? (
        <SunIcon className="size-4" strokeWidth={1.9} aria-hidden="true" />
      ) : (
        <MoonIcon className="size-4" strokeWidth={1.9} aria-hidden="true" />
      )}
      <span className="sr-only">{actionLabel}</span>
    </button>
  )
}
