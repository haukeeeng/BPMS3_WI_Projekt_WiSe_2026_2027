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

const CLERK_TANNE_APPEARANCE = {
  variables: {
    colorPrimary: "#50C8B4",
    colorPrimaryForeground: "#041A1C",
    colorBackground: "#082529",
    colorForeground: "#F2FAF9",
    colorMutedForeground: "#98B9BD",
    colorInput: "#0D3237",
    colorInputForeground: "#F2FAF9",
    colorBorder: "#19494F",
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

const CLERK_CREME_APPEARANCE = {
  variables: {
    colorPrimary: "#1E32FA",
    colorPrimaryForeground: "#FFFFFF",
    colorBackground: "#F5F3EC",
    colorForeground: "#111111",
    colorMutedForeground: "#55534E",
    colorInput: "#FFFDF4",
    colorInputForeground: "#111111",
    colorBorder: "#D2D5E8",
    borderRadius: "12px",
  },
}

const CLERK_APPEARANCE_BY_THEME: Record<
  ResolvedTheme,
  typeof CLERK_LIGHT_APPEARANCE
> = {
  light: CLERK_LIGHT_APPEARANCE,
  dark: CLERK_DARK_APPEARANCE,
  tanne: CLERK_TANNE_APPEARANCE,
  mitternacht: CLERK_MITTERNACHT_APPEARANCE,
  creme: CLERK_CREME_APPEARANCE,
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
