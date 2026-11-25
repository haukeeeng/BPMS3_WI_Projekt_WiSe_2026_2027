---
name: Secure4You AG – Versicherungs- und Self-Service-Portal
colors:
  paper: "oklch(0.984 0.004 247)"
  surface: "oklch(1 0 0)"
  ink: "oklch(0.235 0.04 257)"
  navy-shell: "oklch(0.255 0.05 258)"
  navy-raised: "oklch(0.32 0.055 258)"
  slate: "oklch(0.46 0.025 257)"
  slate-on-navy: "oklch(0.8 0.02 257)"
  line: "oklch(0.905 0.01 257)"
  line-strong: "oklch(0.86 0.014 257)"
  tint: "oklch(0.958 0.008 257)"
  emerald: "oklch(0.52 0.11 166)"
  emerald-deep: "oklch(0.44 0.095 166)"
  emerald-bright: "oklch(0.8 0.13 166)"
  emerald-tint: "oklch(0.956 0.03 166)"
  risk-green: "oklch(0.5 0.12 150)"
  risk-green-tint: "oklch(0.955 0.04 150)"
  risk-amber: "oklch(0.47 0.1 65)"
  risk-amber-dot: "oklch(0.76 0.15 75)"
  risk-amber-tint: "oklch(0.965 0.05 85)"
  risk-red: "oklch(0.52 0.18 27)"
  risk-red-tint: "oklch(0.955 0.03 27)"
typography:
  display:
    fontFamily: "Newsreader, Georgia, serif"
    fontSize: "clamp(2.5rem, 5.2vw, 4.5rem)"
    fontWeight: 500
    lineHeight: 1.04
    letterSpacing: "-0.025em"
    fontVariation: "'opsz' 72"
  headline:
    fontFamily: "Newsreader, Georgia, serif"
    fontSize: "clamp(1.875rem, 3vw, 2.625rem)"
    fontWeight: 500
    lineHeight: 1.12
    letterSpacing: "-0.02em"
  title:
    fontFamily: "Instrument Sans, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 600
    lineHeight: 1.35
    letterSpacing: "-0.01em"
  body:
    fontFamily: "Instrument Sans, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "Instrument Sans, system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 500
    lineHeight: 1.3
  reference:
    fontFamily: "IBM Plex Mono, ui-monospace, monospace"
    fontSize: "0.8125rem"
    fontWeight: 500
    letterSpacing: "0.01em"
    fontFeature: "'tnum' 1"
rounded:
  sm: "5px"
  md: "6.5px"
  lg: "8px"
  xl: "11px"
  full: "9999px"
spacing:
  "1": "4px"
  "2": "8px"
  "3": "12px"
  "4": "16px"
  "6": "24px"
  "8": "32px"
  "12": "48px"
  "16": "64px"
  "24": "96px"
components:
  button-primary:
    backgroundColor: "{colors.emerald}"
    textColor: "{colors.surface}"
    rounded: "{rounded.lg}"
    height: "36px"
  button-primary-hover:
    backgroundColor: "{colors.emerald-deep}"
  button-primary-lg:
    backgroundColor: "{colors.emerald}"
    textColor: "{colors.surface}"
    rounded: "{rounded.lg}"
    height: "44px"
  button-outline:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    height: "36px"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.xl}"
    padding: "24px"
  nav-shell:
    backgroundColor: "{colors.navy-shell}"
    textColor: "{colors.slate-on-navy}"
    height: "64px"
  form-slot:
    backgroundColor: "{colors.tint}"
    textColor: "{colors.slate}"
    rounded: "{rounded.xl}"
    padding: "24px"
---

# Design System: Secure4You AG

## Overview

**Creative North Star: „Der Versicherungsschein“.** Ein gutes deutsches Policendokument ist ruhig, exakt und lässt keine Frage offen: jede Angabe hat ihre Zeile, jede Zahl ihre Spalte, die Vorgangsnummer ist die Identität des Falls. Genau diese Haltung trägt das Portal ins Digitale. Vertrauen entsteht durch Präzision und Klarheit, nicht durch Dekoration.

Stimmung: ruhig, exakt, zugewandt. Die Navy-Shell gibt Halt, Smaragd markiert ausschließlich *Handlung und Fortschritt* (Primärbutton, aktiver Schritt, erledigte Phase, Fokus). Großzügiger Weißraum auf Papierweiß, dünne Haarlinien statt schwerer Boxen.

**Modi pro Oberfläche**

| Route | Modus | Konsequenz |
| --- | --- | --- |
| `/` Startseite | Persuade | Serifen-Headlines, ein klarer Weg zu `/antrag`, echte Produkt-UI als Bild |
| `/antrag` | Operate | Standard-Controls, Schrittführung, Formular-Slots für Camunda |
| `/status` | Operate | Ein Tracker, eine Wahrheit: wo steht mein Antrag? |
| `/dashboard` | Operate | Dichte, scannbare Tabelle, Ampel nur wo sie Bedeutung trägt *(pausierter Prototyp · nicht in der Kunden-Navigation, nur als dezente Footer-Referenz für Feedback-Gespräche)* |

**Anti-Referenzen:** generische SaaS-Landingpage (Gradient-Blob, drei gleiche Icon-Karten), Versicherungs-Klischees (Regenschirm, Familie am Strand, Schutzschild-Glanz), Violett, Glasmorphismus, Eyebrow-Labels über Headlines, erfundene Kundenzahlen oder Testimonials.

## Colors

Alle Werte in OKLCH, normative Quelle ist `app/globals.css`.

### Primary
- **Präzisions-Smaragd** (`oklch(0.52 0.11 166)`): Primärbutton, aktiver Wizard-Schritt, erledigte Tracker-Phase, Fokusring, Textlinks. Nie als Flächenfarbe für Deko.
- **Tiefer Smaragd** (`oklch(0.44 0.095 166)`): Hover/Pressed des Primärbuttons.
- **Heller Smaragd** (`oklch(0.8 0.13 166)`): Akzent *auf Navy* (aktiver Nav-Strich, Markenzeichen).
- **Smaragd-Hauch** (`oklch(0.956 0.03 166)`): Auswahlzustand (gewählte Sparte), Textselektion.

### Neutral
- **Policen-Navy** (`oklch(0.255 0.05 258)`): App-Shell (Top-Navigation), Abschlussband der Startseite, Footer.
- **Tinten-Navy** (`oklch(0.235 0.04 257)`): Fließtext und Headlines auf Papier.
- **Schiefer** (`oklch(0.46 0.025 257)`): Sekundärtext, Labels, Tabellenköpfe (≥ 6:1 auf Papier).
- **Papierweiß** (`oklch(0.984 0.004 247)`): Seitengrund.
- **Fläche** (`oklch(1 0 0)`): Karten, Tabellen, Popover.
- **Haarlinie** (`oklch(0.905 0.01 257)`) / **Linie stark** (`oklch(0.86 0.014 257)`): Trenner, Kartenrahmen, Input-Rahmen.

### Status (Risiko-Ampel)
- **Grün** `oklch(0.5 0.12 150)` auf `oklch(0.955 0.04 150)`
- **Gelb** Text `oklch(0.47 0.1 65)`, Punkt `oklch(0.76 0.15 75)`, Grund `oklch(0.965 0.05 85)`
- **Rot** `oklch(0.52 0.18 27)` auf `oklch(0.955 0.03 27)`

### Named Rules
- **Smaragd heißt „weiter“.** Smaragd erscheint nur dort, wo der Nutzer handelt oder Fortschritt sieht. Ist etwas Smaragd und nicht klickbar, muss es eine erledigte Phase sein.
- **Ampel nie allein.** Jede Risikofarbe trägt zusätzlich ein Wort (Grün/Gelb/Rot) und eine Form (Punkt). Farbe ist nie der einzige Träger einer Information.
- **Kein Grau auf Farbe.** Sekundärtext auf Navy ist `slate-on-navy`, nie neutrales Grau.

## Typography

- **Display/Headline:** *Newsreader* (variable, optische Größen) – die Stimme des Dokuments, nur für Seitentitel (h1) und Abschnitts-Headlines (h2).
- **UI & Fließtext:** *Instrument Sans* – präzise Grotesk für alles Bedienbare.
- **Referenzen:** *IBM Plex Mono* – ausschließlich für Vorgangs-/Policennummern, Formular-Keys und Zeitstempel (Daten, kein Kostüm).

### Hierarchy
- **Display** (500, `clamp(2.5rem, 5.2vw, 4.5rem)`, 1.04): Hero-Headline der Startseite.
- **Headline** (500, `clamp(1.875rem, 3vw, 2.625rem)`, 1.12): h1 der App-Seiten, h2 der Startseite.
- **Title** (600, 1.125rem, 1.35): Karten- und Bereichstitel.
- **Body** (400, 1rem, 1.6): Fließtext, max. 65ch.
- **Label** (500, 0.8125rem): Formular-Labels, Tabellenköpfe, Meta.

### Named Rules
- **Tabellarische Ziffern überall, wo Zahlen verglichen werden** (`font-variant-numeric: tabular-nums`).
- **Kein Eyebrow.** Keine Kicker-Labels über Headlines; die Headline trägt sich selbst.
- **Tracking nie unter -0.03em.**

## Layout

- Container: `max-width: 1200px`, Seitenrand 20px (mobil) / 32px (≥ 768px). Linke und rechte Kante sind immer gleich.
- 12-Spalten-Raster auf Desktop; App-Seiten nutzen 8/4- oder 3/9-Aufteilungen.
- Vertikaler Rhythmus: Abschnitte auf der Startseite 96px (mobil 64px) Abstand; innerhalb von App-Seiten 32–48px.
- Mehr Raum über einer Headline als darunter.
- Breakpoints: 640 / 768 / 1024 / 1280 (Tailwind-Standard).

## Elevation & Depth

Überwiegend flach mit Haarlinien. Elevation wird *einmal* deklariert: entweder Linie oder Schatten, nie beides breit.

### Shadow Vocabulary
- **Ruhend** (`0 1px 2px oklch(0.235 0.04 257 / 0.06)`): Karten auf Papier (mit 1px-Linie).
- **Angehoben** (`0 8px 24px -8px oklch(0.235 0.04 257 / 0.18)`): Hover einer verlinkten Karte, Popover, Produktvorschau im Hero.

## Shapes

- Controls (Buttons, Inputs, Tabs): 8px.
- Karten, Formular-Slots: 11px.
- Pills nur für kleine Status-Badges (Ampel, Phase).
- Keine einseitigen Farbbalken an Boxen; Zustände über volle Rahmen, Tönung oder führendes Icon.

## Components

### Buttons
- **Primär** (Smaragd, weiße Schrift, 36px / groß 44px): genau eine Hauptaktion pro Bereich.
- **Outline** (weiße Fläche, Linie stark, Tinten-Navy): Sekundäraktion.
- **Inverse** (transparent, weiße Linie 25 %): Sekundäraktion auf Navy.
- Druckfeedback: `scale(0.97)` in 150ms `cubic-bezier(0.23, 1, 0.32, 1)`; Hover nur Farbe.

### Top-Navigation
Navy-Shell, 64px. Markenzeichen links, drei Kundenbereiche (Start, Antrag starten, Live-Status), aktiver Bereich mit 2px hellem Smaragd-Strich unten. Rechts der `Kundenbereich`-Platzhalter (ohne Mitarbeiter-Rollen) als Vorbereitung für die Kunden-Anmeldung. Mobil: Menü-Button öffnet ein Sheet.

### Formular-Slot (Camunda-Platzhalter)
Getönte Fläche mit gestrichelter Linie, Titel, Formular-Key in Mono und Skelett-Zeilen für die erwarteten Felder. Signalisiert ehrlich „hier wird das fachliche Formular eingehängt“.

### Status-Tracker
Horizontale Phasenleiste (mobil vertikal): Eingegangen → Risiko-Prüfung → Genehmigung → Aktiviert. Erledigt = Smaragd mit Haken, aktuell = Smaragd-Ring, offen = Linie. Fortschrittslinie animiert per `transform` (unterbrechbar), darunter ein Zeitstempel-Verlauf.

### Risiko-Badge
Pill mit Punkt + Wort, Farbpaar aus der Status-Palette.

### Toasts (Sonner)
Unten rechts, weiße Fläche, 1px Linie, Sonner-Standard-Timing (400ms `ease`). Für Rückmeldungen auf noch nicht angebundene Aktionen und Rollenwechsel.

## Motion

- Easing: `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)`, `--ease-in-out: cubic-bezier(0.77, 0, 0.175, 1)`.
- **Ein Moment pro Seite:** Startseite = Hero-Eintritt (einmalig, gestaffelt 0/70/140ms, 700ms); Status = Fortschrittslinie zeichnet sich; sonst nur Feedback.
- Hover-Bewegung nur hinter `@media (hover: hover) and (pointer: fine)`; verlinkte Karten heben sich 2px.
- Keine Scroll-Fade-ins, kein Parallax, keine Animation auf Tastaturaktionen.
- `prefers-reduced-motion`: Bewegung entfällt, Opazitätswechsel bleiben.

## Do's and Don'ts

**Do**
- Beispieldaten ehrlich als „Beispieldaten“ kennzeichnen, bis Camunda-8-Daten angebunden sind.
- Vorgangsnummern immer in Mono und vollständig zeigen.
- Fokusringe, Selektion, Scrollbars und Caret aus der Palette einfärben.

**Don't**
- Keine erfundenen Kennzahlen, Kunden oder Bewertungen auf der Startseite.
- Keine Gradient-Texte, Glas-Effekte, Violett oder Eyebrow-Labels.
- Keine identischen Icon-Karten als Seitenstruktur.
