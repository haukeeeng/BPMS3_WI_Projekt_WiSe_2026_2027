import { Logo } from "@/components/brand/logo"
import { ThemeSelect } from "@/components/site/theme-select"

export function SiteFooter() {
  return (
    <footer className="mt-auto bg-navy text-slate-on-navy">
      <div className="brand-bar h-[3px] w-full" aria-hidden="true" />
      <div className="wrap flex flex-col gap-4 py-6 text-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <Logo />
          <span>© Secure4You AG</span>
        </div>
        <ThemeSelect />
      </div>
    </footer>
  )
}
