# Architektur- & Datenmodell-Übersicht — Secure4You AG

> **Stand:** Branch `main` (`2ce6a6d`) · **Ziel:** Saubere, sofort erfassbare Ansichten für **Obsidian / GitHub** (Mermaid) sowie **16:9-PowerPoint-Folien** (`praesentation/`, SVG & `1920 × 1080` PNG, weißer Hintergrund, klassische C4-Farben).  
> **Roter Faden:** [User Stories & Konzept](../USER_STORIES_UND_KONZEPT.md)

---

## Ansichten & empfohlene Folien-Reihenfolge

| Nr. | Ansicht | Obsidian / GitHub (Mermaid) | Folien-Export (16:9) | Zielgruppe / Aussage in 5 Sekunden |
| :---: | :--- | :--- | :--- | :--- |
| **01** | **C4 Level 1 — Systemkontext** | [01-c4-kontext.md](01-c4-kontext.md) | [PNG](praesentation/01-c4-kontext.png) · [SVG](praesentation/01-c4-kontext.svg) · [PUML](praesentation/01-c4-kontext.puml) | Wer nutzt Secure4You und welche externen Systeme hängen dran? |
| **02** | **C4 Level 2 — Container** | [02-c4-container.md](02-c4-container.md) | [PNG](praesentation/02-c4-container.png) · [SVG](praesentation/02-c4-container.svg) · [PUML](praesentation/02-c4-container.puml) | Wie arbeiten Portal, Backend, H2, Camunda 8.10 und Mailpit zusammen? |
| **03** | **C4 Level 3 — Backend-Komponenten** | [03-c4-komponenten-backend.md](03-c4-komponenten-backend.md) | [PNG](praesentation/03-c4-komponenten-backend.png) · [SVG](praesentation/03-c4-komponenten-backend.svg) · [PUML](praesentation/03-c4-komponenten-backend.puml) | Wie ist das Spring-Boot-/Kotlin-Backend intern geschichtet? |
| **04** | **UML Deployment** | [04-deployment.md](04-deployment.md) | [PNG](praesentation/04-uml-deployment.png) · [SVG](praesentation/04-uml-deployment.svg) · [PUML](praesentation/04-uml-deployment.puml) | Wo läuft was (Browser, Host, Docker-Container, Ports, Protokolle)? |
| **05** | **Datenmodell / ERD** | [05-datenmodell.md](05-datenmodell.md) | [PNG](praesentation/05-datenmodell-uebersicht.png) · [SVG](praesentation/05-datenmodell-uebersicht.svg) · [PUML](praesentation/05-datenmodell-uebersicht.puml) | Wie sind die 13 Kotlin-Entities (Stammdaten, Vertrag, 5 Sparten) verknüpft? |

---

## C4-Farblegende

| Farbe | Hex | Bedeutung |
| :--- | :---: | :--- |
| Dunkelblau | `#08427B` | **Person** (Akteur) |
| Mittelblau | `#1168BD` | **Software System** (Secure4You AG) |
| Hellblau | `#438DD5` | **Container** (deploybare Anwendung / Datenbank) |
| Eisblau | `#85BBF0` | **Component** (internes Backend-Modul) |
| Grau | `#999999` | **External System** (Clerk, Mailpit / E-Mail) |
| Hellgrau gestrichelt | `#E2E8F0` | **Optional / inaktiv** (`connectors`, aktuell ungenutzt) |

> [!tip] Tipp für PowerPoint
> Alle `*.png` unter `praesentation/` sind exakt auf **1920 × 1080 px (16:9)** mit weißem Hintergrund exportiert und können ohne Zuschneiden direkt als Vollbild-Folie eingesetzt werden. Für verlustfreie Skalierung stehen zusätzlich alle `*.svg`-Dateien bereit.
