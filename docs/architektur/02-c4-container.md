# 02 — C4 Level 2: Container-Architektur

> **Kernaussage:** Ein einziges Kundenportal (`Next.js`), ein zentrales Fach-Backend (`Spring Boot`), eine eingebettete Datenbank (`H2`) und **Camunda 8.10** als Prozess- und Entscheidungs-Engine.  
> **16:9-Folie:** [PNG](praesentation/02-c4-container.png) · [SVG](praesentation/02-c4-container.svg) · [PUML](praesentation/02-c4-container.puml) · **Navigation:** [← Kontext](01-c4-kontext.md) · [Übersicht](README.md) · [Komponenten →](03-c4-komponenten-backend.md)

```mermaid
flowchart LR
  kunde["<b>Versicherungskunde</b><br/>[Person]<br/>Nutzt Portal im Browser"]
  team["<b>Innendienst &amp; Support</b><br/>[Person]<br/>Nutzt Tasklist &amp; Operate"]
  clerk["<b>Clerk Auth Cloud</b><br/>[External System]<br/>OAuth &amp; JWT-API"]
  mailpit["<b>Mailpit Server</b><br/>[SMTP / Web-UI]<br/>Demo-Mails &amp; Policen"]

  subgraph s4y["Secure4You Plattform (System Boundary)"]
    portal["<b>Kundenportal</b><br/>[Next.js 16, React 19, TS]<br/>Self-Service-UI &amp; Clerk-Proxy"]
    backend["<b>Versicherungs-Backend</b><br/>[Spring Boot 4, Kotlin]<br/>REST-API, JobWorker &amp; PDFBox"]
    h2[("<b>Vertragsdatenbank</b><br/>[H2 Embedded DB]<br/>13 Entities, Kunden &amp; Tarife")]
    camunda["<b>Camunda 8.10 Engine</b><br/>[Zeebe, Tasklist, Operate]<br/>4 BPMNs, 11 DMNs &amp; 4 Forms"]
  end

  kunde -->|"HTTPS / HTTP"| portal
  portal -->|"OAuth / JWT"| clerk
  portal -->|"REST JSON &amp; PDF"| backend
  backend -->|"JDBC"| h2
  backend -->|"gRPC &amp; REST v2"| camunda
  backend -->|"SMTP"| mailpit
  mailpit -.->|"stellt E-Mails zu"| kunde
  team -->|"Tasklist &amp; Operate"| camunda

  classDef person fill:#08427B,stroke:#052E56,color:#FFFFFF,stroke-width:1.5px
  classDef container fill:#438DD5,stroke:#2E6295,color:#FFFFFF,stroke-width:1.5px
  classDef external fill:#999999,stroke:#6B6B6B,color:#FFFFFF,stroke-width:1.5px

  class kunde,team person
  class portal,backend,h2,camunda container
  class clerk,mailpit external
```

> [!info]- Container-Details & Abgrenzung (aufklappen)
> | Container | Technologie | Aufgabe |
> | :--- | :--- | :--- |
> | `frontend/` | Next.js 16.4.6, React 19, `@clerk/nextjs` v7 | Öffentliche Startseite, geschützte Routen (`/antrag`, `/status`, `/postfach`), 4 CBS-Themes |
> | `backend/` | Spring Boot 4.0.3, Kotlin, JDK 21, PDFBox 3.0.3 | REST-Schnittstellen, 8 Zeebe JobWorker, In-Memory-PDF-Parser, PDF-Police, Auto-Deploy |
> | `backend/db/versicherung` | H2 2.4.240 (Embedded File DB) | Persistenz für alle 13 JPA-Entities (`ddl-auto: update`, `BigDecimal`) |
> | `orchestration` | Camunda 8.10 (Zeebe + Tasklist + Operate) | Ausführung von `BPMS_3_final_prototyp_edit`, `BPA-C-Online-Gesundheit`, `BPA-C-Rueckgewinnung`, `BPA-C-Support` |
> | `secure4you-mailpit` | `axllent/mailpit:latest` | Lokales SMTP-Relay & Web-UI für Aktivierung, Ablehnung, Kündigung & Support |
> | Clerk Auth Cloud | Externer SaaS-Dienst | OAuth-Login (z. B. GitHub), Session-JWTs (`clockSkewInMs: 60_000` in `proxy.ts`) |
>
> **Bewusst ausgelassen:** Der Docker-Container `connectors` (`camunda/connectors-bundle`) wird von **keinem** der aktiven BPMN-Prozesse referenziert und erscheint daher erst ausgegraut im [UML-Deployment-Diagramm](04-deployment.md). Auch reine Demo-Klickpfade (Benutzer → Mailpit Web-UI) gehören nicht in die logische Container-Sicht.
