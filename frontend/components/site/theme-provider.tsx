"use client"

import { ClerkProvider } from "@clerk/nextjs"
import { useSyncExternalStore } from "react"

import { clerkPublishableKey, isClerkConfigured } from "@/lib/clerk-config"
import {
  type ResolvedTheme,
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
    colorPrimaryForeground: "#050505",
    colorBackground: "#0A0A0A",
    colorForeground: "#F5F5F5",
    colorMutedForeground: "#A3A3A3",
    colorInput: "#171717",
    colorInputForeground: "#F5F5F5",
    colorBorder: "#262626",
    borderRadius: "12px",
  },
}

const CLERK_MITTERNACHT_APPEARANCE = {
  variables: {
    colorPrimary: "#50C8B4",
    colorPrimaryForeground: "#060E1C",
    colorBackground: "#0C182B",
    colorForeground: "#F2F6FC",
    colorMutedForeground: "#9BB0CC",
    colorInput: "#12233D",
    colorInputForeground: "#F2F6FC",
    colorBorder: "#213654",
    borderRadius: "12px",
  },
}

const CLERK_APPEARANCE_BY_THEME: Record<
  ResolvedTheme,
  typeof CLERK_LIGHT_APPEARANCE
> = {
  light: CLERK_LIGHT_APPEARANCE,
  dark: CLERK_DARK_APPEARANCE,
  mitternacht: CLERK_MITTERNACHT_APPEARANCE,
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
      appearance={CLERK_APPEARANCE_BY_THEME[resolvedTheme]}
    >
      {children}
    </ClerkProvider>
  )
}
