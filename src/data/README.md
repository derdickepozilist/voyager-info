# Daten zu den Voyager-Teilen

`parts.json` enthält die Teile der Sonden, ihre Werte und die Quellen.

- `sources`: Quellen nach ID. `retrieved` ist das Datum der gelesenen Fassung.
- `parts[]`: `id` ist stabil und passt zur Gruppen-ID im SVG. `parentId` verweist auf das übergeordnete Teil. `gaps` nennt bekannte Lücken, als Text oder als offene Frage (siehe unten).
- `specs[]`: `value` ist eine Zahl, ein Text oder `{ min, max }`. `unit` ist `null`, wenn der Wert eine Anzahl ist oder der Text die Einheit schon enthält.
- Maße stehen metrisch da. Nennt die Quelle Zoll oder Pfund, steht der Originalwert in `note`.
- `basis`: `measured` oder `specified`, wenn die Quelle Messung und Forderung unterscheidet.
- `appliesTo`: nennt die Sonde, für die der Wert gilt oder belegt ist.
- Abweichung zwischen den Sonden: Derselbe `key` steht je einmal mit `["voyager-1"]` und `["voyager-2"]` da. Jeder `key` deckt beide Sonden ab. Einzige Ausnahme ist `motor-power` bei `low-energy-particles`, siehe dort `gaps`.
- `sources[]` an Werten: `sourceId` und, wenn bekannt, `locator` (Seite, Abschnitt oder Tabelle).
- `status`: Zustand eines Instruments je Sonde. Stand siehe `statusAsOf`.

## Wissenschaft

`science.json` nutzt die Quellen aus `parts.json`.

- `topics[]`: Themen mit `question`, `summary`, `figure` und `sections`. Abschnitte ohne `sources` sind Vergleiche aus dem Alltag und enthalten keine Messwerte.
- `instruments[]`: je Instrument das wichtigste `topic` und die Erkenntnisse in `findings`. `when` ist das Jahr der Messung oder, bei späteren Auswertungen, das der Veröffentlichung.

## Detailstufen

- `kind`: `spacecraft`, `assembly`, `component`, `instrument`, `layer` oder `feature`. Das ist nur eine Beschriftung, die Tiefe des Baums ist frei.
- `drawing`: eigene, feinere Zeichnung des Teils in `src/drawings/`. `unitsPerMeter` ist `null`, wenn sie nicht maßstäblich ist. `note` steht neben der Zeichnung.
- `figure`: erklärende Zeichnung in der Infotafel, Datei in `src/figures/`. Farben kommen über die Klassen `f-…` aus `src/style.css`.
- `related`: IDs verwandter Teile an anderen Ästen, in der Infotafel unter „Siehe auch“.
- Offene Frage in `gaps`: `question`, `checkedSources` (wo gesucht wurde) und `checkedAt`. `status` ist `open` oder `source-located`. Im zweiten Fall nennt `leadSourceId` eine bekannte, aber nicht zugängliche Quelle.

**Neue Stufe anlegen:** Teile mit `parentId` eintragen, eine Zeichnung mit `<g data-part-id="…" class="part">` je Teil in `src/drawings/` ablegen und beim übergeordneten Teil `drawing` setzen. Am Programm ändert sich nichts.

## Sicherheit der Werte

`certainty` hat drei Stufen:

- `documented`: Die Quelle nennt den Wert direkt.
- `approximate`: Die Quelle nennt ihn ungefähr, oder etwas daran ist abgeleitet. Dann steht es in `note`.
- `conflicting`: Quellen widersprechen sich. Jeder Wert steht als eigener Eintrag mit demselben `key` da.
