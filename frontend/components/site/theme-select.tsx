"use client"

import { useThemeState } from "@/components/site/theme-provider"
import type { ThemePreference } from "@/lib/theme"

/**
 * Dezentes Farbschema-Select im Footer (System, Hell, Dunkel) nach CBS 5.1,
 * um die automatische System-Erkennung jederzeit wiederherstellen zu koennen.
 */
export function ThemeSelect() {
  const { preference, setPreference } = useThemeState()

  return (
    <div className="inline-flex items-center gap-2">
      <label htmlFor="s4y-theme-select" className="text-xs text-slate-on-navy">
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
        className="min-h-11 lg:min-h-8 cursor-pointer rounded-md border border-white/25 bg-navy-raised px-2.5 text-xs font-medium text-white outline-none focus-visible:ring-2 focus-visible:ring-emerald-bright"
      >
        <option value="system" className="bg-navy text-white">
          System
        </option>
        <option value="light" className="bg-navy text-white">
          Hell
        </option>
        <option value="dark" className="bg-navy text-white">
          Dunkel
        </option>
      </select>
    </div>
  )
}
