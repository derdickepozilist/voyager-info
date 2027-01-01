# Daten zu den Voyager-Teilen

`parts.json` enthält die Teile der Sonden, ihre Werte und die Quellen.

- `sources`: Quellen nach ID. `retrieved` ist das Datum der gelesenen Fassung.
- `parts[]`: `id` ist stabil und passt zur Gruppen-ID im SVG. `parentId` verweist auf das übergeordnete Teil. `gaps` nennt bekannte Lücken.
- `specs[]`: `value` ist eine Zahl, ein Text oder `{ min, max }`. `unit` ist `null`, wenn der Wert eine Anzahl ist oder der Text die Einheit schon enthält.
- `appliesTo`: nennt die Sonde, für die der Wert gilt oder belegt ist.
- Abweichung zwischen den Sonden: Derselbe `key` steht je einmal mit `["voyager-1"]` und `["voyager-2"]` da. Jeder `key` deckt beide Sonden ab. Einzige Ausnahme ist `motor-power` bei `low-energy-particles`, siehe dort `gaps`.
- `sources[]` an Werten: `sourceId` und, wenn bekannt, `locator` (Seite, Abschnitt oder Tabelle).
- `status`: Zustand eines Instruments je Sonde. Stand siehe `statusAsOf`.

`certainty` hat drei Stufen:

- `documented`: Die Quelle nennt den Wert direkt.
- `approximate`: Die Quelle nennt ihn ungefähr, oder etwas daran ist abgeleitet. Dann steht es in `note`.
- `conflicting`: Quellen widersprechen sich. Jeder Wert steht als eigener Eintrag mit demselben `key` da.
