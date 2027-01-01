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
  const F = 1235.1; // [Q] Brennpunkt der passenden Parabel, dort sitzt die S-Band-Speisung
  const DEPTH = 673.6; // [Q]
  const RING = 890; // [Q]
  const HALF = R / 2; // [Q] Ansatz der Streben beim halben Radius
  const STRUT = 19; // [Q]
  const THICK = 45; // [A]
  const SUB = { r: 320.5, apex: 1130.3, rise: 122.5 }; // [Q]
  const SUB_THICK = 13; // [A] die Quelle nennt am Rand 0,517 ohne Einheit
  const HORN_TOP = 505; // [Q] Phasenzentrum, es liegt ungefähr in der Hornöffnung [A]
  // Abschnitte des Horns von der Öffnung nach unten: Länge, Durchmesser oben und unten [Q]
  const HORN = [[290, 124.6, 52.1], [91.2, 52.1, 52.1], [91.3, 41.6, 41.6], [12.1, 30.9, 30.9], [25.4, 27.4, 27.4], [162.9, 27.4, 27.4]];
  const LGA = { z: 1598, r: 76 }; // [Q]
  const CAVITY = { w: 68.6, d: 43.2 }; // [Q]
  const TRUSS = { foot: 820, height: 390 }; // [A]
  const z = (r) => DEPTH * (r / R) ** 2;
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
  // Nach dem Foto in Abb. 3-21 enden die Streben am Rand des Subreflektors.
  const struts = mirror((s) => bar([s * HALF, -z(HALF)], [s * (SUB.r + 12), -SUB.apex - SUB.rise], STRUT));

  let top = -HORN_TOP;
  const horn = HORN.map(([l, a, b]) => {
    const part = poly([[-a / 2, top], [a / 2, top], [b / 2, top + l], [-b / 2, top + l]], '#d3b56a');
    top += l;
    return part;
  }).join('');

  // Gewölbte Mitte, nach außen kegelförmig auslaufend wie in Abb. 3-20.
  const bulge = (t) => SUB.rise * (Math.sqrt(0.16 + t * t) - 0.4) / (Math.sqrt(1.16) - 0.4);
  const cap = (o) => Array.from({ length: 41 }, (_, i) => -1 + i / 20).map((t) => [t * SUB.r, -SUB.apex - bulge(t) + o]);
  const sub =
    `<path d="M${pts([...cap(0), ...cap(-SUB_THICK).reverse()])}Z" fill="#e0bd4f"/>` +
    `<path class="ink" d="M${pts(cap(0))}" fill="none" stroke="${INK}"/>` +
    `<path class="ink assumed" d="M${pts(cap(-SUB_THICK))}" fill="none" stroke="${INK}"/>` +
    // Unsichtbarer breiter Rand, damit die dünne Schale leicht zu treffen ist.
    `<path class="hit" d="M${pts(cap(-SUB_THICK / 2))}" fill="none" stroke="transparent" stroke-width="60"/>`;

  // Der Sensor ragt durch die Schale [Q], Ort und Größe sind [A].
  const SUN = { r: 1100, w: 90, above: 70, below: 110 };
  const sun = rect(SUN.r - SUN.w / 2, -z(SUN.r) - SUN.above, SUN.w, SUN.above + SUN.below, '#b8a06a', 'ink assumed');

  // Beide Antennen sind gleich gebaut. Nur der Niedriggewinnantenne gehört die runde Platte.
  const radiator = (y, s) => rect(-CAVITY.w / 2, Math.min(y, y + s * CAVITY.d), CAVITY.w, CAVITY.d, '#8f9896') + rect(-26, y - 3, 52, 6, '#d3b56a');
  const feed = radiator(-F, -1);
  const post = rect(-22, -LGA.z + CAVITY.d, 44, LGA.z - F - 2 * CAVITY.d, '#c2c8c5', 'ink assumed');
  const lga = post + radiator(-LGA.z, 1) + rect(-LGA.r, -LGA.z, 2 * LGA.r, 12.7, '#dedbd0');

  write('high-gain-antenna', [-2000, -1680, 4000, 2160], [
    group('hga-support-truss', truss),
    group('hga-x-band-feed', horn),
    group('hga-main-reflector', shell + face),
    group('sun-sensor', sun),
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
  // Sonnensensor: dass er durch den Ausschnitt ragt, ist belegt [Q], die Form ist [A].
  const s = { u0: 105, u1: 175, v0: 170, v1: 240, top: 185, foot: 128 };
  const sensor =
    poly([iso(s.u0, s.v0, s.top), iso(s.u1, s.v0, s.top), iso(s.u1, s.v0, s.foot), iso(s.u0, s.v0, s.foot)], '#a08850', 'ink assumed') +
    poly([iso(s.u1, s.v0, s.top), iso(s.u1, s.v1, s.top), iso(s.u1, s.v1, s.foot), iso(s.u1, s.v0, s.foot)], '#86703e', 'ink assumed') +
    poly([iso(s.u0, s.v0, s.top), iso(s.u1, s.v0, s.top), iso(s.u1, s.v1, s.top), iso(s.u0, s.v1, s.top)], '#c9b27a', 'ink assumed') +
    poly([iso(128, 182, s.top), iso(152, 182, s.top), iso(152, 228, s.top), iso(128, 228, s.top)], '#1c262c');
  write('hga-main-reflector', [-60, -400, 1120, 660], [
    group('hga-reflector-skins', slab(0, 840, 12, 12, ...skin)),
    group('hga-reflector-core', core(0, 600, 320, 118, 106, 44, ['#dfe4e4', '#8d989c'])),
    group('hga-reflector-skins', slab(0, 320, 130, 12, ...skin)),
    group('hga-reflector-sun-sensor-cutout', `<clipPath id="cutout"><path d="M${pts(hole)}Z"/></clipPath>` + poly(hole, '#10171c', 'ink assumed') +
      `<g clip-path="url(#cutout)">${poly(inner, '#9aa5a8')}</g>` + poly(hole, 'transparent', 'ink assumed')),
    group('sun-sensor', sensor),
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
