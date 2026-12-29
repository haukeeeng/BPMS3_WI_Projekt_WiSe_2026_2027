# 03 — C4 Level 3: Backend-Komponenten

> **Kernaussage:** Saubere Trennung zwischen REST-Einstieg, PDF-/Mail-Adapter, idempotentem Auto-Deployer, fachlichen Domänen-Services, 8 Zeebe JobWorkern und JPA-Persistenz.  
> **16:9-Folie:** [PNG](praesentation/03-c4-komponenten-backend.png) · [SVG](praesentation/03-c4-komponenten-backend.svg) · [PUML](praesentation/03-c4-komponenten-backend.puml) · **Navigation:** [← Container](02-c4-container.md) · [Übersicht](README.md) · [Deployment →](04-deployment.md)

```mermaid
flowchart LR
  portal["<b>Kundenportal</b><br/>[Next.js 16]<br/>REST-Client"]
  camunda["<b>Camunda 8.10</b><br/>[Zeebe / Tasklist]<br/>Prozess-Engine"]
  h2[("<b>H2 Datenbank</b><br/>[File DB]<br/>13 Entities")]
  mailpit["<b>Mailpit</b><br/>[SMTP :1025]<br/>Demo-Mail-Relay"]

  subgraph api["Versicherungs-Backend (Spring Boot 4 / Kotlin :9090)"]
    rest["<b>REST-Controller</b><br/>[Spring Web MVC ×2]<br/>Antrag- &amp; Support-API"]
    parser["<b>Bonitäts-PDF-Parser</b><br/>[Apache PDFBox 3]<br/>In-Memory &amp; Token"]
    deployer["<b>Camunda-Auto-Deployer</b><br/>[ApplicationRunner]<br/>SHA-256 (19 Modelle)"]
    services["<b>Domänen-Services</b><br/>[Spring @Service ×11]<br/>Fachlogik &amp; 5 Details"]
    workers["<b>Zeebe-JobWorker</b><br/>[Camunda Client ×8]<br/>Service-Task-Handler"]
    mail["<b>Mail- &amp; Police-Service</b><br/>[Spring Mail + PDFBox]<br/>HTML-Mail &amp; PDF-Police"]
    repos["<b>JPA-Repositories</b><br/>[Spring Data JPA ×12]<br/>Datenzugriff auf H2"]
  end

  portal -->|"JSON / Multipart"| rest
  rest -->|"parst PDF"| parser
  rest -->|"ruft auf"| services
  rest -->|"PDF / Mails"| mail
  rest -->|"Start / Widerruf"| camunda
  rest -.->|"manuell"| deployer

  deployer -->|"deployt 19"| camunda
  workers -->|"pollt / beendet"| camunda
  workers -->|"persistiert"| services
  workers -->|"Status-Mail"| mail

  services -->|"SQL / ORM"| repos
  repos -->|"JDBC"| h2
  mail -->|"SMTP"| mailpit

  classDef container fill:#438DD5,stroke:#2E6295,color:#FFFFFF,stroke-width:1.5px
  classDef component fill:#85BBF0,stroke:#5D82A8,color:#0F172A,stroke-width:1.5px
  classDef external fill:#999999,stroke:#6B6B6B,color:#FFFFFF,stroke-width:1.5px

  class portal,camunda,h2 container
  class rest,parser,deployer,services,workers,mail,repos component
  class mailpit external
```

> [!info]- Alle 11 REST-Endpunkte (aufklappen)
> | Controller | Methode & Pfad | Zweck |
> | :--- | :--- | :--- |
> | `AntragRestController` | `GET /api/antrag/stammdaten` | Öffentliche Sparten, Tarife & 6 Demo-Fahrzeuge (**ohne** PII/IBANs) |
> | `AntragRestController` | `POST /api/antrag/camunda/deploy` | Manueller Re-Deploy-Trigger für alle 19 Camunda-Dateien |
> | `AntragRestController` | `POST /api/antrag/dokument/schufa` | In-Memory-PDF-Parsing (max. 5 MB), liefert `nachweisToken` + Stammdaten/Score |
> | `AntragRestController` | `POST /api/antrag/start` | Identitätsprüfung, synchrone `*Details`-Speicherung & Prozessstart |
> | `AntragRestController` | `GET /api/antrag/status/{processInstanceKey}` | Live-Status, DMN-Prämie & `PT30S`-Widerrufs-Countdown |
> | `AntragRestController` | `POST /api/antrag/status/{processInstanceKey}/widerrufen` | Beendet den 30s-Widerrufstask (`Activity_0jkkech`) |
> | `AntragRestController` | `GET /api/antrag/vertraege` | Vertragsübersicht für `/postfach` |
> | `AntragRestController` | `DELETE /api/antrag/vertraege` | Demo-Reset (löscht Verträge/Details, bewahrt Stammdaten) |
> | `AntragRestController` | `POST /api/antrag/vertraege/{id}/kuendigen` | Startet `BPA-C-Rueckgewinnung` (`KUENDIGEN` / einmaliges `ANGEBOT_ANGENOMMEN`) |
> | `AntragRestController` | `GET /api/antrag/vertraege/{id}/police.pdf` | Liefert die per PDFBox generierte 1-Seiten-Police (`application/pdf`) |
> | `SupportRestController` | `POST /api/support/anfrage` | Startet `BPA-C-Support` & sendet Ticket-Bestätigung |

> [!info]- Alle 8 Zeebe-JobWorker-Klassen (aufklappen)
> `VertragJobWorker` (`createVertragBPA-C`, `updateVertragsstatusBPA-C`, `notifyKundeBPA-C`, `getAllVersicherungssparteBPA-C`) · `KundeJobWorker` (`findeKundeBPA-C`, `createKundeBPA-C`, `updateKundeLoeschvermerkBPA-C`, …) · `MitarbeiterJobWorker` · `KfzJobWorker` · `ZahnzusatzJobWorker` · `PflegezusatzJobWorker` · `HausratJobWorker` · `PrivathaftpflichtJobWorker`.
