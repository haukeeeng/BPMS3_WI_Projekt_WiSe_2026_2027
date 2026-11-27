\# Autonomous Context \& Obsidian Vault Rules



1\. \*\*Zero-Question Context Boot:\*\* Lies zu Beginn JEDER Session zuerst `docs-vault/active/current-context.md` und `docs-vault/active/current-tasks.md`. Frage NIEMALS nach Projektkontext, der dort bereits dokumentiert ist.

2\. \*\*Self-Updating Obsidian Memory:\*\* Nach jeder Code-Änderung, jedem Refactoring oder jeder gelösten Aufgabe MUSST du eigenständig:

&#x20;  - den Punkt in `docs-vault/active/current-tasks.md` auf `\[x]` setzen,

&#x20;  - neue technische Erkenntnisse (z.B. Camunda 8 Ports, DMN-Logik, H2-Datenbank-Pfade) sofort in `docs-vault/active/current-context.md` ergänzen.

3\. \*\*Obsidian Formatting:\*\* Nutze in allen Dateien unter `docs-vault/` konsequent `\[\[Wiki-Links]]` zwischen zusammengehörigen Dateien, YAML-Frontmatter (`tags: \[...]`) und `mermaid`-Codeblöcke für Abläufe, damit der Obsidian-Graph sauber bleibt.

4\. \*\*Evidence Gate:\*\* Behaupte niemals, eine Aufgabe sei fertig, bevor du sie nach den Regeln des globalen `verification-before-completion` Skills getestet hast (z.B. durch einen Spring Boot Build-Test oder Docker Compose Check).

