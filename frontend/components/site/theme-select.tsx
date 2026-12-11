"use client"

import { useThemeState } from "@/components/site/theme-provider"
import { THEME_OPTIONS, isThemePreference } from "@/lib/theme"

/**
 * Dezentes Farbschema-Select im Footer (System, Hell, Dunkel sowie Vorschau-Themes).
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
          if (isThemePreference(val)) {
            setPreference(val)
          }
        }}
        className="min-h-11 cursor-pointer rounded-md border border-line-strong bg-paper px-2.5 text-xs font-medium text-ink outline-none focus-visible:ring-2 focus-visible:ring-ring lg:min-h-8"
      >
        {THEME_OPTIONS.map((opt) => (
          <option
            key={opt.value}
            value={opt.value}
            className="bg-surface text-ink"
          >
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  )
}
