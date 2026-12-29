# 04 — UML Deployment (Laufzeit-Topologie)

> **Kernaussage:** Lokale Demo-Installation mit klar getrennten Laufzeiten: Client-Browser, Host-Prozesse (`Node.js :3000`, `JVM 21 :9090` + H2-Datei), **Docker Engine** (`orchestration`, `mailpit`, optional `connectors`) und **Clerk Cloud**.  
> **Echtes UML 2.5 (16:9-Folie):** [PNG](praesentation/04-uml-deployment.png) · [SVG](praesentation/04-uml-deployment.svg) · [PUML](praesentation/04-uml-deployment.puml) · **Navigation:** [← Komponenten](03-c4-komponenten-backend.md) · [Übersicht](README.md) · [Datenmodell →](05-datenmodell.md)

```mermaid
flowchart LR
  browser["<b>Client-Browser</b><br/>[device]<br/>Portal · Tasklist · Mailpit-UI"]
  clerk["<b>Clerk Auth Cloud</b><br/>[cloud]<br/>OAuth 2.0 &amp; JWT-API"]

  subgraph host["Demo-Host (Windows)"]
    node["<b>Node.js Runtime</b><br/>[executionEnvironment]<br/>Next.js 16 Portal (:3000)"]
    jvm["<b>JVM 21 Runtime</b><br/>[executionEnvironment]<br/>Spring Boot 4 Backend (:9090)"]
    h2[("<b>versicherung.mv.db</b><br/>[artifact / H2 2.4]<br/>backend/db/")]

    subgraph docker["Docker Engine (Netzwerk: camunda)"]
      orch["<b>orchestration</b><br/>[container]<br/>Camunda 8.10 (:8080 / :26500)"]
      mailpit["<b>secure4you-mailpit</b><br/>[container]<br/>SMTP :1025 · Web :8025"]
      conn["<b>connectors</b><br/>[container · inaktiv]<br/>connectors-bundle (:8086)"]
    end
  end

  browser -->|"«HTTP :3000»"| node
  browser -.->|"«HTTP :8080»"| orch
  browser -.->|"«HTTP :8025»"| mailpit
  node -->|"«HTTPS :443»"| clerk
  node -->|"«HTTP :9090»"| jvm
  jvm -->|"«JDBC File»"| h2
  jvm -->|"«gRPC :26500 / REST :8080»"| orch
  jvm -->|"«SMTP :1025»"| mailpit
  conn -.->|"«gRPC :26500»"| orch

  classDef person fill:#08427B,stroke:#052E56,color:#FFFFFF,stroke-width:1.5px
  classDef container fill:#438DD5,stroke:#2E6295,color:#FFFFFF,stroke-width:1.5px
  classDef external fill:#999999,stroke:#6B6B6B,color:#FFFFFF,stroke-width:1.5px
  classDef muted fill:#E2E8F0,stroke:#94A3B8,color:#475569,stroke-dasharray: 4 3

  class browser person
  class node,jvm,h2,orch container
  class clerk,mailpit external
  class conn muted
```

> [!info]- Ports, Volumes & Start-Reihenfolge (aufklappen)
> | Komponente | Port(s) | Persistenz / Mount | Hinweis |
> | :--- | :--- | :--- | :--- |
> | `frontend/` (Node.js) | `:3000` | — | `proxy.ts` schützt `/antrag`, `/status`, `/postfach` |
> | `backend/` (JVM 21) | `:9090` | `backend/db/versicherung.mv.db` | Auto-Deploy liest `Camunda/` (19 Modelle) beim Start |
> | `orchestration` (Camunda 8.10) | `:8080` (REST/UI), `:26500` (gRPC), `:9600` (Health) | Volumes `camunda`, `camunda-data` | Login in Tasklist/Operate: `demo` / `demo` |
> | `secure4you-mailpit` | `:1025` (SMTP), `:8025` (Web-UI) | In-Memory (Demo) | Fängt alle Status-Mails & PDF-Policen ab |
> | `connectors` | `:8086` → intern `:8080` | `connector-secrets.txt` | Derzeit in keinem aktiven BPMN genutzt (daher gestrichelt) |
> | Clerk Auth Cloud | `:443` (HTTPS) | extern | `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` / `CLERK_SECRET_KEY` in `frontend/.env.local` |
