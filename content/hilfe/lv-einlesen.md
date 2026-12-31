---
title: Leistungsverzeichnis einlesen (GAEB, BRZ, bpsbau)
group: Projekte
place: projects
words: GAEB, X83, D83, X81, X86, P83, importieren, Import, Datei, öffnen, PDF, ZIP, Ausschreibung, bpsbau, BRZ, ASC
---
1. Öffne **Projekte**.
2. Klicke rechts unter **Neues Projekt aus einer Datei** auf **Datei wählen**.
3. Lies die Hinweise, die Motaro zeigt, und lege das Projekt an.

Motaro liest:

- Leistungsverzeichnisse im GAEB-Format: X81 bis X86 und D81 bis D86. Langtexte und Zeichnungen kommen mit.
- Projekte aus BRZ (ASC) und bpsbau (XML), jeweils mit Kalkulation. Motaro vergleicht jeden Einheitspreis mit dem in der Datei und zeigt Abweichungen.
- Leistungsansätze wie SIRADOS (X82).

## Wenn es nicht klappt

- **PDF:** Motaro braucht die GAEB-Datei des Auftraggebers, meist mit der Endung .X83 oder .D83.
- **ZIP:** Entpacke die Datei zuerst und wähle die GAEB-Datei darin.
- **P83 (GAEB 2000):** Frage den Auftraggeber nach X83 oder D83.
- **Nur Preise, keine Mengen (X84, D84):** Lies das zugehörige LV ein, also X83 oder D83.
- **Ordnungszahl kommt mehrfach vor:** Motaro hängt an die weiteren Positionen einen Zusatz an. Prüfe diese Positionen.

Die Nummern eines eingelesenen LV bleiben, wie sie sind, damit der Auftraggeber jede Position wiederfindet.
