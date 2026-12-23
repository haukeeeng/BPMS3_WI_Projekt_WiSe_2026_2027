const rawPublishableKey = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY?.trim()

/**
 * Validierter Publishable Key für Clerk.
 * Gibt `undefined` zurück, wenn der Key fehlt oder noch kein `pk_`-Schlüssel gesetzt ist,
 * damit die App ohne Absturz in den Platzhalter-Modus zurückfallen kann.
 */
export const clerkPublishableKey =
  rawPublishableKey && rawPublishableKey.startsWith("pk_")
    ? rawPublishableKey
    : undefined

export const isClerkConfigured = Boolean(clerkPublishableKey)
