"use client"

import { ClerkProvider } from "@clerk/nextjs"
import { useSyncExternalStore } from "react"

import { clerkPublishableKey, isClerkConfigured } from "@/lib/clerk-config"
import {
  SERVER_THEME_SNAPSHOT,
  applyTheme,
  getThemeSnapshot,
  subscribeTheme,
  toggleTheme,
} from "@/lib/theme"

const CLERK_LIGHT_APPEARANCE = {
  variables: {
    colorPrimary: "#014D50",
    colorPrimaryForeground: "#FFFFFF",
    colorBackground: "#FFFFFF",
    colorForeground: "#15101F",
    colorMutedForeground: "#6B6184",
    colorInput: "#FFFFFF",
    colorInputForeground: "#15101F",
    colorBorder: "#DEDAE8",
    borderRadius: "12px",
  },
}

const CLERK_DARK_APPEARANCE = {
  variables: {
    colorPrimary: "#50C8B4",
    colorPrimaryForeground: "#15101F",
    colorBackground: "#1B1528",
    colorForeground: "#F6F4FB",
    colorMutedForeground: "#A79DBF",
    colorInput: "#15101F",
    colorInputForeground: "#F6F4FB",
    colorBorder: "#352C4D",
    borderRadius: "12px",
  },
}

export function useThemeState() {
  const snapshot = useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    () => SERVER_THEME_SNAPSHOT
  )

  return {
    preference: snapshot.preference,
    resolvedTheme: snapshot.resolvedTheme,
    setPreference: applyTheme,
    toggleTheme,
  }
}

export function ThemedClerkProvider({
  children,
}: {
  children: React.ReactNode
}) {
  const { resolvedTheme } = useThemeState()

  if (!isClerkConfigured) {
    return <>{children}</>
  }

  return (
    <ClerkProvider
      publishableKey={clerkPublishableKey}
      afterSignOutUrl="/"
      appearance={
        resolvedTheme === "dark"
          ? CLERK_DARK_APPEARANCE
          : CLERK_LIGHT_APPEARANCE
      }
    >
      {children}
    </ClerkProvider>
  )
}
