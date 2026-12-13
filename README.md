# Von Kreisliga bis Meisterschale

Fußball-Simulation, die ausschließlich aus einer Excel-Datenbank gespeist wird.

## Aufbau
- `imports/` – alle Excel-Dateien (Vereine, Wettbewerbe, Regionen, Saisons); der Import führt sie zusammen
- `tools/import.py` – prüft die Excel-Dateien und schreibt `data/db.json`
- `src/engine.js` – Spielmotor (Spielplan, Spiele, Tabellen, Auf-/Abstieg, Relegation, DFB-Pokal)
- `src/ui.js`, `src/style.css`, `src/index.html` – Oberfläche
- `build.mjs` – baut `dist/index.html` (eine Datei, Daten eingebettet) und die installierbare App im Hauptverzeichnis (`index.html`, `sw.js`, `manifest.webmanifest`, `icons/`) für GitHub Pages
- `tests/` – Langzeittest des Motors (100 Saisons) und Oberflächentest

## Ablauf
```
python3 -I tools/import.py      # Excel -> data/db.json (bricht bei Fehlern ab)
node build.mjs                  # -> dist/index.html
node tests/engine.test.js 100   # Invarianten: kein Verein verschwindet, Ligagrößen, Reserven, Spielpläne
node tests/ui.test.js           # alle Seiten im Browser, keine JS-Fehler, Speichern
```
