import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server"
import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server"

import { isClerkConfigured } from "@/lib/clerk-config"

const isProtectedRoute = createRouteMatcher([
  "/antrag(.*)",
  "/status(.*)",
  "/postfach(.*)",
])

const clerkProxy = clerkMiddleware(
  async (auth, req) => {
    if (isProtectedRoute(req)) {
      await auth.protect()
    }
  },
  { clockSkewInMs: 60_000 }
)

export default function proxy(req: NextRequest, event: NextFetchEvent) {
  const hasSecretKey = Boolean(
    process.env.CLERK_SECRET_KEY?.trim().startsWith("sk_")
  )
  if (!isClerkConfigured || !hasSecretKey) {
    return NextResponse.next()
  }
  return clerkProxy(req, event)
}

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
}