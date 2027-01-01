// Zeichnet die Detailstufen der Schüssel. Aufruf: npm run draw
//
// Jede Zeichnung hat ihren eigenen Nullpunkt. Die Schüssel ist in Millimetern
// gezeichnet, die Schichtbilder sind nicht maßstäblich.
//
// [Q] = belegtes Maß, Quelle steht am Teil in src/data/parts.json
// [A] = Annahme, in der Zeichnung gestrichelt (Klasse "assumed")
import { mkdirSync, writeFileSync } from 'node:fs';

const INK = '#26323a';
const n = (v) => String(+v.toFixed(2));
const pts = (list) => list.map(([x, y]) => `${n(x)} ${n(y)}`).join('L');
const poly = (list, fill, cls = 'ink') => `<path class="${cls}" d="M${pts(list)}Z" fill="${fill}" stroke="${INK}" stroke-linejoin="round"/>`;
const rect = (x, y, w, h, fill, cls) => poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], fill, cls);
const group = (id, body) => `<g data-part-id="${id}" class="part">${body}</g>`;

function write(name, [x, y, w, h], groups) {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${[x, y, w, h].map(n).join(' ')}">\n` +
    `<!-- Erzeugt von scripts/draw-details.mjs, nicht von Hand ändern. -->\n${groups.join('\n')}\n</svg>\n`;
  const dir = new URL('../src/drawings/', import.meta.url);
  mkdirSync(dir, { recursive: true });
  writeFileSync(new URL(`${name}.svg`, dir), svg);
  console.log(`${name}.svg: ${(svg.length / 1024).toFixed(0)} KiB`);
}

// ---------- Schüssel im Schnitt ----------
// Nullpunkt im Scheitel, 1 Einheit = 1 mm, nach oben geht es zur Erde.
function dish() {
  const R = 1830; // [Q]
  const F = 1235.1; // [Q] Brennweite der passenden Parabel
  const RING = 890; // [Q]
  const HALF = R / 2; // [Q] Ansatz der Streben beim halben Radius
  const STRUT = 19; // [Q]
  const THICK = 45; // [A]
  const SUB = { r: 252, apex: 1130, rise: 45, thick: 26 }; // [A]
  const HORN = { top: 560, bottom: -113 }; // [A]
  const TRUSS = { foot: 820, height: 390 }; // [A]
  const z = (r) => (r * r) / (4 * F);
  const curve = (from, to, offset, steps = 60) =>
    Array.from({ length: steps + 1 }, (_, i) => from + ((to - from) * i) / steps).map((r) => [r, -z(r) + offset]);

  const back = [[-R, -z(R)], ...curve(-R, R, THICK), [R, -z(R)]];
  const shell =
    `<path d="M${pts([...curve(-R, R, 0), ...curve(R, -R, THICK)])}Z" fill="#e9eae4"/>` +
    `<path class="ink assumed" d="M${pts(back)}" fill="none" stroke="${INK}"/>`;
  const face = `<path d="M${pts(curve(-R, R, 0))}" fill="none" stroke="${INK}" stroke-width="5"/>`;

  const bar = (a, b, w, cls) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const [dx, dy] = [(-(b[1] - a[1]) / l) * (w / 2), ((b[0] - a[0]) / l) * (w / 2)];
    return poly([[a[0] + dx, a[1] + dy], [b[0] + dx, b[1] + dy], [b[0] - dx, b[1] - dy], [a[0] - dx, a[1] - dy]], '#b9bfc0', cls);
  };
  const mirror = (f) => [-1, 1].map(f).join('');

  const truss =
    mirror((s) => bar([s * RING, -z(RING) + THICK], [s * TRUSS.foot, TRUSS.height], 28, 'ink assumed') +
      bar([s * RING, -z(RING) + THICK], [s * 420, TRUSS.height], 28, 'ink assumed') +
      rect(s * RING - 35, -z(RING) + THICK - 5, 70, 40, '#8f9896')) +
    rect(-TRUSS.foot - 30, TRUSS.height, 2 * TRUSS.foot + 60, 26, '#8f9896', 'ink assumed');
  const struts = mirror((s) => bar([s * HALF, -z(HALF)], [s * 70, -F - 20], STRUT));

  // Horn: Die Durchmesser sind belegt, die Längen nicht.
  const horn =
    poly([[-26, -HORN.bottom], [-26, -HORN.top + 210], [-62.3, -HORN.top], [62.3, -HORN.top], [26, -HORN.top + 210], [26, -HORN.bottom]], '#d3b56a', 'ink assumed');

  const cap = (o) => Array.from({ length: 25 }, (_, i) => -1 + i / 12).map((t) => [t * SUB.r, -SUB.apex - SUB.rise * t * t + o]);
  const sub = poly([...cap(0), ...cap(-SUB.thick).reverse()], '#e0bd4f', 'ink assumed');

  // Grundplatte und Hohlraum öffnen sich zum Hauptreflektor.
  const feed = rect(-34.3, -F - 43.2, 68.6, 43.2, '#8f9896') + rect(-76.2, -F - 49.2, 152.4, 6, '#cfd3cf') + rect(-26, -F - 14, 52, 6, '#d3b56a');
  const y = -F - 49.2;
  const lga = rect(-40, y - 150, 80, 150, '#c2c8c5', 'ink assumed') + poly([[-40, y - 150], [-75, y - 290], [75, y - 290], [40, y - 150]], '#dedbd0', 'ink assumed');

  write('high-gain-antenna', [-2000, -1700, 4000, 2230], [
    group('hga-support-truss', truss),
    group('hga-x-band-feed', horn),
    group('hga-main-reflector', shell + face),
    group('hga-feed-struts', struts),
    group('hga-subreflector', sub),
    group('hga-s-band-feed', feed),
    group('low-gain-antenna', lga),
  ]);
}

// ---------- Schichten, stufenweise freigelegt ----------
// Schräge Parallelprojektion: u nach rechts, v nach hinten, h nach oben.
const iso = (u, v, h) => [u * 0.94 + v * 0.42, u * 0.16 - v * 0.44 - h];
const V = 420;
function slab(u0, u1, h, t, fill, side) {
  return (
    poly([iso(u0, 0, h), iso(u1, 0, h), iso(u1, V, h), iso(u0, V, h)], fill) +
    poly([iso(u0, 0, h), iso(u1, 0, h), iso(u1, 0, h - t), iso(u0, 0, h - t)], side) +
    poly([iso(u1, 0, h), iso(u1, V, h), iso(u1, V, h - t), iso(u1, 0, h - t)], side)
  );
}
// Wabenkern: freiliegende Zellen von oben, an der Vorderkante die Zellwände.
function core(u0, u1, open, h, t, cell, [fill, dark]) {
  let out = slab(u0, u1, h, t, fill, fill);
  const r = cell / Math.sqrt(3);
  for (let j = 0; r + j * 1.5 * r + r <= V; j++) {
    for (let i = 0; ; i++) {
      const cu = open + cell / 2 + 6 + i * cell + (j % 2 ? cell / 2 : 0);
      if (cu + cell / 2 > u1) break;
      const cv = r + 2 + j * 1.5 * r;
      const hex = Array.from({ length: 6 }, (_, k) => ((k + 0.5) * Math.PI) / 3).map((a) => iso(cu + r * 0.9 * Math.cos(a), cv + r * 0.9 * Math.sin(a), h));
      out += poly(hex, dark);
    }
  }
  const walls = [];
  for (let u = u0 + cell / 2; u < u1; u += cell / 2) walls.push(`M${pts([iso(u, 0, h), iso(u, 0, h - t)])}`);
  for (let v = r; v < V; v += r * 1.5) walls.push(`M${pts([iso(u1, v, h), iso(u1, v, h - t)])}`);
  return out + `<path class="ink" d="${walls.join('')}" fill="none" stroke="${INK}"/>`;
}

function mainReflector() {
  const skin = ['#59636a', '#3d474e'];
  // Der Ausschnitt geht durch alle Schichten und zeigt deshalb ins Dunkle.
  const hole = [[70, 130], [210, 130], [210, 290], [70, 290]].map(([u, v]) => iso(u, v, 130));
  const inner = [iso(70, 290, 130), iso(210, 290, 130), iso(210, 290, 60), iso(70, 290, 60)];
  write('hga-main-reflector', [-60, -400, 1120, 660], [
    group('hga-reflector-skins', slab(0, 840, 12, 12, ...skin)),
    group('hga-reflector-core', core(0, 600, 320, 118, 106, 44, ['#dfe4e4', '#8d989c'])),
    group('hga-reflector-skins', slab(0, 320, 130, 12, ...skin)),
    group('hga-reflector-sun-sensor-cutout', `<clipPath id="cutout"><path d="M${pts(hole)}Z"/></clipPath>` + poly(hole, '#10171c', 'ink assumed') +
      `<g clip-path="url(#cutout)">${poly(inner, '#9aa5a8')}</g>` + poly(hole, 'transparent', 'ink assumed')),
  ]);
}

function subreflector() {
  const kevlar = ['#e3c35a', '#b8973a'];
  const film = ['#dfe7ea', '#aebac0'];
  const crosses = (u0, u1, h) => {
    let d = '';
    for (let u = u0 + 30; u < u1 - 15; u += 46) {
      for (let v = 32; v < V - 15; v += 46) {
        d += `M${pts([iso(u - 15, v, h), iso(u + 15, v, h)])}M${pts([iso(u, v - 15, h), iso(u, v + 15, h)])}`;
      }
    }
    return `<path d="${d}" fill="none" stroke="#5d6d76" stroke-width="4"/>`;
  };
  write('hga-subreflector', [-60, -420, 1120, 680], [
    group('hga-subreflector-dipole-layer', slab(0, 840, 6, 6, ...film)),
    group('hga-subreflector-skins', slab(0, 840, 18, 12, ...kevlar)),
    group('hga-subreflector-core', core(0, 690, 450, 124, 106, 40, ['#d9b48a', '#8a6238'])),
    group('hga-subreflector-skins', slab(0, 450, 136, 12, ...kevlar)),
    group('hga-subreflector-dipole-layer', slab(0, 260, 142, 6, ...film) + crosses(0, 260, 142)),
  ]);
}

dish();
mainReflector();
subreflector();
