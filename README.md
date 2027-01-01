# Voyager erkunden

Eine Web-App, in der man die Voyager-Sonden Teil für Teil erkundet. Die Sonde ist ein selbst gezeichnetes SVG. Ein Klick auf ein Teil öffnet eine Infotafel mit Angaben und Quellen.

## Starten

```sh
npm install
npm run dev
```

`npm test` prüft Zoom, IDs und Quellen, `npm run build` prüft die Typen und baut die App nach `dist/`.

## Zeichnung

`src/assets/voyager.svg` entsteht mit `npm run draw` aus `scripts/draw-voyager.mjs`. Dort stehen alle Maße in Metern. `[Q]` markiert belegte Maße, `[A]` Annahmen. 100 SVG-Einheiten entsprechen einem Meter.

Jedes Hauptteil ist eine Gruppe mit fester ID:
`high-gain-antenna`, `low-gain-antenna`, `bus`, `golden-record`, `rtg`, `magnetometer-boom`, `science-boom`, `scan-platform`, `radio-astronomy-antennas`.

Belegt sind die Maße von Bus, Schüssel, Generatoren, Instrumentenausleger, Magnetometerausleger und Radioantennen ([NASA-Pressemappe von 1980](https://ntrs.nasa.gov/api/citations/19810001583/downloads/19810001583.pdf)). Angenommen sind vor allem die Tiefe der Schüssel, die Maße von Dreibein und Hörnern, die genauen Winkel der Ausleger und die Form der einzelnen Instrumente.

Im Dark Mode des Systems steht die Sonde vor einem Sternenhimmel aus `src/stars.ts`. Die Sterne sind zufällig verteilt und zeigen keine echten Sternbilder.

## Daten

`src/data/types.ts` beschreibt das Schema. Bis `src/data/parts.json` vorliegt, liest die Infotafel aus `src/data/placeholder-parts.ts`, das nur die Schüssel enthält.
