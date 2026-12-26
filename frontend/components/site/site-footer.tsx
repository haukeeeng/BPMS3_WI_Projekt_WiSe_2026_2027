import { Logo } from "@/components/brand/logo"
import { ThemeSelect } from "@/components/site/theme-select"

export function SiteFooter() {
  return (
    <footer className="mt-auto border-t border-line bg-surface text-slate">
      <div className="wrap flex flex-col gap-4 py-6 text-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-4">
          <Logo tone="dark" />
          <span>© Secure4You AG</span>
        </div>
        <ThemeSelect />
      </div>
    </footer>
  )
}
