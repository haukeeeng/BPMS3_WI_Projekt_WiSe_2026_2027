"use client"

import { useCallback, useEffect, useState } from "react"

import { BACKEND_SLOTS } from "@/lib/backend-slots"
import type { PublicStammdatenResponse } from "@/lib/sparten-catalog"

type LoadStatus = "loading" | "ready" | "error"

export function usePublicStammdaten() {
  const [data, setData] = useState<PublicStammdatenResponse | null>(null)
  const [status, setStatus] = useState<LoadStatus>("loading")
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let ignore = false

    async function load() {
      try {
        const response = await fetch(
          `${BACKEND_SLOTS.baseUrl}${BACKEND_SLOTS.stammdatenPath}`,
          { cache: "no-store" }
        )
        if (!response.ok) {
          throw new Error(`Stammdaten konnten nicht geladen werden (${response.status}).`)
        }

        const responseData =
          (await response.json()) as PublicStammdatenResponse
        if (
          !Array.isArray(responseData.sparten) ||
          !Array.isArray(responseData.tarife) ||
          !Array.isArray(responseData.fahrzeuge)
        ) {
          throw new Error("Die Stammdatenantwort hat ein ungültiges Format.")
        }

        if (!ignore) {
          setData(responseData)
          setStatus("ready")
        }
      } catch {
        if (!ignore) {
          setData(null)
          setStatus("error")
        }
      }
    }

    void load()
    return () => {
      ignore = true
    }
  }, [reloadKey])

  const retry = useCallback(() => {
    setData(null)
    setStatus("loading")
    setReloadKey((key) => key + 1)
  }, [])

  return { data, status, retry }
}
