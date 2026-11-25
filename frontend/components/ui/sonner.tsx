"use client"

import { Toaster as Sonner, type ToasterProps } from "sonner"
import {
  CircleCheckIcon,
  InfoIcon,
  TriangleAlertIcon,
  OctagonXIcon,
  Loader2Icon,
} from "lucide-react"

/*
 * Sonner-Toaster für Secure4You.
 * Das Portal ist bewusst hell (Nutzungsszene: Büro & Zuhause bei Tageslicht),
 * deshalb ohne next-themes. Timing & Easing bleiben Sonner-Standard (400ms ease),
 * so wie Emil Kowalski es für die Kohärenz der Toasts vorsieht.
 */
const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      theme="light"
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
