// Animierte Erklärbilder zu den Wissenschaften, Ausgabe in src/figures.
// Bewegt wird mit SMIL, damit die Infotafel jede Zeichnung anhalten kann.
// Alle Bewegungen beginnen in der Vergangenheit, das Standbild ist also nie leer.
import { writeFileSync } from 'node:fs';
import { n, range } from './svg.mjs';

const W = 344;
// Zufall mit festem Startwert, damit jeder Lauf dieselbe Datei ergibt.
let seed = 7;
const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

/** Gleichmäßig verteilte Werte von 0 bis 1 in zufälliger Reihenfolge. */
const spread = (count) => range(count).map((i) => [(i + random()) / count, random()]).sort((a, b) => a[1] - b[1]).map(([v]) => v);

const text = (x, y, s, cls = '', anchor = '') => `<text${cls ? ` class="${cls}"` : ''} x="${n(x)}" y="${n(y)}"${anchor ? ` text-anchor="${anchor}"` : ''}>${s}</text>`;
const mid = (x, y, s, cls = '') => text(x, y, s, cls, 'middle');
const path = (d, cls) => `<path class="${cls}" d="${d}"/>`;
const circle = (x, y, r, cls) => `<circle class="${cls}" cx="${n(x)}" cy="${n(y)}" r="${n(r)}"/>`;
const rect = (x, y, w, h, cls, rx = 0) => `<rect class="${cls}" x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}"${rx ? ` rx="${rx}"` : ''}/>`;
const polar = (x, y, r, deg) => [x + r * Math.cos((deg * Math.PI) / 180), y + r * Math.sin((deg * Math.PI) / 180)];
const clip = (id, shape, body) => `<clipPath id="${id}">${shape}</clipPath><g clip-path="url(#${id})">${body}</g>`;

const timing = (dur, phase) => `dur="${n(dur)}s" begin="${n(-phase * dur)}s" repeatCount="indefinite"`;
/** Punkt auf einer Bahn aus [x, y, Zeitanteil]. */
const dot = (stops, dur, phase, cls, r = 2.2) =>
  `<circle class="${cls}" r="${r}"><animateMotion ${timing(dur, phase)} calcMode="linear" keyTimes="${stops.map((s) => +s[2].toFixed(4)).join(';')}" values="${stops.map(([x, y]) => `${n(x)},${n(y)}`).join(';')}"/></circle>`;
const animate = (attribute, values, dur, phase = 0, times = null) =>
  `<animate attributeName="${attribute}" values="${values.join(';')}"${times ? ` keyTimes="${times.join(';')}"` : ''} ${timing(dur, phase)}/>`;
const transform = (type, values, dur, phase = 0, extra = '') =>
  `<animateTransform attributeName="transform" type="${type}" values="${values.join(';')}" ${timing(dur, phase)}${extra}/>`;
const SMOOTH = (count) => ` calcMode="spline" keyTimes="${range(count + 1).map((i) => n(i / count)).join(';')}" keySplines="${range(count).map(() => '.45 0 .55 1').join(';')}"`;

const sun = (x, y, r) => `<g transform="translate(${x} ${y})">${circle(0, 0, r, 'f-sun')}<path class="f-ray" d="${range(8).map((i) => `M${polar(0, 0, r + 3, i * 45).map(n).join(' ')}L${polar(0, 0, r + 6, i * 45).map(n).join(' ')}`).join('')}"/></g>`;
/** Kleine Sonde, Schüssel nach links zur Sonne. */
const probeShape = '<path class="f-line" d="M0 0L12 -10M0 0L10 10"/><rect class="f-body" x="-3" y="-5" width="8" height="10" rx="1"/><path class="f-body" d="M-9 -9Q3 0 -9 9Z"/>';
const probe = (x, y, k = 1, deg = 0) => `<g transform="translate(${n(x)} ${n(y)}) rotate(${deg}) scale(${k})">${probeShape}</g>`;
const arrowHead = '<defs><marker id="fig-arrow" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path class="f-head" d="M0 0L10 5L0 10z"/></marker></defs>';
const arrow = (d, cls = 'f-line') => `<path class="${cls}" d="${d}" marker-end="url(#fig-arrow)"/>`;

function write(name, height, ...body) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${height}">\n<!-- Erzeugt von npm run draw, nicht von Hand ändern. -->\n${body.flat(3).join('\n')}\n</svg>\n`;
  writeFileSync(new URL(`../src/figures/${name}.svg`, import.meta.url), svg);
  console.log(`${name}.svg: ${(svg.length / 1024).toFixed(0)} KiB`);
}

/** Strömung von einer Mitte nach außen, hinter dem Ring halb so schnell. */
function burst(x, y, inner, ring, outer, count, cls, dur = 4) {
  const fast = ring - inner;
  const slow = (outer - ring) * 2;
  const phase = spread(count);
  return range(count).map((i) => {
    const deg = i * 137.5;
    return dot([[...polar(x, y, inner, deg), 0], [...polar(x, y, ring, deg), fast / (fast + slow)], [...polar(x, y, outer, deg), 1]], dur, phase[i], cls, 1.8);
  });
}

// ---------- Rand des Sonnensystems ----------
function heliosphere() {
  const [sx, sy] = [212, 150];
  const bubble = `M${W} 34C300 50 260 60 ${sx} 60A90 90 0 0 0 ${sx} 240C260 240 300 250 ${W} 266Z`;
  // Richtungen etwa wie in Wirklichkeit: Voyager 1 nach Norden, Voyager 2 nach Süden.
  const v1 = (r) => polar(sx, sy, r, 180 + 35);
  const v2 = (r) => polar(sx, sy, r, 180 - 45);
  const track = (at, r) => path(`M${at(12).map(n).join(' ')}L${at(r).map(n).join(' ')}`, 'f-light f-open');
  const stream = (y0, y1, i, side) => dot([[-6, y0, 0], [60, y0, 0.25], [110, y0 + side * 14, 0.45], [170, y1, 0.65], [W + 6, y1 - side * 22 + side * 10, 1]], 11, i, 'f-inter', 2);
  write('heliosphere', 404,
    clip('helio-sky', `<rect width="${W}" height="300"/>`, [
      rect(0, 0, W, 300, 'f-zone-outer'), path(bubble, 'f-zone-sheath f-edge'), circle(sx, sy, 67, 'f-zone-inner f-shock'),
      range(7).map((i) => stream(118, 36, i / 7, -1)), range(7).map((i) => stream(182, 264, (i + 0.5) / 7, 1)),
      range(6).map((i) => stream(70, 12, (i + 0.3) / 6, -1)), range(6).map((i) => stream(230, 288, (i + 0.7) / 6, 1)),
      burst(sx, sy, 12, 67, 88, 44, 'f-wind'),
    ]),
    sun(sx, sy, 7),
    track(v1, 124), track(v2, 106),
    [[v1, 70], [v1, 91], [v2, 63], [v2, 89]].map(([at, r]) => circle(...at(r), 3.5, 'f-mark')),
    probe(...v1(130), 0.8, 35), probe(...v2(112), 0.8, -45),
    mid(...v1(130).map((c, i) => c - (i ? 16 : 6)), 'Voyager 1'), text(70, 254, 'Voyager 2'),
    text(8, 22, 'Wind zwischen den Sternen', 'f-small'),
    [[240, 122, 1], [276, 92, 2], [30, 156, 3]].map(([x, y, k]) => [circle(x, y, 9, 'f-body'), mid(x, y + 4.5, k)]),
    [['1', 'Hier rast der Sonnenwind nach außen.', 'Am Termination Shock bremst er plötzlich ab.'], ['2', 'Heliosheath: gebremster, dichterer Sonnenwind.', 'Er endet an der Heliopause.'], ['3', 'Interstellarer Raum. Beide Sonden sind hier.', '']].map(([k, a, b], i) => {
      const y = 322 + i * 36;
      return [circle(9, y - 4, 9, 'f-body'), mid(9, y + 0.5, k), text(26, y, a), b ? text(26, y + 16, b, 'f-small') : ''];
    }),
  );
}

function terminationShock() {
  const sink = (x, cls, ring) => [circle(x, 104, 76, `${cls} f-edge-thin`), circle(x, 104, 46, 'f-zone-inner f-shock'), ring];
  // Unten bleibt der Teilchenstrom gleich. Halbes Tempo heißt deshalb doppelte Dichte.
  const shock = 190;
  const [laneY, lanePhase] = [spread(54), spread(54)];
  const lane = range(54).map((i) => {
    const y = 262 + laneY[i] * 54;
    const total = shock + (W - shock) * 2;
    const jitter = range(12).map((k) => {
      const f = (k + 1) / 12;
      return [shock + (W + 8 - shock) * f, Math.min(320, Math.max(258, y + (random() - 0.5) * 14)), (shock + (W - shock) * 2 * f) / total];
    });
    return dot([[-8, y, 0], [shock, y, shock / total], ...jitter], 5, lanePhase[i], 'f-wind', 2.2);
  });
  write('termination-shock', 470,
    text(0, 16, '1. Derselbe Ring wie im Spülbecken', 'f-title'),
    sink(82, 'f-zone-outer', burst(82, 104, 6, 46, 74, 60, 'f-inter')), circle(82, 104, 6, 'f-inter'),
    sink(262, 'f-zone-sheath', burst(262, 104, 8, 46, 74, 60, 'f-wind')), sun(262, 104, 6),
    mid(82, 198, 'Wasserstrahl'), mid(262, 198, 'Sonnenwind'),
    mid(172, 62, 'Ring', 'f-accent'), path('M156 62L120 78M188 62L224 78', 'f-lead'),
    path('M0 214H344', 'f-rule'),
    text(0, 238, '2. Voyager 2 fliegt hindurch', 'f-title'),
    clip('shock-lane', '<rect y="250" width="344" height="78" rx="4"/>', [rect(0, 250, shock, 78, 'f-zone-inner'), rect(shock, 250, W - shock, 78, 'f-zone-sheath'), lane]),
    path(`M${shock} 246V416`, 'f-light f-open'),
    text(0, 348, 'schnell und dünn', 'f-small'), text(W, 348, 'langsam, dichter, heißer', 'f-small', 'end'),
    path('M0 416H344', 'f-rule'),
    path(`M0 364H60V372H110V382H${shock}V400H344`, 'f-graph'),
    text(0, 382, '400'), text(112, 399, '300 km/s'), text(W - 4, 392, '150 km/s', '', 'end'),
    `<g>${transform('translate', ['0 0', '344 0'], 9, 0.25)}<g transform="translate(0 289)">${probeShape}</g></g>`,
    text(shock, 434, 'Termination Shock', 'f-accent', 'middle'),
    text(0, 434, 'Tempo'), text(0, 462, 'Schema. Zahlen von Voyager 2, 2007', 'f-small'),
  );
}

function heliopause() {
  const edge = 172;
  const [inY, inPhase, outY, outPhase] = [spread(16), spread(16), spread(90), spread(90)];
  const inside = range(16).map((i) => {
    const y = 42 + inY[i] * 90;
    return dot([[-6, y, 0], [edge - 10 - (i % 4) * 5, y, 0.6], [edge - 22 - (i % 4) * 5, y < 86 ? 26 : 148, 1]], 9, inPhase[i], 'f-wind', 2.4);
  });
  const outside = range(90).map((i) => {
    const y = 40 + outY[i] * 96;
    return dot([[W + 6, y, 0], [edge + 8 + (i % 5) * 6, y, 0.65], [edge + 18 + (i % 5) * 6, y < 86 ? 26 : 148, 1]], 16, outPhase[i], 'f-inter', 1.9);
  });
  const row = (y, label, d, cls) => [text(0, y - 34, label), path(`M0 ${y}H344`, 'f-rule'), path(d, cls)];
  write('heliopause', 416,
    clip('pause-lane', '<rect y="28" width="344" height="118" rx="4"/>', [rect(0, 28, edge, 118, 'f-zone-sheath'), rect(edge, 28, edge, 118, 'f-zone-outer'), inside, outside]),
    path(`M${edge} 28V392`, 'f-light f-open'),
    text(0, 16, 'Sonnenwind'), mid(edge, 16, 'Heliopause', 'f-accent'), text(W, 16, 'Raum der Sterne', '', 'end'),
    row(226, 'Teilchen von der Sonne', `M0 200H130Q160 200 ${edge} 222L190 225H344`, 'f-graph f-graph-sun'),
    row(302, 'Kosmische Strahlung', `M0 292H130Q160 290 ${edge} 274L190 270H344`, 'f-graph'),
    row(378, 'Dichte des Plasmas', `M0 376H150Q168 375 ${edge} 358L180 350H344`, 'f-graph f-graph-inter'),
    `<g>${transform('translate', ['12 0', '332 0'], 12, 0.3)}<g transform="translate(0 87)">${probeShape}</g><path class="f-axis" d="M0 160V378"/></g>`,
    text(W, 340, 'über 20-mal dichter', 'f-small', 'end'), text(0, 410, 'Schema, Kurven vereinfacht', 'f-small'),
  );
}

function cosmicRays() {
  const [x, y, r] = [172, 158, 104];
  // Zehn Teilchen: sieben prallen ab, drei kommen durch.
  const through = new Set([1, 5, 8]);
  const rays = range(10).map((i) => {
    const deg = i * 36 - 70;
    const from = polar(x, y, 205, deg);
    const hit = polar(x, y, r, deg);
    const passes = through.has(i);
    const end = passes ? polar(x, y, 30, deg + 25) : polar(x, y, 205, deg + 38);
    return [path(`M${from.map(n).join(' ')}L${hit.map(n).join(' ')}L${end.map(n).join(' ')}`, passes ? 'f-trace f-trace-in' : 'f-trace'), dot([[...from, 0], [...hit, 0.5], [...end, 1]], 5, (i * 0.37) % 1, passes ? 'f-mark' : 'f-inter', 3.6)];
  });
  write('cosmic-rays', 372,
    clip('ray-sky', '<rect width="344" height="316"/>', [rect(0, 0, W, 316, 'f-zone-outer'), circle(x, y, r, 'f-zone-sheath f-edge'), rays]),
    sun(x, y, 9), circle(x + 26, y + 8, 4, 'f-inter f-outline'), text(x + 34, y + 13, 'Erde'), mid(x, y + 84, 'Heliosphäre'),
    circle(6, 336, 4, 'f-inter'), text(18, 340, 'abgelenkt: mehr als 7 von 10'),
    circle(6, 360, 4, 'f-mark'), text(18, 364, 'dringt ein: weniger als 3 von 10'),
  );
}

function plasmaTone() {
  // Dichte Ladungswolken schwingen schneller, so wie eine straffe Saite.
  const box = (x, count, dur, cls, [px, py] = [spread(count), spread(count)]) => clip(`tone-${x}`, `<rect x="${x}" y="28" width="160" height="96" rx="4"/>`, [rect(x, 28, 160, 96, cls),
    `<g>${transform('translate', ['-7 0', '7 0', '-7 0'], dur, 0, SMOOTH(2))}${range(count).map((i) => circle(x + 8 + px[i] * 144, 36 + py[i] * 80, 2.6, cls === 'f-zone-sheath' ? 'f-wind' : 'f-inter')).join('')}</g>`]);
  const wave = (x, y, w, period, a, cls) => path(`M${x} ${y}${range(Math.round(w / (period / 2))).map((i) => `q${n(period / 4)} ${i % 2 ? a : -a} ${n(period / 2)} 0`).join('')}`, cls);
  const roll = (x, period, dur, cls) => clip(`roll-${x}`, `<rect x="${x}" y="136" width="160" height="56"/>`, `<g>${transform('translate', ['0 0', `${-period} 0`], dur)}${wave(x, 164, 320, period, 34, cls)}</g>`);
  write('plasma-tone', 330,
    text(0, 16, 'In der Blase der Sonne', 'f-title'), text(184, 16, 'Jenseits der Blase', 'f-title'),
    box(0, 7, 3.2, 'f-zone-sheath'), box(184, 90, 0.4, 'f-zone-outer'),
    roll(0, 160, 3.2, 'f-graph f-graph-sun'), roll(184, 20, 0.4, 'f-graph f-graph-inter'),
    text(0, 214, 'dünn: tiefer Ton'), text(184, 214, 'dicht: hoher Ton'),
    text(0, 232, 'um 300 Hertz', 'f-small'), text(184, 232, '2000 bis 3000 Hertz', 'f-small'),
    path('M0 246H344', 'f-rule'),
    text(0, 268, 'Das leise Dauersummen seit 2017', 'f-title'),
    clip('hum', '<rect y="278" width="344" height="30"/>', `<g>${transform('translate', ['0 0', '-12 0'], 0.8)}${wave(0, 293, 360, 12, 5, 'f-graph f-graph-inter')}</g>`),
    text(0, 324, 'Schema, in Zeitlupe', 'f-small'),
  );
}

function magneticBorder() {
  const needle = (x, y, deg, wobble, phase) => `<g transform="translate(${x} ${y})"><g>${transform('rotate', [deg - wobble, deg + wobble, deg - wobble], 3, phase, SMOOTH(2))}<path class="f-mark" d="M0 -4L15 0L0 4Z"/><path class="f-head" d="M0 -4L-15 0L0 4Z"/></g></g>`;
  const panel = (y, title, turn) => [
    text(0, y, title, 'f-title'), rect(0, y + 12, 172, 96, 'f-zone-sheath'), rect(172, y + 12, 172, 96, 'f-zone-outer'),
    range(3).map((r) => range(4).map((c) => needle(24 + c * 42, y + 32 + r * 28, -12, 4, (r + c) / 7))),
    range(3).map((r) => range(4).map((c) => needle(194 + c * 42, y + 32 + r * 28, turn, 4, (r + c) / 7))),
    path(`M172 ${y + 8}V${y + 112}`, 'f-light f-open'),
  ];
  write('magnetic-border', 306,
    panel(16, 'Erwartet: Das Feld dreht sich', 62), panel(154, 'Gemessen: fast dieselbe Richtung', -11),
    text(0, 284, 'innen'), mid(172, 284, 'Heliopause', 'f-accent'), text(W, 284, 'außen', '', 'end'),
    text(0, 302, 'Kompassnadeln als Bild für das Magnetfeld', 'f-small'),
  );
}

function particleWind() {
  const scene = (y, title, wind) => {
    const [x, c] = [172, y + 84];
    // Länge der Blätter: gezählte Teilchen je Blickrichtung. 180° zeigt in den Wind.
    const petals = range(8).map((i) => {
      const r = wind ? 30 + 18 * -Math.cos((i * 45 * Math.PI) / 180) : 30;
      const [a, b] = [polar(x, c, r, i * 45 - 20), polar(x, c, r, i * 45 + 20)];
      return path(`M${x} ${c}L${a.map(n).join(' ')}A${n(r)} ${n(r)} 0 0 1 ${b.map(n).join(' ')}Z`, 'f-petal');
    });
    const [flowX, flowY, phase] = [spread(34), spread(34), spread(34)];
    const flow = range(34).map((i) => {
      const py = y + 22 + flowY[i] * 124;
      const q = phase[i];
      if (wind) return dot([[-6, py, 0], [W + 6, py, 1]], 4.5, q, 'f-wind');
      const px = 8 + flowX[i] * 328;
      const go = range(5).map(() => [px + (random() - 0.5) * 34, py + (random() - 0.5) * 24]);
      return dot([...go, go[0]].map((p, k) => [...p, k / 5]), 5, q, 'f-wind');
    });
    const clipId = wind ? 'wind-on' : 'wind-off';
    return [text(0, y, title, 'f-title'), clip(clipId, `<rect y="${y + 12}" width="344" height="144" rx="4"/>`, [rect(0, y + 12, W, 144, 'f-zone-sheath'), flow]), petals,
      `<g transform="translate(${x} ${c})"><g>${transform('rotate', range(9).map((i) => i * 45), 8, 0, ' calcMode="discrete"')}<path class="f-light" d="M0 0H56"/><circle class="f-mark" cx="56" r="3"/></g></g>`, circle(x, c, 7, 'f-body')];
  };
  write('particle-wind', 372, arrowHead,
    scene(16, 'Mit Wind: vorn treffen mehr Teilchen ein', true), arrow('M14 46H74'),
    scene(198, 'Flaute 2010: überall gleich viele', false),
    text(0, 368, 'Blattlänge: Teilchen je Blickrichtung (Schema)', 'f-small'),
  );
}

// ---------- Planeten und Monde ----------
function tiltedMagnets() {
  const planet = (x, name, tilt, shift, label, cls) => {
    const r = 44;
    // Das Stauchen auf der Querachse wirkt wie eine Drehung um die senkrechte Achse.
    const spin = range(13).map((i) => `${n(Math.cos((i / 12) * 2 * Math.PI) || 0.01)} 1`);
    return [circle(x, 92, r, cls), path(`M${x} 30V154`, 'f-axis'),
      `<g transform="translate(${x} 92)"><g>${transform('scale', spin, 6)}<g transform="rotate(${tilt}) translate(${shift * r} 0)"><path class="f-lead" d="M0 -62V62"/><rect class="f-mark" x="-5" y="-26" width="10" height="26"/><rect class="f-head" x="-5" width="10" height="26"/></g></g></g>`,
      mid(x, 178, name, 'f-title'), mid(x, 196, label)];
  };
  write('tilted-magnets', 244,
    planet(56, 'Saturn', 0, 0, 'fast gerade', 'f-planet f-saturn'), planet(172, 'Uranus', 59, 0.33, '59° geneigt', 'f-planet f-uranus'), planet(288, 'Neptun', 47, 0.55, '47° geneigt', 'f-planet f-neptune'),
    path('M0 220H26', 'f-axis'), text(34, 224, 'Drehachse, hier immer senkrecht gezeichnet', 'f-small'),
    text(0, 241, 'Stab: Lage des Magnetfelds im Planeten', 'f-small'),
  );
}

function volcanoes() {
  const [ix, iy, ir] = [172, 356, 110];
  const plumePhase = spread(40);
  const plume = range(40).map((i) => {
    const s = ((i * 0.618) % 1) * 2 - 1;
    const arc = range(9).map((k) => { const t = k / 8; return [ix + 10 + s * 64 * t, iy - ir + 4 - 46 * 4 * t * (1 - t) * (0.72 + 0.28 * (1 - Math.abs(s))) + 9 * s * s * t, t]; });
    return dot(arc, 3.4, plumePhase[i], 'f-ash', 1.7);
  });
  // Die Bahn ist nicht genau rund. Nah am Jupiter wird Io stärker verformt.
  const orbit = range(17).map((i) => { const a = (i / 16) * 2 * Math.PI; return [204 + 92 * Math.cos(a), 88 + 46 * Math.sin(a), i / 16]; });
  const squash = range(17).map((i) => { const a = (i / 16) * 2 * Math.PI; const k = 0.5 - 0.5 * Math.cos(a); return `${n(1 + 0.35 * k)} ${n(1 - 0.2 * k)}`; });
  write('volcanoes', 372,
    text(0, 16, '1. Jupiter knetet seinen Mond Io', 'f-title'),
    '<ellipse class="f-search" cx="204" cy="88" rx="92" ry="46"/>', circle(168, 88, 30, 'f-planet f-jupiter'), path('M141 78H195M138 90H198M142 101H194', 'f-band'), text(204, 92, 'Jupiter'),
    `<g><animateMotion ${timing(8, 0.1)} calcMode="linear" values="${orbit.map(([x, y]) => `${n(x)},${n(y)}`).join(';')}"/><g>${transform('scale', squash, 8, 0.1)}${circle(0, 0, 10, 'f-planet f-io')}</g></g>`,
    text(312, 92, 'Io'), text(0, 62, 'Nah dran:'), text(0, 78, 'stark verformt'),
    path('M0 158H344', 'f-rule'),
    text(0, 182, '2. Die Reibung heizt Vulkane an', 'f-title'),
    clip('io-sky', '<rect y="194" width="344" height="156" rx="4"/>', [rect(0, 194, W, 156, 'f-night'), circle(ix, iy, ir, 'f-planet f-io'), '<ellipse class="f-vent" cx="182" cy="250" rx="9" ry="3"/>', plume]),
    path('M258 200H270M264 200V250M258 250H270', 'f-night-line'), text(276, 222, 'über', 'f-night-text'), text(276, 238, '300 km', 'f-night-text'),
    text(0, 368, 'Schema, Verformung stark übertrieben', 'f-small'),
  );
}

function planetHeat() {
  const planet = (y, name, cls, bars, outs) => {
    const sunRays = range(3).map((i) => dot([[0, y + 30 + i * 16, 0], [92, y + 30 + i * 16, 1]], 2.4, i / 3, 'f-sun', 3));
    // Abgestrahlte Wärme: Zahl der Punkte im Verhältnis zur Einstrahlung.
    const heat = range(outs).map((i) => { const deg = -60 + (120 * (i + 0.5)) / outs; return dot([[...polar(132, y + 46, 36, deg), 0], [...polar(132, y + 46, 84, deg), 1]], 2.4, (i * 0.618) % 1, 'f-mark', 3); });
    return [text(0, y, name, 'f-title'), sunRays, heat, circle(132, y + 46, 36, cls), text(0, y + 96, 'Sonnenlicht', 'f-small'), text(112, y + 96, 'Wärme', 'f-small'),
      bars.map(([label, v, c], i) => [text(228, y + 14 + i * 34, label, 'f-small'), rect(228, y + 19 + i * 34, v * 40, 9, c)])];
  };
  write('planet-heat', 264,
    planet(16, 'Neptun', 'f-planet f-neptune', [['hinein: 1', 1, 'f-sun'], ['hinaus: 2,6', 2.61, 'f-mark']], 8),
    path('M0 126H344', 'f-rule'),
    planet(150, 'Uranus', 'f-planet f-uranus', [['hinein: 1', 1, 'f-sun'], ['Voyager 2: 1,06', 1.06, 'f-mark'], ['Studie 2025: 1,15', 1.15, 'f-mark']], 3),
  );
}

function starFlicker() {
  // Durchlässigkeit der Ringstücke: 1 ist eine Lücke, 0 ist dicht.
  const bands = [[40, 1], [22, 0.55], [10, 0.25], [26, 0.6], [8, 0.95], [34, 0.12], [12, 0.35], [30, 0.1], [18, 0.9], [26, 0.5], [6, 0.95], [30, 0.45], [42, 0.97], [40, 1]];
  let x = 0;
  const stops = [];
  const rings = [];
  let curve = '';
  for (const [w, t] of bands) {
    if (t < 1) rings.push(`<rect class="f-ring" x="${x}" y="88" width="${w}" height="26" opacity="${n(1 - t)}"/>`);
    curve += `${x ? 'L' : 'M'}${x} ${n(248 - t * 54)}L${x + w} ${n(248 - t * 54)}`;
    stops.push([x / W, t], [(x + w) / W, t]);
    x += w;
  }
  const times = stops.map(([s], i) => +(i === 0 ? 0 : i === stops.length - 1 ? 1 : s).toFixed(4));
  write('star-flicker', 290,
    clip('ring-sky', '<rect width="344" height="172" rx="4"/>', [rect(0, 0, W, 172, 'f-night'), range(18).map((i) => `<circle class="f-night-star" cx="${n(((i * 0.618) % 1) * W)}" cy="${n(8 + ((i * 0.755) % 1) * 156)}" r=".9"/>`),
      `<g>${transform('translate', ['0 0', '344 0'], 16, 0.35)}<path class="f-beam" d="M0 30V101"/><path class="f-beam" d="M0 101V150">${animate('opacity', stops.map((s) => n(0.12 + 0.88 * s[1])), 16, 0.35, times)}</path><path class="f-star" d="M0 17L3 27L13 30L3 33L0 43L-3 33L-13 30L-3 27Z"/></g>`, rings]),
    `<g>${transform('translate', ['0 0', '344 0'], 16, 0.35)}<g transform="translate(0 156) rotate(90) scale(.7)">${probeShape}</g><path class="f-axis" d="M0 178V248"/></g>`,
    text(8, 74, 'Saturnringe', 'f-night-text'), path('M0 248H344', 'f-rule'), path(curve, 'f-graph'),
    text(0, 268, 'Helligkeit des Sterns hinter den Ringen'), text(0, 286, 'Schema, kein echter Messverlauf', 'f-small'),
  );
}

function uvGlow() {
  const jupiter = (x) => [circle(x, 92, 26, 'f-planet f-jupiter'), path(`M${x - 24} 84H${x + 24}M${x - 26} 94H${x + 26}M${x - 23} 103H${x + 23}`, 'f-band')];
  const ring = (x, part) => path(part === 'back' ? `M${x - 66} 92A66 20 0 0 1 ${x + 66} 92` : `M${x - 66} 92A66 20 0 0 0 ${x + 66} 92`, 'f-uv');
  const io = (x, front) => {
    const stops = range(17).map((i) => { const a = (i / 16) * 2 * Math.PI; return `${n(x + 66 * Math.cos(a))},${n(92 + 20 * Math.sin(a))}`; });
    const half = front ? ['1', '0', '1'] : ['0', '1', '0'];
    return `<g class="f-planet f-io"><circle r="4"><animateMotion ${timing(9, 0.1)} calcMode="linear" values="${stops.join(';')}"/><animate attributeName="opacity" calcMode="discrete" values="${half.slice(0, 2).join(';')}" keyTimes="0;0.5" ${timing(9, 0.1)}/></circle></g>`;
  };
  const view = (x, uv) => clip(`uv-${x}`, `<rect x="${x}" y="28" width="166" height="128" rx="4"/>`, [rect(x, 28, 166, 128, 'f-night'), uv ? `<g>${animate('opacity', [0.75, 1, 0.75], 5)}${ring(x + 83, 'back')}</g>` : '', io(x + 83, false), jupiter(x + 83),
    uv ? `<g>${animate('opacity', [0.75, 1, 0.75], 5)}${ring(x + 83, 'front')}<path class="f-aurora" d="M${x + 72} 70Q${x + 83} 62 ${x + 94} 70M${x + 72} 114Q${x + 83} 122 ${x + 94} 114"/></g>` : '', io(x + 83, true)]);
  const line = (x, label, c) => [path(`M${x} 196V232`, `f-spectral${c}`), mid(x, 250, label)];
  write('uv-glow', 290,
    text(0, 16, 'Für unser Auge', 'f-title'), text(178, 16, 'Im Ultraviolett', 'f-title'), view(0, false), view(178, true),
    text(0, 184, 'Jedes Element leuchtet in eigenen Linien:'),
    rect(0, 196, W, 36, 'f-night'), line(50, 'Schwefel', ''), line(66, '', ''), line(128, '', ' f-oxygen'), line(168, 'Sauerstoff', ' f-oxygen'), line(292, 'Wasserstoff', ' f-hydrogen'),
    text(0, 282, 'Schema, Linien nicht an echter Stelle', 'f-small'),
  );
}

function radioClock() {
  const period = 4;
  const flash = (inner) => `<g opacity="0">${animate('opacity', [1, 1, 0, 0], period, 0, [0, 0.08, 0.3, 1])}${inner}</g>`;
  const waves = range(3).map((i) => path(`M${104 + i * 26} ${44 - i * 8}Q${122 + i * 30} ${62 - i * 2} ${116 + i * 30} ${86 + i * 6}`, 'f-light')).join('');
  const spot = range(17).map((i) => { const a = (i / 16) * 2 * Math.PI; return `${n(74 + 38 * Math.sin(a))},${n(94 + 9 * Math.cos(a))}`; });
  const pulse = (x) => `M${x} 236L${x + 4} 236L${x + 9} 192L${x + 13} 236`;
  write('radio-clock', 300,
    circle(74, 88, 42, 'f-planet f-saturn'), '<ellipse class="f-ring-line" cx="74" cy="88" rx="68" ry="15"/>', path('M32 88A42 42 0 0 1 116 88Z', 'f-planet f-saturn'),
    path('M74 32V150', 'f-axis'), flash(circle(74, 48, 7, 'f-mark') + waves),
    `<circle class="f-head" r="4"><animateMotion ${timing(period, 0)} calcMode="linear" values="${spot.join(';')}"/>${`<animate attributeName="opacity" calcMode="discrete" values="1;0;1" keyTimes="0;0.25;0.75" ${timing(period, 0)}/>`}</circle>`,
    probe(292, 88, 1.3), mid(74, 166, 'Saturn'), mid(292, 128, 'Voyager hört zu'),
    clip('radio-strip', '<rect y="184" width="344" height="54"/>', `<g>${transform('translate', ['0 0', '-100 0'], period)}${path(range(6).map((i) => pulse(i * 100 - 60 + 292 - 200)).join('') , 'f-graph')}</g>`),
    path('M0 236H344', 'f-rule'),
    text(0, 258, 'Abstand der Pulse: eine Umdrehung,'), text(0, 275, '10 Stunden 39 Minuten', 'f-accent'), text(0, 295, 'Schema, stark beschleunigt', 'f-small'),
  );
}

heliosphere(); terminationShock(); heliopause(); cosmicRays(); plasmaTone(); magneticBorder(); particleWind();
tiltedMagnets(); volcanoes(); planetHeat(); starFlicker(); uvGlow(); radioClock();
