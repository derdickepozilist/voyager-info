# Voyager erkunden

Eine Web-App, in der man die Voyager-Sonden Teil für Teil erkundet. Die Sonde ist ein selbst gezeichnetes SVG. Ein Klick auf ein Teil öffnet eine Infotafel mit Angaben und Quellen.

## Starten

```sh
npm install
npm run dev
```

`npm test` prüft Zoom, IDs und Quellen, `npm run build` prüft die Typen und baut die App nach `dist/`.

## Veröffentlichung

Jede Änderung auf `main` wird getestet, gebaut und auf <https://derdickepozilist.github.io/voyager-info/> veröffentlicht. Das erledigt `.github/workflows/deploy.yml`. In den Einstellungen des Repositorys muss dafür unter „Pages“ als Quelle „GitHub Actions“ gewählt sein.

## Zeichnung

`src/assets/voyager.svg` entsteht mit `npm run draw` aus `scripts/draw-voyager.mjs`. Dort stehen alle Maße in Metern. `[Q]` markiert belegte Maße, `[A]` Annahmen. 100 SVG-Einheiten entsprechen einem Meter.

Jedes Teil aus `src/data/parts.json` ist eine Gruppe mit derselben ID. Die Instrumente tragen zusätzlich einen Punkt, der zeigt, ob sie in Betrieb sind.

Belegt sind die Maße von Bus, Schüssel, Generatoren, Instrumentenausleger, Magnetometerausleger und Radioantennen ([NASA-Pressemappe von 1980](https://ntrs.nasa.gov/api/citations/19810001583/downloads/19810001583.pdf)). Die Maße von Schüssel, Subreflektor und X-Band-Horn stammen aus [DESCANSO 8, Kapitel 3](https://descanso.jpl.nasa.gov/monograph/series8/Descanso8_03.pdf). Angenommen sind vor allem die Zahl der Streben, die genauen Winkel der Ausleger und die Form der einzelnen Instrumente.

Im Dark Mode des Systems steht die Sonde vor einem Sternenhimmel aus `src/stars.ts`. Die Sterne sind zufällig verteilt und zeigen keine echten Sternbilder.

## Detailstufen

Wer weit genug in ein Teil hineinzoomt oder in der Infotafel „Genauer ansehen“ wählt, kommt zu dessen eigener Zeichnung. Zurück geht es durch Herauszoomen oder über den Pfad oben links. Die Adresse zeigt immer das aktuelle Teil, zum Beispiel `#hga-subreflector`.

Jede Baugruppe und jedes Instrument hat eine eigene Zeichnung mit Unterteilen. Bei der Schüssel, den Generatoren und dem Magnetometer-Ausleger geht es noch eine Stufe tiefer. Die Zeichnungen in `src/drawings/` entstehen mit `npm run draw` aus `scripts/draw-details.mjs` (Schüssel) und `scripts/draw-parts.mjs` (alle anderen Teile) und werden erst bei Bedarf geladen. Gestrichelte Linien zeigen angenommene Maße. Wie eine neue Stufe entsteht, steht in `src/data/README.md`.

## Wissenschaft

„Was Voyager entdeckt hat“ öffnet 13 Themen für Leute ohne Vorwissen, vom Termination Shock bis zur Radiouhr der Planeten. Jedes hat ein bewegtes Bild und belegte Messungen, die meisten auch einen Vergleich aus dem Alltag. Die Infotafel jedes Instruments zeigt sein wichtigstes Thema und seine Erkenntnisse nach Jahr. Themen haben eigene Adressen, zum Beispiel `#wissen/termination-shock`.

Die Texte stehen in `src/data/science.json`, die Bilder entstehen mit `npm run draw` aus `scripts/draw-science.mjs`. Sie sind Schemata. Jede Bewegung lässt sich anhalten und beginnt angehalten, wenn das System weniger Bewegung wünscht.

## Voyager 1 und 2

Beide Sonden sind baugleich, deshalb gibt es eine Zeichnung für beide. Der Wechsler ändert, welche Instrumente als laufend markiert sind, und hebt in der Infotafel die Werte der gewählten Sonde hervor. Weichen die Sonden ab, stehen immer die Werte beider nebeneinander.

## Daten

Alle Angaben stehen in `src/data/parts.json`. Die Felder erklärt `src/data/README.md`, die Typen stehen in `src/data/types.ts`.
