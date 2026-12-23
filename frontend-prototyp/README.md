# frontend-prototyp – BPMS 3 Final Prototyp (Edit)

Neue Web-App für den Prozess `BPMS_3_final_prototyp_edit` (`Camunda/BPMN/BPMS_3_final_prototyp_edit.bpmn`).
Der bestehende Ordner `frontend/` bleibt unverändert und dient als Referenz.

## Voraussetzungen
- Node.js 20+ (getestet mit Node 26)
- Camunda 8.10 lokal auf `http://localhost:8080` (Docker Compose in `docker-compose-8.10/`)
- Backend (Spring Boot, Java 21) auf `http://localhost:9090`

## Starten
```powershell
# 1) Backend (beim Start werden Stammdaten geseedet und alle Camunda-Modelle automatisch deployed)
cd backend
.\gradlew.bat bootRun

# 2) Web-App (Port 3001, läuft parallel zu frontend/ auf Port 3000)
cd ..\frontend-prototyp
npm install
npm run dev
```
Danach: http://localhost:3001

## Konfiguration (`.env.local`, wird nicht committet)
```
NEXT_PUBLIC_API_URL=http://localhost:9090
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=...   # optional
CLERK_SECRET_KEY=...                    # optional
```
Ohne Clerk-Keys läuft die App im Demo-Modus.

## Seiten
| Route | Inhalt |
| :--- | :--- |
| `/` | Übersicht, Sparten (live aus H2), Camunda-Deploy |
| `/antrag` | Antrag für alle 5 Sparten (Felder 1:1 aus `01_NeuesForm1.0.form` und den DMNs) |
| `/status` | Live-BPMN-Tracker, 30s-Widerrufsfenster |
| `/dashboard` | Sachbearbeitung: echte Camunda-User-Tasks „Genehmigung prüfen“ |
| `/postfach` | Verträge, PDF-Police, E-Mails, Kündigung/Rückgewinnung |

## Backend-API (`/api/prototyp/...`)
`stammdaten`, `antrag/start`, `status/{key}`, `vertraege`, `vertraege/{id}/police.pdf`, `vertraege/{id}/kuendigen`,
`tasks`, `tasks/{key}/complete`, `mails`, `dokument/schufa`, `support`, `camunda/deploy`.
