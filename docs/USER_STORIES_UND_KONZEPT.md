# User Stories & Konzept — Secure4You AG

> **Roter Faden für die Endpräsentation:** `User Story ⇒ Konzept & Architekturentscheidung ⇒ BPMN/DMN/Formular ⇒ Backend Entity & API ⇒ Frontend-Route ⇒ Live-Demo-Testfall`  
> **Stand:** Branch `main` (`2ce6a6d`) · **Verweise:** [Architektur-Übersicht](architektur/README.md) · [C4-Container](architektur/02-c4-container.md) · [UML-Deployment](architektur/04-deployment.md) · [Datenmodell & ERD](architektur/05-datenmodell.md)

---

## 1. Zentrale Traceability-Matrix (US-01 bis US-06)

| ID | User Story (Kurzfassung) | Prozess / DMN / Formular | Backend (Entity & API) | Frontend-Route | Status |
| :--- | :--- | :--- | :--- | :--- | :---: |
| **US-01** | Sicherer Kunden-Login & geschütztes Self-Service-Portal | — (Clerk OAuth 2.0 vor Prozessstart) | `Kunde` (E-Mail-Zuordnung im Portal), Clerk JWT | `proxy.ts`, `/`, `/antrag`, `/status`, `/postfach` | **Umgesetzt** |
| **US-02** | Fünf Versicherungssparten online beantragen mit Live-Prämie | `BPMS_3_final_prototyp_edit.bpmn` + 5 DMN-1- & 5 DMN-2-Tabellen | `Vertrag`, `Tarif`, `Fahrzeug`, 5 `*Details`; `GET /stammdaten`, `POST /start` | `/`, `/antrag` | **Umgesetzt** |
| **US-03** | Manipulationssicherer Bonitätsnachweis & Identitätsprüfung | `vertragsentscheidung_*.dmn` (`manuellePruefungErforderlich`), `07_Genehmigung_prüfen.form` | `SchufaPdfParserService`, `evaluateIdentityCheck`, `POST /dokument/schufa` | `/antrag` (Schnellstart oben), `/status`, `/postfach` | **Umgesetzt** |
| **US-04** | Transparente Risikoprüfung durch Sachbearbeiter (Tasklist) | `BPMS_3_final_prototyp_edit.bpmn` (`Activity_01d20g3`), `Form_zhqo3sy` | `UpdateVertragsstatusJobHandler`, `Vertrag.ablehnungsgrund` & `pruefnotiz` | Tasklist `:8080`, Live-Polling auf `/status` & `/postfach` | **Umgesetzt** |
| **US-05** | Sofort-Widerruf (30s) & E2E-Kündigung mit Treuerabatt | `Activity_0jkkech` (`Form_prototyp_widerruf`, `PT30S`), `BPA-C-Rueckgewinnung.bpmn` | `POST /status/{key}/widerrufen`, `POST /vertraege/{id}/kuendigen`, `applyTreuerabattOnce` | `/status` (30s-Karte), `/postfach` (Kündigungs-Modal) | **Umgesetzt** |
| **US-06** | PDF-Police, E-Mail-Benachrichtigungen & Support-Ticket | `BPA-C-Support.bpmn`, `08_Support_Anfrage.form` (`Form_support_anfrage`) | `MailNotificationService`, `GET /vertraege/{id}/police.pdf`, `POST /support/anfrage` | `/postfach` (Server-PDF + Mailpit-Link), Header `SupportModal` | **Umgesetzt** |

---

## 2. Detaillierter roter Faden je User Story

### US-01 — Geschützter Kundenzugang & Rollentrennung
- **User Story:** *Als Versicherungskunde möchte ich mich sicher anmelden (z. B. über GitHub), damit meine Anträge, Verträge und mein Postfach geschützt sind.*
- **Konzept & Entscheidung:** Externe Authentifizierung über **Clerk (`@clerk/nextjs` v7)** statt eigenem Passwortspeicher. Strenge Rollentrennung: Kunden bleiben im Portal (`:3000`); manuelle Risikoprüfung (`IN_PRUEFUNG`) erfolgt ausschließlich in der **Camunda Tasklist (`:8080`)** — kein ungeschütztes Admin-`/dashboard` im Kundenportal.
- **Technik:** `frontend/proxy.ts` (`auth.protect()` auf `/antrag`, `/status`, `/postfach`, `{ clockSkewInMs: 60_000 }` gegen JWT-Drift-Loops), `frontend/components/site/customer-auth-controls.tsx`, 4 CBS-Themes inkl. Mitternacht `#060E1C`.
- **Live-Demo-Testfall:** Ungeloggt `/antrag` aufrufen → Redirect zum Clerk-Login → GitHub-Anmeldung → stabil eingeloggt (> 70 s ohne Redirect-Loop) → Zugang zu `/antrag`, `/status`, `/postfach`.

### US-02 — 5-Sparten-Online-Antrag mit Live-DMN-Prämienvorschau
- **User Story:** *Als Kunde möchte ich Zahnzusatz, Pflegezusatz, KFZ, Hausrat oder Privathaftpflicht online abschließen und sofort eine transparente Prämienaufschlüsselung sehen.*
- **Konzept & Entscheidung:** Ein einziger zentraler Orchestrierungsprozess (`BPMS_3_final_prototyp_edit.bpmn`) für alle 5 Sparten, direkt an die echten Domänen-Entities gekoppelt (keine Schatten-Tabellen). Synchrone Persistierung der `*Details` **vor** dem Zeebe-Start verhindert Race Conditions. `Tarif.kt` nutzt `java.math.BigDecimal` (H2-`NUMERIC`).
- **BPMN/DMN:** `zahnzusatz_zuschlag.dmn`, `pflegezusatz_zuschlag.dmn`, `hausrat_praemie.dmn`, `kfz-praemien-zuschlaege.dmn` (inkl. ISO-Datums-Guard), `privathaftpflicht_praemie.dmn` + jeweils zugehörige `vertragsentscheidung_*.dmn` (mit Kumulationsregel bei Zahnzusatz ab `>= 220` €/Jahr Zuschlag).
- **Backend / Frontend:** `GET /api/antrag/stammdaten` (ohne fremde PII/IBANs), `POST /api/antrag/start`; Frontend `/` (5 Direkteinstiege) und `/antrag` (8/4-Layout mit Sticky-Prämienvorschau & Demo-Daten-Button).
- **Live-Demo-Testfall:** `/antrag?sparte=KFZ` wählen → eines der 6 Demo-Fahrzeuge (`VW ID.4 Pro`, `BMW 320d`, …) selektieren → Prämienvorschau prüfen → Antrag absenden.

### US-03 — Manipulationssicherer Bonitätsnachweis (Antwort auf Prüferfrage „Wer gibt Bonität an?“)
- **User Story:** *Als Versicherungsunternehmen möchte ich verhindern, dass Kunden ihren Bonitätsscore selbst manipulieren oder fremde Nachweise einreichen, während echte Fehler fair manuell geprüft werden.*
- **Konzept & Entscheidung:** Neutral benannter **„Bonitätsnachweis (PDF)“** ganz oben als DSGVO-konformer Schnellstart (reine In-Memory-Verarbeitung via Apache PDFBox 3.0.3, keine Speicherung der PDF-Datei). Stammdaten werden auto-befüllt (editierbar); der Score bleibt schreibgeschützt und per serverseitigem `nachweisToken` gebunden. Bei Namens-/Geburtsdatumsabweichung oder Korrekturwunsch erzwingt das Backend `manuellePruefungErforderlich = true` (`→ IN_PRUEFUNG`).
- **Backend / Formular:** `SchufaPdfParserService.kt`, `POST /api/antrag/dokument/schufa`, `AntragRestController.evaluateIdentityCheck(...)`, `CreateVertragJobHandler`-Guard, `Camunda/Formulare/07_Genehmigung_prüfen.form`.
- **Live-Demo-Testfall:** Alle 4 Test-PDFs in `demo-dokumente/`:
  - `bonitaet_beispiel_top_96.pdf` → **Grün (`AKTIVIERT`)**
  - `bonitaet_beispiel_mittel_72.pdf` → **Gelb (`IN_PRUEFUNG`)**
  - `bonitaet_beispiel_kritisch_42.pdf` → **Rot (`ABGELEHNT` inkl. Begründung)**
  - `bonitaet_beispiel_abweichung_91.pdf` → **Gelb (`IN_PRUEFUNG` wegen Namens-/Geburtsdatumsabweichung)**

### US-04 — Strukturierte Risikoprüfung in der Camunda 8 Tasklist
- **User Story:** *Als Spartenleiter / Innendienst möchte ich kritische Anträge direkt zugeordnet in der Camunda Tasklist prüfen, mit allen Risiko- und Abweichungshinweisen genehmigen oder begründet ablehnen.*
- **Konzept & Entscheidung:** User Task `Activity_01d20g3` nutzt `Form_zhqo3sy` (`07_Genehmigung_prüfen.form`, `schemaVersion: 19`) mit `assignee="demo"` und `candidateGroups="spartenleiter,innendienst"`. Ablehnungsgründe fließen direkt zurück in `Vertrag.ablehnungsgrund` und erscheinen im Kundenportal + Ablehnungsbescheid.
- **Live-Demo-Testfall:** Nach Upload von `bonitaet_beispiel_abweichung_91.pdf` in Tasklist (`http://localhost:8080`, `demo`/`demo`) → Task öffnet sich mit Abweichungshinweis, Korrekturwunsch & berechneter Jahresprämie → Entscheidung treffen → Portal aktualisiert sich live per Polling + In-App-/Desktop-Notification.

### US-05 — 30-Sekunden-Sofort-Widerruf & Kündigung mit Rückgewinnung
- **User Story:** *Als Kunde möchte ich einen frisch abgeschlossenen Vertrag kurzzeitig sofort widerrufen oder einen bestehenden Vertrag kündigen – mit der Option auf ein einmaliges Treueangebot.*
- **Konzept & Entscheidung:** Zwei echte BPMN-Pfade:
  1. Direkt im Hauptprozess: `Activity_0jkkech` (`Form_prototyp_widerruf`) mit `PT30S`-Boundary-Timer (für die Live-Demo auf 30 Sekunden verkürzt; nach Ablauf automatisch `AKTIVIERT`).
  2. Im Postfach: Separater Prozess `BPA-C-Rueckgewinnung.bpmn` (`ANGEBOT_ANGENOMMEN` gewährt per `applyTreuerabattOnce` **einmalig** 10 % Treuerabatt; Wiederholung liefert `409 CONFLICT`).
- **Live-Demo-Testfall:** Auf `/status` den 30s-Countdown testen (`Vertrag jetzt widerrufen`), bzw. im `/postfach` bei einem aktiven Vertrag **Kündigen → 10 % Treuerabatt annehmen** und prüfen, dass der Rabatt badge-seitig markiert und nicht ein zweites Mal buchbar ist.

### US-06 — Digitale PDF-Police, E-Mail-Versand (Mailpit) & Support-Tickets
- **User Story:** *Als Kunde möchte ich meine Vertragspolice sofort als echtes PDF herunterladen, Status-E-Mails erhalten und bei Fragen oder Datenfehlern ein echtes Support-Ticket einreichen.*
- **Konzept & Entscheidung:** Server-generierte 1-Seiten-Police über **Apache PDFBox** (`windows-1252`, echte `€`, `–`, Umlaute, Prämienaufschlüsselung) statt Browser-Print-Notlösung. Fail-Safe-E-Mail-Versand an **Mailpit** (`:1025` / `:8025`), damit ein gestoppter Mail-Container niemals einen Worker abbricht. Support-Modal im Header startet den eigenen Prozess `BPA-C-Support.bpmn` (`Form_support_anfrage`).
- **Live-Demo-Testfall:** Im `/postfach` auf **„Police (Server-PDF)“** klicken + Link zu **Mailpit (`http://localhost:8025`)** öffnen → HTML-Mail samt Anhang `Police_Vertrag_<id>.pdf` zeigen → über das Header-Support-Icon eine Anfrage absenden → echte Ticketnummer (`processInstanceKey`) erscheint sofort im Bestätigungsdialog und in der Tasklist.

---

## 3. Bezug zum Meilenstein-2-Feedback (09.12.2026)

| Feedback-Punkt | Umsetzung im aktuellen Stand | Nächste gezielte Verbesserung |
| :--- | :--- | :--- |
| Formular-Constraints & Stammdaten | Keine manuelle Stammdaten-Prüfung mehr im BPMN | Serverseitige IBAN-/PLZ-/E-Mail-Regex ergänzen; Legacy-Forms archivieren |
| Gesundheitsdaten | Zahn- & Pflegezusatz-Details synchron in H2 + DMN | Allgemeine `Gesundheitsdaten.kt` im Online-Flow mit persistieren |
| Bonitätsprüfung | PDFBox In-Memory + schreibgeschützter Score + Identitäts-Guard | Ohne PDF-Upload künftig `→ IN_PRUEFUNG` statt Default-Score `80` |
| KFZ & Sachversicherungen | Alle 3 Sparten End-to-End inkl. 6 Demo-Fahrzeugen | Freie FIN-Eingabe & `versicherungsbeginn`/`selbstbeteiligung` persistieren |
| Camunda-Integration | Mailpit, PDF-Police, Auto-Deploy (19 Modelle), Support, Rückgewinnung | `notifyKundeBPA-C` auf echte Eingangs-/Prüf-Mail umstellen |
| Architektur & Datenmodell | **Neu erstellt:** C4 Level 1–3, UML-Deployment & ERD (13 Entities) | Optional: Export als SVG/PNG für die PowerPoint-Folien |
| User Stories | **Neu erstellt:** Diese Traceability-Matrix (`US-01`–`US-06`) | Mit Screenshots der Live-Demo verknüpfen |

---

## 4. Kompakter 5-Minuten-Leitfaden für die Live-Demo

1. **Architektur-Folie (45 Sek.):** C4 Container + UML Deployment zeigen (`:3000`, `:9090`, `:8080/:26500`, `:1025/:8025`).
2. **Schnellstart & Glückspfad (90 Sek.):** Auf `http://localhost:3000/antrag` `bonitaet_beispiel_top_96.pdf` hochladen → Auto-Fill + gesperrter Score → Prämienvorschau → absenden → 30s-Widerrufs-Karte auf `/status` zeigen → `AKTIVIERT`.
3. **Prüfpfad & Tasklist (60 Sek.):** `bonitaet_beispiel_abweichung_91.pdf` einreichen → in `http://localhost:8080` (`demo`/`demo`) Task unter *Assigned to me* öffnen → Abweichungshinweis zeigen → ablehnen oder genehmigen.
4. **Postfach, Police & Mailpit (60 Sek.):** Im `/postfach` **„Police (Server-PDF)“** öffnen, 10-%-Treuerabatt demonstrieren, dann in `http://localhost:8025` die HTML-Mails inkl. `Police_Vertrag_<id>.pdf` zeigen.
5. **Support-Prozess (30 Sek.):** Header-Support-Icon klicken → Ticket starten → Ticketnummer (`processInstanceKey`) und Task in der Tasklist kurz zeigen.
