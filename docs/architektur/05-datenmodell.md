# 05 — Datenmodell & ERD (13 Kotlin-Entities)

> **Stand:** Branch `main` (`2ce6a6d`) · **Ziel:** Aufgeteilt in **ein schlankes Übersichts-ERD** (für Folien) plus **zwei Detail-ERDs** und ein **Vererbungs-Mini-Diagramm** (für Obsidian/GitHub), sodass kein Diagramm überladen wirkt.  
> **16:9-Folie (Übersicht):** [PNG](praesentation/05-datenmodell-uebersicht.png) · [SVG](praesentation/05-datenmodell-uebersicht.svg) · [PUML](praesentation/05-datenmodell-uebersicht.puml) · **Navigation:** [← Deployment](04-deployment.md) · [Übersicht](README.md)

---

## 1. Konzeptionelles Gesamt-ERD (nur Schlüssel & Kardinalitäten)

Alle **12 physischen H2-Tabellen** auf einen Blick (`Person` ist eine `@MappedSuperclass` ohne eigene Tabelle — siehe Abschnitt 4).

```mermaid
erDiagram
    MITARBEITER ||--o{ KUNDE : "betreut"
    MITARBEITER |o--o| VERSICHERUNGSSPARTE : "verantwortet"
    VERSICHERUNGSSPARTE ||--o{ TARIF : "gruppiert"
    KUNDE ||--o{ VERTRAG : "besitzt"
    TARIF |o--o{ VERTRAG : "definiert"

    VERTRAG ||--o| GESUNDHEITSDATEN : "offen"
    VERTRAG ||--o| ZAHNZUSATZ_DETAILS : "hat"
    VERTRAG ||--o| PFLEGEZUSATZ_DETAILS : "hat"
    VERTRAG ||--o| HAUSRAT_DETAILS : "hat"
    VERTRAG ||--o| PRIVATHAFTPFLICHT_DETAILS : "hat"
    VERTRAG ||--o| KFZ_VERSICHERUNG_DETAILS : "hat"
    FAHRZEUG ||--o{ KFZ_VERSICHERUNG_DETAILS : "referenziert"

    MITARBEITER {
        bigint id PK
        bigint vertragssparte_id FK
    }
    VERSICHERUNGSSPARTE {
        bigint id PK
        varchar name
    }
    TARIF {
        bigint id PK
        bigint versicherungssparte_id FK
    }
    KUNDE {
        varchar kundennummer PK
        bigint vertriebsmitarbeiter_id FK
    }
    VERTRAG {
        bigint id PK
        varchar kundennummer_id FK
        bigint tarif_id FK
    }
    GESUNDHEITSDATEN {
        bigint id PK
        bigint vertrag_id FK
    }
    ZAHNZUSATZ_DETAILS {
        bigint id PK
        bigint vertrag_id FK
    }
    PFLEGEZUSATZ_DETAILS {
        bigint id PK
        bigint vertrag_id FK
    }
    HAUSRAT_DETAILS {
        bigint id PK
        bigint vertrag_id FK
    }
    PRIVATHAFTPFLICHT_DETAILS {
        bigint id PK
        bigint vertrag_id FK
    }
    KFZ_VERSICHERUNG_DETAILS {
        bigint id PK
        bigint vertrag_id FK
        varchar fahrzeug_fin FK
    }
    FAHRZEUG {
        varchar fin PK
    }
```

---

## 2. Teil-ERD A — Stammdaten & Vertragskern

Nur die fachlich zentralen Attribute (maximal 8 pro Entität). Die 11 Prüf-/Bonitäts-Felder in `VERTRAG` stehen unten im aufklappbaren Callout.

```mermaid
erDiagram
    MITARBEITER ||--o{ KUNDE : "betreut"
    MITARBEITER |o--o| VERSICHERUNGSSPARTE : "verantwortet"
    VERSICHERUNGSSPARTE ||--o{ TARIF : "gruppiert"
    KUNDE ||--o{ VERTRAG : "besitzt"
    TARIF |o--o{ VERTRAG : "definiert"

    MITARBEITER {
        bigint id PK
        varchar vorname
        varchar nachname
        varchar email
        bigint vertragssparte_id FK,UK
    }
    VERSICHERUNGSSPARTE {
        bigint id PK
        varchar name
        boolean genehmigungspflichtig
        boolean gesundheitspruefung_erforderlich
    }
    TARIF {
        bigint id PK
        varchar tarif_name
        varchar tarifvariante
        decimal basis_jahrespraemie
        decimal deckungssumme
        bigint versicherungssparte_id FK
    }
    KUNDE {
        varchar kundennummer PK
        varchar vorname
        varchar nachname
        varchar email
        varchar geburtsdatum
        int bonitaets_score
        boolean loeschvermerk
        bigint vertriebsmitarbeiter_id FK
    }
    VERTRAG {
        bigint id PK
        enum status
        varchar sparte_key
        decimal berechnete_jahrespraemie
        boolean treuerabatt_angewendet
        bigint process_instance_key
        varchar kundennummer_id FK
        bigint tarif_id FK
    }
```

---

## 3. Teil-ERD B — Vertrag, 6 Fach-Details & Fahrzeug

```mermaid
erDiagram
    VERTRAG ||--o| GESUNDHEITSDATEN : "noch nicht im Online-Flow"
    VERTRAG ||--o| ZAHNZUSATZ_DETAILS : "hat"
    VERTRAG ||--o| PFLEGEZUSATZ_DETAILS : "hat"
    VERTRAG ||--o| HAUSRAT_DETAILS : "hat"
    VERTRAG ||--o| PRIVATHAFTPFLICHT_DETAILS : "hat"
    VERTRAG ||--o| KFZ_VERSICHERUNG_DETAILS : "hat"
    FAHRZEUG ||--o{ KFZ_VERSICHERUNG_DETAILS : "referenziert"

    VERTRAG {
        bigint id PK
        enum status
        varchar sparte_key
    }
    GESUNDHEITSDATEN {
        bigint id PK
        int koerpergroesse_cm
        double gewicht_kg
        boolean raucher
        boolean vorerkrankungen
        bigint vertrag_id FK,UK
    }
    ZAHNZUSATZ_DETAILS {
        bigint id PK
        int fehlende_zaehne_anzahl
        boolean zahnersatz_erneuerungsbeduerftig
        boolean angeratene_behandlungen
        varchar gewuenschter_erstattungssatz_prozent
        bigint vertrag_id FK,UK
    }
    PFLEGEZUSATZ_DETAILS {
        bigint id PK
        enum pflegegrad_status
        enum versorgungsart
        decimal gewuenschte_monatsrente
        boolean dynamik_aktiv
        bigint vertrag_id FK,UK
    }
    HAUSRAT_DETAILS {
        bigint id PK
        int wohnflaeche_qm
        enum gebaeudeart
        enum bauartklasse
        boolean fahrraddiebstahl_aktiv
        bigint vertrag_id FK,UK
    }
    PRIVATHAFTPFLICHT_DETAILS {
        bigint id PK
        enum tarifart
        boolean vorversicherung_schadenfrei
        int vorschaden_anzahl
        boolean immobilienbesitz
        bigint vertrag_id FK,UK
    }
    KFZ_VERSICHERUNG_DETAILS {
        bigint id PK
        enum tarifvariante
        int jahreskilometer
        enum stellplatz
        varchar sf_klasse_haftpflicht
        varchar fahrzeug_fin FK
    }
    FAHRZEUG {
        varchar fin PK
        varchar marke
        varchar modell
        enum antriebsart
        decimal basis_jahrespreis
    }
```

---

## 4. Vererbung (`@MappedSuperclass Person`)

```mermaid
classDiagram
    class Person {
        <<abstract / MappedSuperclass>>
        +String vorname
        +String nachname
        +String email
    }
    class Kunde {
        +String kundennummer
    }
    class Mitarbeiter {
        +Long id
    }
    Person <|-- Kunde
    Person <|-- Mitarbeiter
```

---

## 5. Offene Persistierungs- & Aufräumpunkte (Ehrliche Projekttransparenz)

| Bereich | Datei / Entity | Befund | Empfohlenes Upgrade |
| :--- | :--- | :--- | :--- |
| **Allgemeine Gesundheitsdaten** | `Gesundheitsdaten.kt` | Entity/Service existieren, werden im Online-Flow aber noch nicht in H2 persistiert (nur Zeebe-Variablen). 3 Felder fehlen. | Synchron beim Antrag-Start speichern + 3 Felder ergänzen. |
| **Antragsfelder ohne Spalte** | `AntragRequest` vs. `Kunde`/`Vertrag` | `telefonnummer`, `versicherungsbeginn`, `selbstbeteiligung` nur im Prozess, nicht in H2. | Spalten an `Kunde` bzw. `Vertrag` ergänzen. |
| **Adresse & Datumstyp** | `Kunde.kt` | Doppelte Speicherung (`anschrift` + Einzelspalten); `geburtsdatum` als `String?`. | Auf Einzelspalten & `LocalDate?` vereinheitlichen. |
| **ID-Strategie & Naming** | `KfzVersicherungsDetails.kt` | `IDENTITY` statt `primary_sequence`; `vertrag_id` ohne `unique = true`; Feld `juengsterFahrer_Date`. | Auf `primary_sequence`, `unique = true` & camelCase angleichen. |
| **Freie KFZ-FIN** | `AntragRestController.kt` | Freie FIN außerhalb der 6 Demo-Fahrzeuge legt kein `Fahrzeug` an → Detail-Speicherung entfällt. | Auswahl beschränken oder validiert anlegen. |
| **Altes Diagramm** | `backend/StaticStructure.puml` | Zeigt veraltetes 5-Klassen-Modell (`AKTIV`, `1:1`). | Durch diese Datei ablösen. |

> [!info]- Vollständige physische Attributliste aller 13 Entities (aufklappen)
> - **`Person` (`@MappedSuperclass`):** `vorname`, `nachname`, `email`
> - **`Mitarbeiter`:** `id` (PK, `primary_sequence`), `vertragssparte_id` (FK, UK) + `Person`
> - **`Kunde`:** `kundennummer` (PK, String), `geburtsdatum` (String), `anschrift`, `strasse`, `hausnummer`, `plz` (15), `ort`, `loeschvermerk`, `bonitaets_score`, `berufsgruppe`, `iban` (34), `vertriebsmitarbeiter_id` (FK, NOT NULL) + `Person`
> - **`Versicherungssparte`:** `id` (PK), `name`, `genehmigungspflichtig`, `gesundheitspruefung_erforderlich`
> - **`Tarif`:** `id` (PK), `tarif_name`, `tarifvariante`, `grundpraemie_monatlich` (12,2), `basis_jahrespraemie` (12,2), `deckungssumme` (14,2), `beschreibung` (1000), `versicherungssparte_id` (FK)
> - **`Vertrag`:** `id` (PK), `status` (`IN_PRUEFUNG` | `AKTIVIERT` | `ABGELEHNT` | `DEAKTIVIERT`), `sparte_key` (40), `basis_jahrespraemie` (12,2), `dmn_zuschlag_jahr_euro` (12,2), `berechnete_jahrespraemie` (`BigDecimal`), `treuerabatt_angewendet` (NOT NULL DEFAULT false), `aktiviert_am_epoch_ms`, `zahlungsweise`, `process_instance_key`, `schufa_bonitaets_score`, `schufa_dokument_name`, `schufa_ausstellungsdatum`, `schufa_negativmerkmale`, `schufa_korrektur_hinweis` (1000), `bonitaet_abweichung_hinweis` (1000), `ablehnungsgrund` (1000), `kuendigungsgrund` (1000), `pruefnotiz` (1000), `kundennummer_id` (FK, NOT NULL), `tarif_id` (FK)
> - **`Gesundheitsdaten`:** `id` (PK), `koerpergroesse_cm`, `gewicht_kg`, `raucher`, `vorerkrankungen`, `vorerkrankungen_details` (1000), `risikozuschlag_prozent` (6,2), `vertrag_id` (FK, UK)
> - **`ZahnzusatzDetails`:** `id` (PK), `fehlende_zaehne_anzahl`, `vorhandener_zahnersatz_anzahl`, `zahnersatz_erneuerungsbeduerftig`, `angeratene_behandlungen`, `angeratene_behandlungen_details` (2000), `zahnfehlstellungen_vorhanden`, `kieferorthopaedie_geplant`, `laufende_behandlung`, `gewuenschter_erstattungssatz_prozent` (3), `knirscherschiene_verordnet`, `parodontose_behandlung`, `vertrag_id` (FK, UK)
> - **`PflegezusatzDetails`:** `id` (PK), `pflegegrad_status`, `einschraenkungen_alltag`, `einschraenkungen_details` (1000), `schwerbehindertenausweis`, `frueherer_antrag_abgelehnt`, `vorversicherung_pflege_vorhanden`, `versorgungsart`, `gewuenschte_monatsrente` (12,2), `gewuenschter_tagessatz` (12,2), `dynamik_aktiv`, `vertrag_id` (FK, UK)
> - **`HausratDetails`:** `id` (PK), `wohnflaeche_qm`, `gebaeudeart`, `bauartklasse`, `wohnungslage`, `sicherheitsstandard`, `vorschaden_anzahl`, `vorschaden_art`, `fahrraddiebstahl_aktiv`, `fahrraddiebstahl_summe` (12,2), `elementarschaeden_aktiv`, `glasbruch_aktiv`, `vertrag_id` (FK, UK)
> - **`PrivathaftpflichtDetails`:** `id` (PK), `tarifart`, `vorversicherung_schadenfrei`, `vorversicherung_gekuendigt`, `vorschaden_anzahl`, `vorschaden_hoehe` (12,2), `kleintiere_vorhanden`, `ehrenamt_aktiv`, `immobilienbesitz`, `vertrag_id` (FK, UK)
> - **`KfzVersicherungDetails`:** `id` (PK, IDENTITY), `fahrzeug_fin` (FK, NOT NULL), `vertrag_id` (FK), `tarifvariante`, `kennzeichen` (30), `hsn` (20), `tsn` (20), `jahreskilometer`, `stellplatz`, `juengster_fahrer_date`, `sf_klasse_haftpflicht` (20), `sf_klasse_vollkasko` (20)
> - **`Fahrzeug`:** `fin` (PK, 50), `basis_jahrespreis` (10,2, NOT NULL), `marke`, `modell`, `antriebsart`, `leistung_kw`, `fahrzeugwert` (12,2), `erstzulassung`, `hsn` (20), `tsn` (20)
