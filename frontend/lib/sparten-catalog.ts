export type SparteKey =
  | "zahnzusatz"
  | "pflegezusatz"
  | "KFZ"
  | "HAUSRAT"
  | "PRIVATHAFTPFLICHT"

export type KfzDeckung = "KFZ_HAFTPFLICHT" | "KFZ_TEILKASKO" | "KFZ_VOLLKASKO"

export interface SparteMeta {
  key: SparteKey
  label: string
  tarifName: string
  kategorie: "Gesundheit" | "KFZ" | "Sach"
  shortDesc: string
  priceHint: string
  scopeHint: string
  basisJahrDefault: number
  deckungDefault: number
}

export interface PublicSparteItem {
  id: number | null
  name: string | null
  genehmigungspflichtig?: boolean | null
  gesundheitspruefungErforderlich?: boolean | null
}

export interface PublicTarifItem {
  id: number | null
  sparteName: string | null
  sparteKey: string | null
  tarifName: string | null
  tarifvariante: string | null
  grundpraemieMonatlich: number | null
  basisJahrespraemie: number | null
  deckungssumme: number | null
  beschreibung: string | null
}

export interface PublicFahrzeugItem {
  fin: string
  hsn: string | null
  tsn: string | null
  marke: string | null
  modell: string | null
  antriebsart: string | null
  leistungKw: number | null
  fahrzeugwert: number | null
  erstzulassung: string | null
  basisJahrespreis: number
}

export interface PublicStammdatenResponse {
  camundaConnected: boolean
  processId: string
  sparten: PublicSparteItem[]
  tarife: PublicTarifItem[]
  fahrzeuge: PublicFahrzeugItem[]
}

export const SPARTEN_META: readonly SparteMeta[] = [
  {
    key: "zahnzusatz",
    label: "Zahnzusatz",
    tarifName: "Zahnzusatz Direkt",
    kategorie: "Gesundheit",
    shortDesc:
      "Prophylaxe, Zahnersatz und Implantate nach gewähltem Erstattungssatz.",
    priceHint: "15,00 € / Monat",
    scopeHint: "180 € / Jahr Grundtarif + individueller Zuschlag",
    basisJahrDefault: 180,
    deckungDefault: 6000,
  },
  {
    key: "pflegezusatz",
    label: "Pflegezusatz",
    tarifName: "Pflegezusatz Direkt",
    kategorie: "Gesundheit",
    shortDesc:
      "Ambulante und stationäre Pflegeabsicherung inkl. optionaler Dynamik.",
    priceHint: "26,67 € / Monat",
    scopeHint: "320 € / Jahr Grundtarif + individueller Zuschlag",
    basisJahrDefault: 320,
    deckungDefault: 30000,
  },
  {
    key: "KFZ",
    label: "KFZ-Versicherung",
    tarifName: "KFZ-Versicherung",
    kategorie: "KFZ",
    shortDesc:
      "Haftpflicht, Teilkasko oder Vollkasko mit transparenter Fahrzeugauswahl.",
    priceHint: "ab 24,58 € / Monat",
    scopeHint: "ab 295 € / Jahr nach Fahrzeug & SF-Klasse",
    basisJahrDefault: 420,
    deckungDefault: 100000000,
  },
  {
    key: "HAUSRAT",
    label: "Hausrat",
    tarifName: "Hausrat Direkt",
    kategorie: "Sach",
    shortDesc:
      "Schutz für Einrichtung gegen Feuer, Wasser, Einbruch und optional Glas.",
    priceHint: "ab 6,25 € / Monat",
    scopeHint: "ab 75 € / Jahr nach Wohnfläche & Bauart",
    basisJahrDefault: 0,
    deckungDefault: 85000,
  },
  {
    key: "PRIVATHAFTPFLICHT",
    label: "Privathaftpflicht",
    tarifName: "Privathaftpflicht Direkt",
    kategorie: "Sach",
    shortDesc:
      "Weltweiter Privatschutz für Single oder Paar & Familie mit 50 Mio. € Deckung.",
    priceHint: "ab 4,17 € / Monat",
    scopeHint: "ab 50 € / Jahr für Single oder Familie",
    basisJahrDefault: 0,
    deckungDefault: 50000000,
  },
] as const

export const FALLBACK_FAHRZEUGE: readonly PublicFahrzeugItem[] = [
  {
    fin: "WVWZZZED5PW104921",
    hsn: "0603",
    tsn: "CKV",
    marke: "Volkswagen",
    modell: "ID.4 Pro",
    antriebsart: "ELEKTRO",
    leistungKw: 150,
    fahrzeugwert: 44900,
    erstzulassung: "2024-03-15",
    basisJahrespreis: 420,
  },
  {
    fin: "WBA51FJ090CM88210",
    hsn: "0005",
    tsn: "CWD",
    marke: "BMW",
    modell: "320d Touring",
    antriebsart: "DIESEL",
    leistungKw: 140,
    fahrzeugwert: 49500,
    erstzulassung: "2023-06-20",
    basisJahrespreis: 540,
  },
  {
    fin: "VNKKBAC320A219834",
    hsn: "5013",
    tsn: "AOM",
    marke: "Toyota",
    modell: "Yaris Hybrid",
    antriebsart: "HYBRID",
    leistungKw: 85,
    fahrzeugwert: 24800,
    erstzulassung: "2024-01-10",
    basisJahrespreis: 330,
  },
  {
    fin: "WAUZZZF49NA045612",
    hsn: "0588",
    tsn: "BNO",
    marke: "Audi",
    modell: "A4 Avant 40 TFSI",
    antriebsart: "BENZIN",
    leistungKw: 150,
    fahrzeugwert: 46200,
    erstzulassung: "2022-11-04",
    basisJahrespreis: 510,
  },
  {
    fin: "LRW3E7FA4PC773190",
    hsn: "1480",
    tsn: "AAQ",
    marke: "Tesla",
    modell: "Model 3",
    antriebsart: "ELEKTRO",
    leistungKw: 208,
    fahrzeugwert: 42990,
    erstzulassung: "2024-05-02",
    basisJahrespreis: 590,
  },
  {
    fin: "VXKUPHNK6N4189023",
    hsn: "1889",
    tsn: "ABU",
    marke: "Opel",
    modell: "Corsa 1.2",
    antriebsart: "BENZIN",
    leistungKw: 74,
    fahrzeugwert: 19400,
    erstzulassung: "2023-02-18",
    basisJahrespreis: 295,
  },
] as const

export const VORERKRANKUNGEN_OPTIONS: readonly {
  value: string
  label: string
}[] = [
  { value: "herz_kreislauf", label: "Herz-Kreislauf" },
  { value: "stoffwechsel", label: "Stoffwechsel (z. B. Diabetes)" },
  { value: "psychisch", label: "Psychisch" },
  { value: "neurologisch", label: "Neurologisch" },
  { value: "krebs", label: "Krebserkrankung" },
  { value: "sonstige", label: "Sonstige" },
] as const

export const KFZ_DECKUNGEN: readonly {
  value: KfzDeckung
  label: string
  hint: string
}[] = [
  {
    value: "KFZ_HAFTPFLICHT",
    label: "KFZ-Haftpflicht",
    hint: "Gesetzlicher Pflichtschutz (Basis)",
  },
  {
    value: "KFZ_TEILKASKO",
    label: "KFZ-Teilkasko",
    hint: "Inkl. Glas, Diebstahl & Wild (+130 €/Jahr)",
  },
  {
    value: "KFZ_VOLLKASKO",
    label: "KFZ-Vollkasko",
    hint: "Inkl. Eigenschäden & Vandalismus (+260 €/Jahr)",
  },
] as const

export const SF_KLASSEN = [
  "SF0",
  "SF1",
  "SF5",
  "SF10",
  "SF15",
  "SF20",
  "SF25",
] as const

export function getSparteMeta(key: SparteKey): SparteMeta {
  return SPARTEN_META.find((s) => s.key === key) ?? SPARTEN_META[0]
}

export function parseInitialSparte(
  sparteParam: string | null,
  tarifParam: string | null
): SparteKey {
  const raw = (sparteParam ?? tarifParam ?? "").trim().toLowerCase()
  if (raw.includes("pflege")) return "pflegezusatz"
  if (raw.includes("kfz") || raw.includes("auto")) return "KFZ"
  if (raw.includes("hausrat")) return "HAUSRAT"
  if (raw.includes("haftpflicht") || raw.includes("phv")) {
    return "PRIVATHAFTPFLICHT"
  }
  return "zahnzusatz"
}

export function calcAgeFromIso(isoDate: string): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim())
  if (!m) return null
  const birth = new Date(
    Number(m[1]),
    Number(m[2]) - 1,
    Number(m[3])
  )
  const now = new Date()
  if (Number.isNaN(birth.getTime()) || birth > now) return null
  let age = now.getFullYear() - birth.getFullYear()
  const monthDiff = now.getMonth() - birth.getMonth()
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < birth.getDate())) {
    age--
  }
  return age
}

export function calcBmi(heightCm: string, weightKg: string): number | null {
  const h = Number.parseFloat(heightCm.replace(",", "."))
  const w = Number.parseFloat(weightKg.replace(",", "."))
  if (!Number.isFinite(h) || !Number.isFinite(w) || h <= 0 || w <= 0) {
    return null
  }
  const meters = h / 100
  return w / (meters * meters)
}

export interface PreviewCalculationInput {
  sparte: SparteKey
  geburtsdatum: string
  koerpergroesseCm: string
  gewichtKg: string
  raucher: boolean
  vorerkrankungen: string[]
  // Zahnzusatz
  fehlendeZaehneAnzahl: string
  zahnersatzErneuerungsbeduerftig: boolean
  parodontoseBehandlung: boolean
  laufendeBehandlung: boolean
  knirscherschieneVerordnet: boolean
  gewuenschterErstattungssatzProzent: string
  // Pflegezusatz
  schwerbehindertenausweis: boolean
  einschraenkungenAlltag: boolean
  versorgungsart: string
  dynamikAktiv: boolean
  // KFZ
  kfzBasisJahrespreis: number
  kfzDeckung: KfzDeckung
  jahreskilometer: string
  stellplatz: string
  juengsterFahrerGeburtsdatum: string
  sfKlasseHaftpflicht: string
  sfKlasseVollkasko: string
  // Hausrat
  wohnflaecheQm: string
  gebaeudeart: string
  bauartklasse: string
  wohnungslage: string
  sicherheitsstandard: string
  vorschaedenAnzahl: string
  fahrraddiebstahlAktiv: boolean
  fahrraddiebstahlSumme: string
  elementarschaedenAktiv: boolean
  glasbruchAktiv: boolean
  // Privathaftpflicht
  tarifart: string
  vorversichererSchadenfrei: boolean
  vorversicherungGekuendigt: boolean
  vorschadenAnzahl: string
  vorschaedenHoehe: string
  kleintiereVorhanden: boolean
  immobilienbesitz: boolean
}

export interface PreviewCalculationResult {
  basisJahr: number
  dmnZuschlagJahr: number
  gesamtJahr: number
  monatlich: number
}

/**
 * Unverbindliche Client-Vorschau, die Camunda-8-DMN-1-Tabellen näherungsweise spiegelt.
 * Jahres- und Monatsbeitrag aus dem Backend bleiben verbindlich.
 */
export function calculateDmnPreview(
  input: PreviewCalculationInput
): PreviewCalculationResult {
  const alter = calcAgeFromIso(input.geburtsdatum)
  let basis = 0
  let zuschlag = 0

  if (input.sparte === "zahnzusatz") {
    basis = 180
    if (alter != null) {
      if (alter >= 60) zuschlag += 75
      else if (alter >= 40) zuschlag += 35
    }
    if (input.raucher) zuschlag += 30
    const fehlende = Number.parseInt(input.fehlendeZaehneAnzahl || "0", 10) || 0
    if (fehlende === 1) zuschlag += 25
    else if (fehlende >= 2 && fehlende <= 3) zuschlag += 65
    else if (fehlende >= 4) zuschlag += 120
    if (input.zahnersatzErneuerungsbeduerftig) zuschlag += 50
    if (input.parodontoseBehandlung) zuschlag += 60
    if (input.laufendeBehandlung) zuschlag += 45
    if (input.knirscherschieneVerordnet) zuschlag += 15
    if (input.gewuenschterErstattungssatzProzent === "80") zuschlag += 40
    else if (input.gewuenschterErstattungssatzProzent === "90") zuschlag += 85
    else if (input.gewuenschterErstattungssatzProzent === "100") zuschlag += 140
  } else if (input.sparte === "pflegezusatz") {
    basis = 320
    if (alter != null) {
      if (alter >= 70) zuschlag += 240
      else if (alter >= 60) zuschlag += 140
      else if (alter >= 45) zuschlag += 60
    }
    const bmi = calcBmi(input.koerpergroesseCm, input.gewichtKg)
    if (bmi != null) {
      if (bmi < 18.5) zuschlag += 30
      else if (bmi >= 35) zuschlag += 95
      else if (bmi >= 30) zuschlag += 45
    }
    if (input.raucher) zuschlag += 40
    const severe = input.vorerkrankungen.some((k) =>
      ["krebs", "herz_kreislauf", "neurologisch", "psychisch"].includes(k)
    )
    if (severe) zuschlag += 180
    if (input.vorerkrankungen.length === 1) zuschlag += 35
    else if (input.vorerkrankungen.length === 2) zuschlag += 75
    else if (input.vorerkrankungen.length >= 3) zuschlag += 130
    if (input.schwerbehindertenausweis) zuschlag += 90
    if (input.einschraenkungenAlltag) zuschlag += 110
    if (input.versorgungsart === "AMBULANT_UND_STATIONAER") zuschlag += 60
    else if (input.versorgungsart === "AMBULANT_ZU_HAUSE") zuschlag += 25
    if (input.dynamikAktiv) zuschlag += 30
  } else if (input.sparte === "KFZ") {
    basis = input.kfzBasisJahrespreis || 420
    if (input.kfzDeckung === "KFZ_VOLLKASKO") zuschlag += 260
    else if (input.kfzDeckung === "KFZ_TEILKASKO") zuschlag += 130
    const sfVollkasko = /^SF(\d+)$/.exec(input.sfKlasseVollkasko)
    if (input.kfzDeckung === "KFZ_VOLLKASKO" && sfVollkasko) {
      const sfKlasse = Number(sfVollkasko[1])
      if (sfKlasse <= 3) zuschlag += 25
      else if (sfKlasse <= 10) zuschlag += 0
      else if (sfKlasse <= 20) zuschlag -= 10
      else zuschlag -= 20
    }
    const km = Number.parseInt(input.jahreskilometer || "0", 10) || 0
    if (km > 20000) zuschlag += 110
    else if (km > 10000) zuschlag += 45
    if (input.stellplatz === "OEFFENTLICHE_STRASSE") zuschlag += 55
    else if (input.stellplatz === "CARPORT_STELLPLATZ") zuschlag += 30
    const driverAge = calcAgeFromIso(
      input.juengsterFahrerGeburtsdatum || input.geburtsdatum
    )
    if (driverAge != null && driverAge < 23) zuschlag += 180
    if (input.sfKlasseHaftpflicht === "SF0") zuschlag += 220
    else if (["SF10", "SF15", "SF20"].includes(input.sfKlasseHaftpflicht)) {
      zuschlag -= 60
    }
  } else if (input.sparte === "HAUSRAT") {
    basis = 0
    const qm = Number.parseInt(input.wohnflaecheQm || "75", 10) || 75
    if (qm <= 60) zuschlag += 75
    else if (qm <= 100) zuschlag += 110
    else if (qm <= 150) zuschlag += 155
    else zuschlag += 210
    if (input.gebaeudeart === "EINFAMILIENHAUS") zuschlag += 20
    else if (input.gebaeudeart === "REIHENHAUS") zuschlag += 10
    if (input.bauartklasse === "FERTIGHAUS_HOLZ") zuschlag += 30
    else if (input.bauartklasse === "WEICHE_BEDACHUNG") zuschlag += 75
    if (input.wohnungslage === "ERDGESCHOSS_SOUTERRAIN") zuschlag += 25
    if (input.sicherheitsstandard === "EINBRUCHHEMMENDE_TUEREN_FENSTER") {
      zuschlag -= 10
    } else if (input.sicherheitsstandard === "VDS_ALARMANLAGE") {
      zuschlag -= 20
    }
    const vs = Number.parseInt(input.vorschaedenAnzahl || "0", 10) || 0
    if (vs === 1) zuschlag += 25
    else if (vs >= 2) zuschlag += 55
    if (input.fahrraddiebstahlAktiv) {
      const fSum =
        Number.parseFloat(input.fahrraddiebstahlSumme.replace(",", ".")) || 0
      zuschlag += fSum > 2000 ? 50 : 25
    }
    if (input.elementarschaedenAktiv) zuschlag += 45
    if (input.glasbruchAktiv) zuschlag += 20
  } else {
    basis = 0
    zuschlag += input.tarifart === "PAAR_FAMILIE" ? 80 : 55
    if (input.vorversichererSchadenfrei) zuschlag -= 5
    if (input.vorversicherungGekuendigt) zuschlag += 35
    const vs = Number.parseInt(input.vorschadenAnzahl || "0", 10) || 0
    const hoehe =
      Number.parseFloat(input.vorschaedenHoehe.replace(",", ".")) || 0
    if (vs === 1) zuschlag += 15
    else if (vs >= 2) zuschlag += 35
    if (vs >= 1 && hoehe > 2500) zuschlag += 20
    if (input.kleintiereVorhanden) zuschlag += 5
    if (input.immobilienbesitz) zuschlag += 15
  }

  const gesamt = Math.max(24, Math.round((basis + zuschlag) * 100) / 100)
  return {
    basisJahr: basis,
    dmnZuschlagJahr: zuschlag,
    gesamtJahr: gesamt,
    monatlich: Math.round((gesamt / 12) * 100) / 100,
  }
}
