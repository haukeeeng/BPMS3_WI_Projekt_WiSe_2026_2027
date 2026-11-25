import type { Metadata } from "next"
import { Suspense } from "react"
import { IBM_Plex_Mono, Instrument_Sans, Newsreader } from "next/font/google"

import { SiteFooter } from "@/components/site/site-footer"
import { SiteHeader } from "@/components/site/site-header"
import { Toaster } from "@/components/ui/sonner"
import "./globals.css"

const instrumentSans = Instrument_Sans({
  variable: "--font-instrument",
  subsets: ["latin"],
  display: "swap",
})

const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
  display: "swap",
})

const plexMono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
})

export const metadata: Metadata = {
  title: {
    default: "Secure4You AG – Versicherungs- & Self-Service-Portal",
    template: "%s · Secure4You AG",
  },
  description:
    "Sach-, KFZ- und Gesundheitsversicherung online beantragen, den eigenen Antragsstatus in Echtzeit verfolgen und Verträge innerhalb von 14 Tagen digital widerrufen.",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="de"
      className={`${instrumentSans.variable} ${newsreader.variable} ${plexMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-paper text-ink">
        <Suspense fallback={<div className="h-16 bg-navy" />}>
          <SiteHeader />
        </Suspense>
        <main id="inhalt" className="flex-1">
          {children}
        </main>
        <SiteFooter />
        <Toaster />
      </body>
    </html>
  )
}
