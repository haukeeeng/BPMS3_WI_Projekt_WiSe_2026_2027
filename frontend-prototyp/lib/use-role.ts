"use client"

import { useCallback, useSyncExternalStore } from "react"
import { DEFAULT_ROLE, isRoleId, type RoleId } from "@/lib/roles"

/*
 * Platzhalter-Rollenspeicher bis Clerk angebunden ist.
 * Hält die gewählte Ansicht in localStorage und synchronisiert alle
 * Komponenten (und Tabs) über useSyncExternalStore – kein Context nötig.
 *
 * TODO(Clerk): durch `useUser().user?.publicMetadata.role` ersetzen.
 */
const STORAGE_KEY = "s4y.demo-role"
const EVENT = "s4y:role-change"

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange)
  window.addEventListener(EVENT, onChange)
  return () => {
    window.removeEventListener("storage", onChange)
    window.removeEventListener(EVENT, onChange)
  }
}

function getSnapshot(): RoleId {
  const stored = window.localStorage.getItem(STORAGE_KEY)
  return isRoleId(stored) ? stored : DEFAULT_ROLE
}

function getServerSnapshot(): RoleId {
  return DEFAULT_ROLE
}

export function useRole() {
  const role = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)

  const setRole = useCallback((next: RoleId) => {
    window.localStorage.setItem(STORAGE_KEY, next)
    window.dispatchEvent(new Event(EVENT))
  }, [])

  return [role, setRole] as const
}
