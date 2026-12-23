import type { Metadata } from "next"
import { Suspense } from "react"
import "@fontsource-variable/hanken-grotesk"
import "@fontsource/eb-garamond/400.css"
import "@fontsource/eb-garamond/400-italic.css"
import "@fontsource/eb-garamond/500-italic.css"
import "@fontsource-variable/jetbrains-mono"

import { AppShell } from "@/components/site/app-shell"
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
    "Gesundheitszusatzschutz online beantragen, Angaben vor dem Absenden prüfen und den eigenen Antragsstatus in Echtzeit verfolgen.",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="de" suppressHydrationWarning className="h-full antialiased">
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-full bg-paper text-ink">
        <ThemedClerkProvider>
          <Suspense fallback={<div className="min-h-dvh bg-paper" />}>
            <AppShell>{children}</AppShell>
          </Suspense>
          <Toaster />
        </ThemedClerkProvider>
      </body>
    </html>
  )
}
