"use client"

import { useSyncExternalStore } from "react"
import {
  ClerkLoading,
  Show,
  SignInButton,
  SignUpButton,
  UserButton,
} from "@clerk/nextjs"
import { FilePlus2Icon, MailIcon, ShieldCheckIcon } from "lucide-react"

import { CustomerAccountSlot } from "@/components/site/customer-account-slot"
import { Button } from "@/components/ui/button"
import { isClerkConfigured } from "@/lib/clerk-config"

interface CustomerAuthControlsProps {
  surface?: "bar" | "header" | "sheet"
  onAction?: () => void
}

function CustomerUserButton({
  fallbackClassName,
}: {
  fallbackClassName: string
}) {
  return (
    <UserButton
      fallback={
        <span
          className={`size-8 rounded-full ${fallbackClassName}`}
          aria-hidden="true"
        />
      }
    >
      <UserButton.MenuItems>
        <UserButton.Link
          label="Live-Status"
          labelIcon={<ShieldCheckIcon className="size-4" />}
          href="/status"
        />
        <UserButton.Link
          label="Digitales Postfach"
          labelIcon={<MailIcon className="size-4" />}
          href="/postfach"
        />
        <UserButton.Link
          label="Neuen Antrag starten"
          labelIcon={<FilePlus2Icon className="size-4" />}
          href="/antrag"
        />
      </UserButton.MenuItems>
    </UserButton>
  )
}

const subscribeNoop = () => () => {}

function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false
  )
}

/**
 * Authentifizierungs-Controls für den reinen Kundenbereich im Header und
 * im mobilen Navigations-Drawer. Fällt ohne gültigen Publishable Key auf
 * den bestehenden Kunden-Platzhalter zurück, ohne abzustürzen.
 */
export function CustomerAuthControls({
  surface = "header",
  onAction,
}: CustomerAuthControlsProps) {
  const hydrated = useHydrated()

  if (!isClerkConfigured) {
    if (surface === "header" || surface === "bar") {
      return <CustomerAccountSlot />
    }
    return (
      <p className="text-xs leading-relaxed text-slate">
        Kunden-Anmeldung ist im Demo-Modus ohne Clerk-Key deaktiviert.
      </p>
    )
  }

  if (!hydrated) {
    if (surface === "sheet") {
      return (
        <div
          className="h-11 w-full animate-pulse rounded-full bg-tint"
          aria-hidden="true"
        />
      )
    }
    return (
      <div
        className="h-8 w-28 animate-pulse rounded-full bg-tint"
        aria-hidden="true"
      />
    )
  }

  if (surface === "sheet") {
    return (
      <>
        <ClerkLoading>
          <div
            className="h-11 w-full animate-pulse rounded-full bg-tint"
            aria-hidden="true"
          />
        </ClerkLoading>

        <Show when="signed-out">
          <div className="grid grid-cols-2 gap-2">
            <SignInButton mode="modal" fallbackRedirectUrl="/status">
              <Button
                type="button"
                variant="outline"
                size="default"
                className="w-full"
                onClick={onAction}
              >
                Anmelden
              </Button>
            </SignInButton>
            <SignUpButton mode="modal" fallbackRedirectUrl="/antrag">
              <Button
                type="button"
                variant="default"
                size="default"
                className="w-full"
                onClick={onAction}
              >
                Registrieren
              </Button>
            </SignUpButton>
          </div>
        </Show>

        <Show when="signed-in">
          <div className="flex items-center justify-between rounded-md border border-line bg-surface px-3 py-2.5">
            <div className="flex flex-col">
              <span className="text-xs font-medium text-ink">
                Kundenkonto aktiv
              </span>
              <span className="text-[0.75rem] text-slate">
                Profil und Abmeldung
              </span>
            </div>
            <CustomerUserButton fallbackClassName="bg-tint" />
          </div>
        </Show>
      </>
    )
  }

  return (
    <>
      <ClerkLoading>
        <div
          className="h-8 w-28 animate-pulse rounded-full bg-tint"
          aria-hidden="true"
        />
      </ClerkLoading>

      <Show when="signed-out">
        <div className="flex items-center gap-2">
          <SignInButton mode="modal" fallbackRedirectUrl="/status">
            <Button type="button" variant="outline" size="sm">
              Anmelden
            </Button>
          </SignInButton>
          <SignUpButton mode="modal" fallbackRedirectUrl="/antrag">
            <Button
              type="button"
              variant="default"
              size="sm"
              className="hidden sm:inline-flex"
            >
              Registrieren
            </Button>
          </SignUpButton>
        </div>
      </Show>

      <Show when="signed-in">
        <div className="flex items-center gap-2.5">
          <span className="hidden text-xs font-medium text-slate sm:inline">
            Kundenkonto
          </span>
          <CustomerUserButton fallbackClassName="bg-tint" />
        </div>
      </Show>
    </>
  )
}
