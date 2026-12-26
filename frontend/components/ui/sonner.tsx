"use client"

import { Toaster as Sonner, type ToasterProps } from "sonner"
import {
  CircleCheckIcon,
  InfoIcon,
  TriangleAlertIcon,
  OctagonXIcon,
  Loader2Icon,
} from "lucide-react"

import { useThemeState } from "@/components/site/theme-provider"
import { isDarkTheme } from "@/lib/theme"

/*
 * Sonner-Toaster fuer Secure4You.
 * Folgt dem aktiven CBS-Farbschema (Hell oder Dunkel) ueber ThemeProvider.
 */
const Toaster = ({ ...props }: ToasterProps) => {
  const { resolvedTheme } = useThemeState()

  return (
    <Sonner
      theme={isDarkTheme(resolvedTheme) ? "dark" : "light"}
      position="bottom-right"
      className="toaster group"
      icons={{
        success: <CircleCheckIcon className="size-4 text-emerald" />,
        info: <InfoIcon className="size-4 text-slate" />,
        warning: <TriangleAlertIcon className="size-4 text-risk-amber" />,
        error: <OctagonXIcon className="size-4 text-risk-red" />,
        loading: <Loader2Icon className="size-4 animate-spin text-slate" />,
      }}
      style={
        {
          "--normal-bg": "var(--surface)",
          "--normal-text": "var(--ink)",
          "--normal-border": "var(--line)",
          "--border-radius": "calc(var(--radius) * 1.4)",
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast: "cn-toast !shadow-raised !font-sans",
          description: "!text-slate",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
