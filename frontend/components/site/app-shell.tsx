import { Suspense } from "react"

import { SiteFooter } from "@/components/site/site-footer"
import { SiteHeader } from "@/components/site/site-header"

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="s4y-app-shell flex min-h-dvh flex-col bg-paper text-ink">
      <Suspense
        fallback={
          <div className="h-[67px] border-b border-line bg-paper" />
        }
      >
        <SiteHeader />
      </Suspense>
      <main id="inhalt" className="flex-1">
        {children}
      </main>
      <SiteFooter />
    </div>
  )
}
