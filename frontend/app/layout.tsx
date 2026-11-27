import type { Metadata } from "next"
import { Suspense } from "react"
import "@fontsource-variable/hanken-grotesk"
import "@fontsource/eb-garamond/400.css"
import "@fontsource/eb-garamond/400-italic.css"
import "@fontsource/eb-garamond/500-italic.css"
import "@fontsource-variable/jetbrains-mono"

import { SiteFooter } from "@/components/site/site-footer"
import { SiteHeader } from "@/components/site/site-header"
import { ThemedClerkProvider } from "@/components/site/theme-provider"
import { Toaster } from "@/components/ui/sonner"
import { THEME_INIT_SCRIPT } from "@/lib/theme"
import "./globals.css"

export const metadata: Metadata = {
  title: {
    default: "Secure4You AG, Versicherungs- und Self-Service-Portal",
    template: "%s | Secure4You AG",
  },
  description:
    "Sach-, KFZ- und Gesundheitsversicherung online beantragen, den eigenen Antragsstatus in Echtzeit verfolgen und Verträge innerhalb von 14 Tagen digital widerrufen.",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const pageShell = (
    <>
      <Suspense fallback={<div className="h-16 bg-navy" />}>
        <SiteHeader />
      </Suspense>
      <main id="inhalt" className="flex-1">
        {children}
      </main>
      <SiteFooter />
      <Toaster />
    </>
  )

  return (
    <html lang="de" suppressHydrationWarning className="h-full antialiased">
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col bg-paper text-ink">
        <ThemedClerkProvider>{pageShell}</ThemedClerkProvider>
      </body>
    </html>
  )
}
