/**
 * Zielgruppen des Portals. Wird später durch Clerk-Rollen (publicMetadata.role)
 * ersetzt – die IDs sind bewusst so gewählt, dass sie 1:1 übernommen werden können.
 */
export const ROLES = [
  {
    id: "kunde",
    label: "Kunde",
    initials: "KU",
    description: "Antrag stellen, Status verfolgen",
    staff: false,
  },
  {
    id: "vertrieb",
    label: "Vertrieb",
    initials: "VT",
    description: "Anträge begleiten, Kunden beraten",
    staff: true,
  },
  {
    id: "innendienst",
    label: "Innendienst",
    initials: "ID",
    description: "Risiko-Prüfung, Rückfragen klären",
    staff: true,
  },
  {
    id: "spartenleiter",
    label: "Spartenleiter",
    initials: "SL",
    description: "Freigaben für rote Fälle",
    staff: true,
  },
] as const

export type RoleId = (typeof ROLES)[number]["id"]
export type Role = (typeof ROLES)[number]

export const DEFAULT_ROLE: RoleId = "kunde"

export function getRole(id: RoleId): Role {
  return ROLES.find((r) => r.id === id) ?? ROLES[0]
}

export function isRoleId(value: unknown): value is RoleId {
  return ROLES.some((r) => r.id === value)
}
