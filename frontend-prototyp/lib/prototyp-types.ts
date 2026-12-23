export type SparteValue =
  | "zahnzusatz"
  | "pflegezusatz"
  | "HAUSRAT"
  | "KFZ"
  | "PRIVATHAFTPFLICHT"

export const SPARTEN_OPTIONS: readonly {
  value: SparteValue
  label: string
  kategorie: "Gesundheit" | "Sach" | "KFZ"
  dmn1Id: string
  dmn2Id: string
  shortDesc: string
}[] = [
  {
    value: "zahnzusatz",
    label: "Zahnzusatz",
    kategorie: "Gesundheit",
    dmn1Id: "zahnzusatz_zuschlag",
    dmn2Id: "vertragsentscheidung_zahnzusatz",
    shortDesc: "Zahnerhalt, Implantate, Zahnersatz & Kieferorthopädie",
  },
  {
    value: "pflegezusatz",
    label: "Pflegezusatz",
    kategorie: "Gesundheit",
    dmn1Id: "pflegezusatz_zuschlag",
    dmn2Id: "vertragsentscheidung_pflegezusatz",
    shortDesc: "Ambulante & stationäre Pflegeabsicherung nach Maß",
  },
  {
    value: "HAUSRAT",
    label: "Hausratversicherung",
    kategorie: "Sach",
    dmn1Id: "hausrat_praemie_berechnen",
    dmn2Id: "vertragsentscheidung_hausrat",
    shortDesc: "Schutz für Hausrat inkl. Fahrrad, Elementar & Glasbruch",
  },
  {
    value: "KFZ",
    label: "KFZ-Versicherung",
    kategorie: "KFZ",
    dmn1Id: "kfz_praemienzuschlaege",
    dmn2Id: "vertragsentscheidung_kfz",
    shortDesc: "KFZ-Haftpflicht & Vollkasko mit DB-Fahrzeugkatalog",
  },
  {
    value: "PRIVATHAFTPFLICHT",
    label: "Privathaftpflichtversicherung",
    kategorie: "Sach",
    dmn1Id: "privathaftpflicht_praemie",
    dmn2Id: "vertragsentscheidung_privathaftpflicht",
    shortDesc: "50 Mio. € Pauschaldeckung für Singles, Paare & Familien",
  },
] as const

export const VORERKRANKUNGEN_OPTIONS = [
  { value: "krebs", label: "Krebserkrankung / Tumor (letzte 5 Jahre)", severity: "ko" },
  { value: "herz_kreislauf", label: "Herz-Kreislauf-Erkrankung (z. B. Herzinfarkt, Schlaganfall)", severity: "pruefung" },
  { value: "neurologisch", label: "Neurologische Erkrankung (z. B. Demenz, Parkinson, MS)", severity: "ko_pflege" },
  { value: "psychisch", label: "Psychische Erkrankung (letzte 3 Jahre)", severity: "pruefung" },
  { value: "diabetes", label: "Diabetes mellitus", severity: "zuschlag" },
  { value: "bluthochdruck", label: "Bluthochdruck", severity: "zuschlag" },
  { value: "atemwege", label: "Chronische Atemwegserkrankung (z. B. Asthma, COPD)", severity: "zuschlag" },
  { value: "bewegungsapparat", label: "Rücken- / Gelenkerkrankung (z. B. Rheuma, Bandscheibe)", severity: "zuschlag" },
] as const

export interface TarifKatalogItem {
  id: number
  sparteKey: string
  sparteLabel: string
  kategorie: string
  tarifCode: string
  tarifName: string
  tarifvariante: string
  basisJahrespraemie: number
  deckungssumme: number
  beschreibung?: string
  highlights?: string
}

export interface FahrzeugItem {
  fin: string
  hsn?: string
  tsn?: string
  marke?: string
  modell?: string
  antriebsart?: string
  leistungKw?: number
  fahrzeugwert?: number
  erstzulassung?: string
  basisJahrespreis: number
}

export interface MitarbeiterItem {
  id: number
  label: string
  email?: string
}

export interface BestandskundeItem {
  kundennummer: string
  vorname?: string
  nachname?: string
  geburtsdatum?: string
  email?: string
  strasse?: string
  hausnummer?: string
  plz?: string
  ort?: string
  berufsgruppe?: string
  iban?: string
  bonitaetsScore?: number
  loeschvermerk?: boolean
}

export interface StammdatenResponse {
  camundaConnected: boolean
  processId: string
  tarife: TarifKatalogItem[]
  fahrzeuge: FahrzeugItem[]
  mitarbeiter: MitarbeiterItem[]
  bestandskunden: BestandskundeItem[]
}

export interface PrototypVertragItem {
  id: number
  vertragsId: number
  processInstanceKey?: number | null
  kundennummer?: string | null
  neukunde?: boolean | null
  vorname?: string | null
  nachname?: string | null
  geburtsdatum?: string | null
  alterJahre?: number | null
  email?: string | null
  sparte?: string | null
  sparteLabel?: string | null
  tarifName?: string | null
  tarifvariante?: string | null
  zahlungsweise?: string | null
  selbstbeteiligung?: number | null
  versicherungsbeginn?: string | null
  basisJahrespraemie?: number | null
  dmnZuschlagJahrEuro?: number | null
  berechneteJahrespraemie?: number | null
  berechneteMonatspraemie?: number | null
  deckungssumme?: number | null
  vertragsstatus: string
  aktuellerBpmnSchritt?: string | null
  bonitaetsScore?: number | null
  schufaDokumentName?: string | null
  schufaNegativmerkmale?: string | null
  schufaKorrekturHinweis?: string | null
  bonitaetAbweichungHinweis?: string | null
  manuellePruefungErforderlich?: boolean | null
  ablehnungsgrund?: string | null
  pruefnotiz?: string | null
  kuendigungsgrund?: string | null
  fachdatenJson?: string | null
  loeschvermerkKunde?: boolean
  createdAt?: string | null
  updatedAt?: string | null
}

export interface OpenUserTaskItem {
  userTaskKey: number | string
  elementId: string
  name: string
  state: string
  creationDate?: string | null
  processInstanceKey?: number | null
  details?: PrototypVertragItem | null
}

export interface PrototypMailItem {
  id: number
  vertragId?: number | null
  processInstanceKey?: number | null
  empfaengerEmail: string
  empfaengerName: string
  betreff: string
  kategorie: string
  inhaltText: string
  hatPdfAnhang: boolean
  smtpGesendet: boolean
  erstelltAm: string
  gelesen: boolean
}

export function calcAgeFromIso(iso: string): number | null {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null
  const [y, m, d] = iso.split("-").map(Number)
  const today = new Date()
  let age = today.getFullYear() - y
  const mDiff = today.getMonth() + 1 - m
  if (mDiff < 0 || (mDiff === 0 && today.getDate() < d)) {
    age -= 1
  }
  return age
}

export function calcBmi(groesseCm: number, gewichtKg: number): number | null {
  if (!groesseCm || groesseCm <= 0 || !gewichtKg || gewichtKg <= 0) return null
  const m = groesseCm / 100
  return Math.round((gewichtKg / (m * m)) * 10) / 10
}
