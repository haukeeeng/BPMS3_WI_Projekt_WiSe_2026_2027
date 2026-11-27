# Design System: Secure4You AG auf CBS Design System v2.0.1

## Überblick und Quelle

Das Kundenportal `secure4you-portal` nutzt das **CBS Design System v2.0.1** (lokale Token-Kopie unter `frontend/styles/cbs-design/`, Version in `CBS-DESIGN-VERSION`) als verbindliche visuelle Grundlage. **Secure4You AG** bleibt als Produktname, Wort-Bild-Marke und Versicherungsdomäne erhalten.

Normative Reihenfolge im CSS:
1. `frontend/styles/cbs-design/tokens/*.css` (per `@import ... layer(base)` in `app/globals.css`, ohne Google-Fonts-CDN-Import)
2. `app/globals.css` bildet die bestehenden semantischen Portal-Variablen und shadcn/Tailwind-Rollen ausschließlich auf CBS-Rollen-Tokens (`--surface-*`, `--text-*`, `--border-*`, `--accent-*`, `--status-*`, `--tile-*`) ab. Keine hartcodierten Farbwerte oder direkten `--cbs-*`-Referenzen im App-CSS.

## Routen und Oberflächen

| Route | Zweck | Status |
| --- | --- | --- |
| `/` Startseite | 7/5-Hero, Faktenleiste als Haarlinien-`<dl>`, Sparten-Liste ohne Kartenraster, nummerierte Ablaufspalten, tiefes Abschlussband | Aktiv (öffentlich) |
| `/antrag` | Dreistufiger Antrags-Wizard mit Camunda-Formular-Slots und Begleitschein | Aktiv (Clerk-geschützt) |
| `/status` | Prozess-Tracker (angelehnt an CBS `StatusTimeline`), Ereignisprotokoll und 14-Tage-Widerruf | Aktiv (Clerk-geschützt) |
| `/dashboard` | Pausierter interner Prototyp, nur über dezenten Footer-Verweis erreichbar | Pausiert |

## Farben und Disziplin

- **Grundfläche und Text:** `--surface-page`, `--surface-card`, `--surface-sunken`, `--text-strong`, `--text-muted`, `--border-subtle`.
- **Marken-Akzent:** `--accent-primary` (Tanne) für Hauptaktionen und erledigte Stationen, `--accent-secondary` (Lagoon) für Akzente auf dunkler Shell, `--tile-deep-bg` für Header, Abschlussband und Footer.
- **Einzelne Spot-Farbe:** `--accent-spot` (`Button` `variant="spot"`) wird höchstens einmal pro Bildschirmansicht für die wichtigste Kundenaktion eingesetzt (auf `/` für „Antrag starten“, auf `/antrag` im dritten Schritt für „Antrag absenden“).
- **Markenverlauf:** `--brand-gradient` mit `border-box` nur als 3-px-Abschlusslinie in Header, Footer und Abschlussband sowie als Fortschrittslinie im Status-Tracker. Keine Gradient-Texte, keine Deko-Blobs.
- **Risiko-Ampel:** Abgebildet auf `--status-success*`, `--status-warning*` und `--status-danger*` mit Textkontrast von mindestens 4,5:1 und Kombination aus Farb-Punkt plus Textlabel.

## Typografie und Schriften

Selbst gehostet über `@fontsource`-Pakete in `app/layout.tsx` (kein externer Google-Fonts-Zugriff beim Build oder zur Laufzeit):
- **UI und Überschriften:** `@fontsource-variable/hanken-grotesk` (`--font-sans`, `--font-display`). Überschriften fett (700/800) mit engem Tracking (`--ls-heading` bzw. `--ls-display`).
- **Einzelne Akzent-Phrase:** `@fontsource/eb-garamond` (`--font-serif`, `.font-accent-serif`), maximal eine kursive Phrase in der Hero-Überschrift.
- **Metadaten und IDs:** `@fontsource-variable/jetbrains-mono` (`--font-mono`) für Vorgangsnummern, Formular-Keys, Eyebrows (`01 ...`) und Zeitstempel mit `tabular-nums`.
- **Keine KI-Typografie:** Keine Geviertstriche, keine abgesetzten Gedankenstriche, keine Pfeilzeichen im Fließtext (stattdessen Lucide-Icons), keine Ellipsen-Sonderzeichen und keine Mittelpunkte als Trenner.

## Radien, Struktur und Barrierefreiheit

- **Radienleiter:** Kapsel (`999px`) für Buttons, Status-Badges und Auswahl-Pills; `12px` (`--radius-md`) für Eingabe-Slots und Navigations-Kacheln; `18px` (`--radius-lg`) für Hauptkacheln; `28px` (`--radius-xl`) ausschließlich für große Marketing-Bänder.
- **Struktur:** Haarlinien vor Karten, keine verschachtelte Karte-in-Karte-Darstellung, asymmetrische Raster (7/5, 5/7, 8/4) und Container Queries (`.cbs-cq`) an Formular-Slots.
- **WCAG 2.2 AA:** Touch-Ziele mindestens `44 x 44 px` unter `64em`, sichtbarer `:focus-visible`-Ring über `--focus-ring`, Skip-Link im Header, deaktivierte Buttons ohne Opacity-Verlust, `prefers-reduced-motion` berücksichtigt.

## Ausbauphasen

- **Phase 1 (abgeschlossen):** CBS-Tokens, selbst gehostete Schriften, Radien- und Farbdisziplin, strukturelle Bereinigung von `/`, `/antrag`, `/status` und Shell inkl. Clerk-Modals.
- **Phase 2 (abgeschlossen):** Dark Mode über `data-theme` und `localStorage['cbs-theme']`, No-Flash-Init-Skript im `<head>`, zweistufiger `ThemeToggle` (`44 x 44 px`) im Header, `Farbschema`-Select (`System`, `Hell`, `Dunkel`) im Footer sowie synchrone Clerk-`appearance`- und Sonner-Themes.
- **Phase 3 (geplant):** Zweisprachige Oberfläche (Deutsch und Englisch) aus Message-Katalogen.
