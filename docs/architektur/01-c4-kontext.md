# 01 — C4 Level 1: Systemkontext

> **Kernaussage:** Die **Secure4You Plattform** verbindet Kunden, Innendienst/Support, Authentifizierung (Clerk) und E-Mail-Versand (Mailpit) in einem System.  
> **16:9-Folie:** [PNG](praesentation/01-c4-kontext.png) · [SVG](praesentation/01-c4-kontext.svg) · [PUML](praesentation/01-c4-kontext.puml) · **Zurück:** [Übersicht](README.md)

```mermaid
flowchart LR
  kunde["<b>Versicherungskunde</b><br/>[Person]<br/>Beantragt, prüft Status &amp; kündigt"]
  team["<b>Innendienst &amp; Support</b><br/>[Person]<br/>Prüft Risiken &amp; Support-Tickets"]
  s4y["<b>Secure4You Plattform</b><br/>[Software System]<br/>5-Sparten-Portal &amp; Prozess-Engine"]
  clerk["<b>Clerk Auth Cloud</b><br/>[External System]<br/>OAuth-Login &amp; Session-JWTs"]
  mail["<b>E-Mail-System (Mailpit)</b><br/>[External / Demo]<br/>Zustellung von Policen &amp; Bescheiden"]

  kunde -->|"Antrag, PDF-Upload, Widerruf"| s4y
  team -->|"Risikoprüfung &amp; Tickets"| s4y
  s4y -->|"OAuth 2.0 / JWT-Prüfung"| clerk
  s4y -->|"HTML-Mails &amp; PDF-Police"| mail
  mail -.->|"stellt E-Mails zu"| kunde

  classDef person fill:#08427B,stroke:#052E56,color:#FFFFFF,stroke-width:1.5px
  classDef system fill:#1168BD,stroke:#0B4884,color:#FFFFFF,stroke-width:1.5px
  classDef external fill:#999999,stroke:#6B6B6B,color:#FFFFFF,stroke-width:1.5px

  class kunde,team person
  class s4y system
  class clerk,mail external
```

> [!info]- Details & Systemabgrenzung (aufklappen)
> - **Versicherungskunde:** Schließt online eine der 5 Sparten ab (Zahnzusatz, Pflegezusatz, KFZ, Hausrat, Privathaftpflicht), lädt optional einen Bonitätsnachweis (PDF) hoch, verfolgt seinen Status, nutzt den 30s-Widerruf, kündigt im Postfach und erstellt Support-Tickets.
> - **Innendienst & Support:** Fasst Spartenleiter (Risikoprüfung `Form_zhqo3sy`) und Service-Team (Support-Ticket `Form_support_anfrage`) zusammen; beide arbeiten ausschließlich in der authentifizierten **Camunda Tasklist (`:8080`)**.
> - **Bonitätsnachweis (PDF):** Kein externes System, sondern ein vom Kunden hochgeladenes Eingabedokument (max. 5 MB, strikt In-Memory per PDFBox verarbeitet, keine dauerhafte Speicherung).
> - **E-Mail-System:** In der lokalen Demo durch **Mailpit** (`axllent/mailpit`) abgebildet; im Produktivbetrieb durch einen regulären SMTP-Server ersetzbar.
