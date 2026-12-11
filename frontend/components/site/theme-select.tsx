"use client"

import { useThemeState } from "@/components/site/theme-provider"
import type { ThemePreference } from "@/lib/theme"

/**
 * Dezentes Farbschema-Select im Footer (System, Hell, Dunkel),
 * um die automatische System-Erkennung jederzeit wiederherstellen zu können.
 */
export function ThemeSelect() {
  const { preference, setPreference } = useThemeState()

  return (
    <div className="inline-flex items-center gap-2">
      <label htmlFor="s4y-theme-select" className="text-xs text-slate">
        Farbschema
      </label>
      <select
        id="s4y-theme-select"
        value={preference}
        onChange={(event) => {
          const val = event.target.value
          if (val === "system" || val === "light" || val === "dark") {
            setPreference(val as ThemePreference)
          }
        }}
        className="min-h-11 lg:min-h-8 cursor-pointer rounded-md border border-line-strong bg-paper px-2.5 text-xs font-medium text-ink outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <option value="system" className="bg-surface text-ink">
          System
        </option>
        <option value="light" className="bg-surface text-ink">
          Hell
        </option>
        <option value="dark" className="bg-surface text-ink">
          Dunkel
        </option>
      </select>
    </div>
  )
}
