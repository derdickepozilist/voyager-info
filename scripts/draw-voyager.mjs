// Zeichnet die Voyager-Sonde als SVG. Aufruf: npm run draw
//
// Alle Maße stehen in Metern und werden senkrecht (ohne Perspektive) auf die
// Bildebene projiziert. 1 m = 100 SVG-Einheiten, der Ursprung ist die Mitte der
// Busunterseite. Achsen: +z zur Erde (Blickrichtung der Schüssel), +x zum
// Instrumentenausleger, -x zum RTG-Ausleger.
//
// [Q] = Maß aus der NASA-Pressemappe Voyager 1 Saturn (1980), NTRS 19810001583
// [A] = Annahme, weil die geprüften Quellen das Maß nicht nennen
import { writeFileSync } from 'node:fs';

// ---------- Maße ----------
const BUS = { apothem: 1.78 / 2, height: 0.47 }; // [Q]
const DISH = {
  radius: 3.66 / 2, // [Q]
  supportRadius: 1.78 / 2, // [Q] Stützring, 178 cm
  depth: 0.6736, // [Q] DESCANSO 8, Abb. 3-14
  vertexZ: 0.86, // [A] Abstand des Scheitels von der Busunterseite
  focus: 1.2351, // [Q] DESCANSO 8, Abb. 3-14, dort sitzt die S-Band-Speisung
  sub: { radius: 0.3205, apex: 1.1303, rise: 0.1225 }, // [Q] DESCANSO 8, Abb. 3-14
  horn: { top: 0.505, radius: 0.0623 }, // [Q] DESCANSO 8, Abb. 3-14 und S. 144
  lga: { z: 1.598, radius: 0.076, feed: 0.0343, depth: 0.0432 }, // [Q] DESCANSO 8, S. 149
};
const RTG = { radius: 0.406 / 2, length: 0.51, count: 3 }; // [Q]
const SCIENCE_BOOM = 2.3; // [Q]
const MAG = { length: 13, innerSensor: 7, canisterRadius: 0.228 / 2, canisterLength: 0.66 }; // [Q]
const WHIP = 10; // [Q] zwei Antennen im rechten Winkel
const RECORD_RADIUS = 0.3048 / 2; // [Q] 12 Zoll, NASA „Making of the Golden Record“

// Richtungen der Ausleger: dass RTG und Instrumente sich gegenüberliegen und die
// Antennen einen rechten Winkel bilden, ist belegt [Q]. Die genauen Winkel sind [A].
const DIR = {
  rtg: unit([-0.985, 0, -0.17]),
  mag: unit([-0.77, 0.64, 0]),
  whipA: unit([-0.93, -0.2, -0.31]),
};
DIR.whipB = perpendicular([0.25, 0.2, -0.9], DIR.whipA);

// ---------- Vektoren und Projektion ----------
function add(a, b, s = 1) { return [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s]; }
function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
function cross(a, b) {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}
function unit(a) { const l = Math.hypot(...a); return a.map((v) => v / l); }
function perpendicular(a, to) { return unit(add(a, to, -dot(a, to))); }
const lerp = (a, b, t) => add(a, add(b, a, -1), t);

const AZ = (20 * Math.PI) / 180;
const EL = (24 * Math.PI) / 180;
const RIGHT = [Math.cos(AZ), Math.sin(AZ), 0];
const AWAY = [-Math.sin(AZ), Math.cos(AZ), 0];
const UP = add([0, 0, Math.cos(EL)], AWAY, Math.sin(EL));
const VIEW = add([0, 0, Math.sin(EL)], AWAY, -Math.cos(EL)); // zum Betrachter
const LIGHT = unit(add(add([0, 0, 0.9], RIGHT, -0.55), AWAY, -0.6));

const S = 100;
const n = (v) => String(+v.toFixed(3));
const P = (p) => [dot(p, RIGHT) * S, -dot(p, UP) * S];
const xy = (q) => `${n(q[0])} ${n(q[1])}`;
const deg = (r) => (r * 180) / Math.PI;

// ---------- Farben ----------
const INK = '#26323a';
function tone(hex, k) {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const t = k >= 1 ? [255, 255, 255] : [20, 30, 38];
  const a = Math.min(1, Math.abs(k - 1));
  return '#' + c.map((v, i) => Math.round(v + (t[i] - v) * a).toString(16).padStart(2, '0')).join('');
}
const lit = (normal) => 0.52 + 0.5 * Math.max(0, dot(unit(normal), LIGHT));

// ---------- Grundformen ----------
// Die Klasse "ink" hält die Kontur in jeder Zoomstufe gleich dünn (siehe style.css).
const OUT = `class="ink" stroke="${INK}" stroke-linejoin="round"`;
const poly = (pts, fill, extra = OUT) =>
  `<path d="M${pts.map((p) => xy(P(p))).join('L')}Z" fill="${fill}" ${extra}/>`;

function ellipseOf(axis, r) {
  const d = unit(axis);
  const a = [dot(d, RIGHT), -dot(d, UP)];
  const flat = Math.hypot(...a) < 1e-9;
  return { rx: r * S * Math.abs(dot(d, VIEW)), ry: r * S, rot: flat ? 0 : deg(Math.atan2(a[1], a[0])) };
}
function disc(c, axis, r, fill, extra = OUT) {
  const q = P(c);
  const e = ellipseOf(axis, r);
  return `<ellipse rx="${n(e.rx)}" ry="${n(e.ry)}" transform="translate(${xy(q)}) rotate(${n(e.rot)})" fill="${fill}" ${extra}/>`;
}

const gradients = new Map();
// Zylinder oder Kegelstumpf von a nach b, quer zur Achse schattiert.
function tube(a, b, ra, rb, color, { cap = color, extra = OUT } = {}) {
  const axis = unit(add(b, a, -1));
  const A = P(a);
  const B = P(b);
  const len = Math.hypot(B[0] - A[0], B[1] - A[1]);
  const t = [(B[0] - A[0]) / len, (B[1] - A[1]) / len];
  const m = [-t[1], t[0]];
  const at = (q, r) => [q[0] + m[0] * r * S, q[1] + m[1] * r * S];
  const ea = ellipseOf(axis, ra);
  const eb = ellipseOf(axis, rb);
  const r = Math.max(ra, rb);
  const g0 = at(A, r);
  const g1 = at(A, -r);
  const key = `${color}|${xy(g0)}|${xy(g1)}`;
  if (!gradients.has(key)) {
    const side = m[0] * dot(LIGHT, RIGHT) - m[1] * dot(LIGHT, UP) > 0;
    const stops = side ? [1.12, 1.3, 0.95, 0.6] : [0.6, 0.95, 1.3, 1.12];
    gradients.set(key, { id: `g${gradients.size}`, g0, g1, stops: stops.map((k) => tone(color, k)) });
  }
  const fill = `url(#${gradients.get(key).id})`;
  const body =
    `<path d="M${xy(at(A, ra))}L${xy(at(B, rb))}` +
    `A${n(eb.rx)} ${n(eb.ry)} ${n(eb.rot)} 0 0 ${xy(at(B, -rb))}L${xy(at(A, -ra))}` +
    `A${n(ea.rx)} ${n(ea.ry)} ${n(ea.rot)} 0 0 ${xy(at(A, ra))}Z" fill="${fill}" ${extra}/>`;
  const front = dot(axis, VIEW) > 0;
  return body + disc(front ? b : a, axis, front ? rb : ra, tone(cap, lit(front ? axis : axis.map((v) => -v)) + 0.1), extra);
}

// Quader: Mitte, zwei Achsrichtungen, Kantenlängen.
function box(c, ux, uz, size, color) {
  const x = unit(ux);
  const z = perpendicular(uz, x);
  const y = cross(z, x);
  const ax = [x, y, z];
  let out = '';
  for (let i = 0; i < 3; i++) {
    const s = dot(ax[i], VIEW) >= 0 ? 1 : -1;
    const [u, v] = [ax[(i + 1) % 3], ax[(i + 2) % 3]];
    const [hu, hv] = [size[(i + 1) % 3] / 2, size[(i + 2) % 3] / 2];
    const o = add(c, ax[i], (s * size[i]) / 2);
    const corners = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([p, q]) => add(add(o, u, p * hu), v, q * hv));
    out += poly(corners, tone(color, lit(ax[i].map((w) => w * s)) + 0.05));
  }
  return out;
}

// Streben eines Fachwerks: dunkle Kontur, heller Kern, beide in echter Dicke.
function struts(segments, d, color = '#d9d6cb') {
  const path = segments.map(([a, b]) => `M${xy(P(a))}L${xy(P(b))}`).join('');
  const line = (c, w) => `<path d="${path}" fill="none" stroke="${c}" stroke-width="${n(w)}" stroke-linecap="round"/>`;
  return line(INK, d * S + 0.5) + line(color, d * S - 0.2);
}
const hair = (a, b, color = INK) =>
  `<path class="hairline" d="M${xy(P(a))}L${xy(P(b))}" fill="none" stroke="${color}"/>`;
const hit = (a, b, w = 0.35) =>
  `<path class="hit" d="M${xy(P(a))}L${xy(P(b))}" fill="none" stroke="transparent" stroke-width="${n(w * S)}" stroke-linecap="round"/>`;

// Ausleger mit drei Längsgurten und Diagonalen.
function lattice(a, b, r, bays, d, color) {
  const axis = unit(add(b, a, -1));
  const u = perpendicular(Math.abs(axis[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1], axis);
  const v = cross(axis, u);
  const node = (i, k) => {
    const w = (k * 2 * Math.PI) / 3 + 0.35;
    return add(add(lerp(a, b, i / bays), u, r * Math.cos(w)), v, r * Math.sin(w));
  };
  const seg = [];
  for (let k = 0; k < 3; k++) {
    seg.push([node(0, k), node(bays, k)]);
    for (let i = 0; i <= bays; i++) seg.push([node(i, k), node(i, (k + 1) % 3)]);
    for (let i = 0; i < bays; i++) seg.push([node(i, k), node(i + 1, (k + 1) % 3)]);
  }
  return struts(seg, d, color);
}

// Punkt fester Bildschirmgröße, der den Betriebszustand zeigt.
const marker = (p) => ['marker-edge', 'marker'].map((c) => `<path class="${c}" d="M${xy(P(p))}h0"/>`).join('');

// ---------- Bauteile ----------
const C = (z) => [0, 0, z];
const busR = BUS.apothem / Math.cos(Math.PI / 10);
const corner = (k, z, r = busR) => {
  const w = ((k + 0.5) * Math.PI) / 5;
  return [r * Math.cos(w), r * Math.sin(w), z];
};

function magnetometerBoom() {
  const base = [-1.25, 0.42, 0.2];
  const mouth = add(base, DIR.mag, MAG.canisterLength);
  const end = add(base, DIR.mag, MAG.length);
  const inner = add(base, DIR.mag, MAG.innerSensor);
  const sensor = (p) => box(p, DIR.mag, [0, 0, 1], [0.16, 0.14, 0.14], '#e6e2d4');
  const boom =
    hit(base, end, 0.5) + hair(base, end) +
    struts([[[-0.85, 0.28, 0.4], base], [[-0.85, 0.28, 0.05], base], [[-0.85, 0.28, 0.4], mouth]], 0.03) +
    lattice(mouth, end, 0.11, 91, 0.008, '#cbb679') + // [Q] 91 Felder, Durchmesser etwa 23 cm
    tube(base, mouth, MAG.canisterRadius, MAG.canisterRadius, '#b9bfc0');
  return [['magnetometer-boom', boom], ['magnetometer', sensor(inner) + sensor(end) + marker(inner) + marker(end)]];
}

function rtg() {
  const root = [-0.89, 0, 0.16];
  const start = add(root, DIR.rtg, 0.95);
  let out = hit(root, add(start, DIR.rtg, 1.75), 0.45);
  const legs = [[-0.86, 0.27, 0.42], [-0.86, -0.27, 0.42], [-0.86, 0.27, 0.04], [-0.86, -0.27, 0.04]];
  out += struts(legs.map((l) => [l, start]), 0.045);
  out += struts([[lerp(legs[0], start, 0.5), lerp(legs[1], start, 0.5)], [lerp(legs[2], start, 0.5), lerp(legs[3], start, 0.5)]], 0.03);
  const side = perpendicular(add([0, 0, 1], VIEW, 0.2), DIR.rtg);
  const units = [];
  for (let i = 0; i < RTG.count; i++) {
    const a = add(start, DIR.rtg, 0.04 + i * (RTG.length + 0.06));
    const b = add(a, DIR.rtg, RTG.length);
    let u = tube(add(a, DIR.rtg, -0.05), add(b, DIR.rtg, 0.03), 0.11, 0.11, '#6d7372');
    u += tube(a, b, 0.145, 0.145, '#59605f');
    // Kühlrippen reichen bis zum belegten Außendurchmesser.
    const third = cross(DIR.rtg, side);
    for (const w of [0, 60, 120, 180, 240, 300].map((d) => ((d + 15) * Math.PI) / 180)) {
      const ray = add(side.map((v) => v * Math.cos(w)), third, Math.sin(w));
      if (dot(ray, VIEW) < -0.35) continue;
      const p = (q, r) => add(q, ray, r);
      u += poly([p(a, 0.14), p(a, RTG.radius), p(b, RTG.radius), p(b, 0.14)], tone('#7d8583', lit(cross(ray, DIR.rtg)) + 0.25));
    }
    units.push(u);
  }
  // Der äußerste Generator liegt am weitesten weg und wird zuerst gezeichnet.
  return out + units.reverse().join('');
}

function antennas() {
  // Die Antennen sitzen außerhalb des oberen Rings [Q], die genaue Stelle ist [A].
  const root = [-1.0, -0.32, 0.4];
  const ends = [DIR.whipA, DIR.whipB].map((d) => add(root, d, WHIP));
  const whips =
    ends.map((e) => hit(root, e, 0.4) + hair(root, e) + struts([[root, e]], 0.0127, '#c9b27a')).join('') +
    struts([[[-0.83, -0.27, 0.4], root]], 0.05);
  // Beide Instrumente teilen sich die Antennen und sitzen nebeneinander [Q].
  const unitBox = (p, color) => box(p, [1, 0, 0], [0, 0, 1], [0.15, 0.15, 0.15], color) + marker(p);
  return [
    ['radio-astronomy-antennas', whips],
    ['planetary-radio-astronomy', unitBox(add(root, [-0.08, 0, 0]), '#c7cbc8')],
    ['plasma-wave', unitBox(add(root, [0.08, -0.02, -0.17]), '#d8d3c2')],
  ];
}

function bus() {
  let out = '';
  // Streben zum Antrieb und Kalibrierplatte mit 0,36 m² [Q], Lage [A]
  const plate = [0.3, -0.3, -0.62];
  out += struts([[corner(7, 0), plate], [corner(8, 0), plate], [corner(9, 0), plate]], 0.03);
  out += box(plate, [1, 0.3, 0], [0, 0, 1], [0.6, 0.03, 0.6], '#e9e6da');
  out += poly([...Array(10).keys()].map((k) => corner(k, BUS.height)), '#8d9492');
  const faces = [...Array(10).keys()]
    .map((k) => ({ k, w: ((k + 1) * Math.PI) / 5 }))
    .map((f) => ({ ...f, normal: [Math.cos(f.w), Math.sin(f.w), 0] }))
    .filter((f) => dot(f.normal, VIEW) > 0)
    .sort((a, b) => dot(a.normal, VIEW) - dot(b.normal, VIEW));
  for (const { k, normal } of faces) {
    const q = (u, z) => add(lerp(corner(k, 0), corner(k + 1, 0), u), [0, 0, z * BUS.height]);
    out += poly([q(0, 0), q(1, 0), q(1, 1), q(0, 1)], tone('#4c5557', lit(normal) + 0.3));
    out += poly([q(0.09, 0.1), q(0.91, 0.1), q(0.91, 0.9), q(0.09, 0.9)], tone('#5f696a', lit(normal) + 0.3), `stroke="${INK}" stroke-width="0.5"`);
    if (k !== 6) {
      // Lamellen zur Temperaturregelung, vereinfacht [A]
      for (let i = 0; i < 8; i++) {
        const z = 0.18 + i * 0.083;
        out += poly([q(0.17, z), q(0.83, z), q(0.83, z + 0.05), q(0.17, z + 0.05)], tone('#aeb7b6', lit(normal) + 0.15), `stroke="${INK}" stroke-width="0.25"`);
      }
    }
  }
  // Steuerdüsen an der Unterkante, vereinfacht [A]
  for (const k of [5, 7, 9]) {
    const a = add(corner(k, 0.02), VIEW, 0.02);
    out += tube(a, add(a, [0, 0, -0.11]), 0.016, 0.034, '#b8a06a');
  }
  return out;
}

function goldenRecord() {
  const w = (7 * Math.PI) / 5; // Seite 7 des Zehnecks [A]
  const normal = [Math.cos(w), Math.sin(w), 0];
  const c = add(C(BUS.height / 2), normal, BUS.apothem + 0.012);
  let out = disc(c, normal, RECORD_RADIUS + 0.012, '#8a6a20');
  out += disc(add(c, normal, 0.008), normal, RECORD_RADIUS, 'url(#gold)');
  for (const r of [0.125, 0.1, 0.055]) out += disc(add(c, normal, 0.008), normal, r, 'none', 'stroke="#7d5c14" stroke-width="0.3"');
  return out + disc(add(c, normal, 0.008), normal, 0.01, '#5e450f', '');
}

const platform = [BUS.apothem + SCIENCE_BOOM, 0, 0.1];
function scienceBoom() {
  const a = [0.89, 0, 0.3];
  const b = [platform[0] - 0.12, 0, 0.18];
  const out = hit(a, b, 0.5) + lattice(a, b, 0.17, 7, 0.022, '#dcd9cc');
  // Höhenstrahlungs- und Teilchendetektor sitzen sich in der Mitte des Auslegers
  // gegenüber, das Plasma-Instrument weiter außen [Q]. Formen und Seiten sind [A].
  const on = (t, dy, dz) => add(lerp(a, b, t), [0, dy, dz]);
  const lecp = on(0.5, 0.3, 0.16);
  const crs = on(0.5, -0.3, 0.02);
  const pls = on(0.84, 0, 0.27);
  return [
    ['low-energy-particles',
      box(lecp, [1, 0, 0], [0, 0, 1], [0.24, 0.22, 0.22], '#c9ceca') +
      tube(add(lecp, [0, 0, 0.11]), add(lecp, [0, 0, 0.24]), 0.07, 0.07, '#8f9896', { cap: '#39434a' }) + marker(lecp)],
    ['science-boom', out],
    ['cosmic-ray',
      box(crs, [1, 0, 0], [0, 0, 1], [0.26, 0.2, 0.22], '#d8d3c2') +
      tube(add(crs, [0.02, -0.1, 0.05]), add(crs, [0.02, -0.24, 0.05]), 0.05, 0.065, '#a9b0ae', { cap: '#39434a' }) + marker(add(crs, [0, 0, -0.05]))],
    ['plasma-science',
      box(pls, [1, 0, 0], [0, 0, 1], [0.2, 0.2, 0.2], '#dfdac8') +
      tube(add(pls, [0, 0, 0.1]), add(pls, [0, 0, 0.19]), 0.09, 0.11, '#b9a468', { cap: '#6b5a2a' }) + marker(pls)],
  ];
}

function scanPlatform() {
  const look = unit([0.35, -0.9, -0.12]); // Blickrichtung der Instrumente [A]
  const side = unit(cross(look, [0, 0, 1]));
  const at = (s, l, z) => add(add(add(platform, side, s), look, l), [0, 0, z]);
  const scope = (s, z, l0, l1, r, color, cap = '#1c262c') =>
    tube(at(s, l0, z), at(s, l1, z), r, r, color, { cap }) + disc(at(s, l1 + 0.001, z), look, r * 0.8, cap, '');
  const bench = tube(at(0, 0, 0.16), at(0, 0, 0.3), 0.1, 0.1, '#9da5a3') + box(at(0, 0, 0), side, [0, 0, 1], [0.72, 0.34, 0.28], '#c5cac6');
  return [
    ['scan-platform', bench],
    // Telekamera und Weitwinkelkamera
    ['imaging-science',
      scope(-0.24, 0.3, -0.35, 0.5, 0.115, '#e7e4d9') + scope(0.02, 0.27, -0.25, 0.27, 0.085, '#d6d4c9') + marker(at(-0.24, 0.2, 0.42))],
    // Infrarotinstrument mit eigenem Spiegel von 0,5 m [A]
    ['infrared-spectrometer',
      tube(at(0.26, 0.02, -0.14), at(0.26, 0.3, -0.14), 0.13, 0.25, '#d9c48a', { cap: '#c3cbc9' }) +
      disc(at(0.26, 0.31, -0.14), look, 0.07, '#6f7977') + marker(at(0.26, 0.31, -0.14))],
    ['photopolarimeter', scope(-0.22, -0.16, -0.15, 0.34, 0.07, '#bcc2bf') + marker(at(-0.22, 0.2, -0.12))],
    ['ultraviolet-spectrometer', box(at(-0.02, 0.18, -0.2), look, [0, 0, 1], [0.42, 0.13, 0.13], '#a8afad') + marker(at(-0.02, 0.39, -0.2))],
  ];
}

const V = C(DISH.vertexZ);
const k = DISH.depth / DISH.radius ** 2;
const onDish = (r, w) => [r * Math.cos(w), r * Math.sin(w), DISH.vertexZ + k * r * r];

function highGainAntenna() {
  const Z = [0, 0, 1];
  let out = '';
  // Fachwerk zwischen Bus und Stützring
  const ring = (i) => onDish(DISH.supportRadius, (i * Math.PI) / 5);
  const seg = [];
  for (let i = 0; i < 10; i++) seg.push([corner(i, BUS.height), ring(i)], [corner(i, BUS.height), ring(i + 1)]);
  out += struts(seg, 0.028);
  // Rückseite: Der Umriss eines Paraboloids ist in dieser Projektion selbst eine
  // Parabel und damit exakt eine quadratische Bézierkurve.
  const d0 = -Math.tan(EL) / (2 * k);
  const e = Math.sqrt(DISH.radius ** 2 - d0 ** 2);
  const sil = (x) => add(add(C(DISH.vertexZ + k * (x * x + d0 * d0)), RIGHT, x), AWAY, d0);
  const [l, r, m] = [P(sil(-e)), P(sil(e)), P(sil(0))];
  const rim = C(DISH.vertexZ + DISH.depth);
  out += `<path d="M${xy(l)}Q${n(m[0])} ${n(2 * m[1] - l[1])} ${xy(r)}Z" fill="url(#dish-back)" ${OUT}/>`;
  out += disc(rim, Z, DISH.radius, '#f7f5ee');
  out += disc(add(rim, Z, -0.012), Z, DISH.radius - 0.03, 'url(#dish-front)', `stroke="${INK}" stroke-width="0.35"`);
  // Stützring und Mitte zeichnen sich auf der Vorderseite nur schwach ab.
  const ringAt = (q) => disc(C(DISH.vertexZ + k * q * q), Z, q, 'none', 'stroke="#8b9694" stroke-width="0.4" opacity="0.6"');
  out += ringAt(DISH.supportRadius) + ringAt(0.3);
  // Ausschnitt für den Sonnensensor [Q], Lage [A]
  const w = 0.55 + AZ;
  out += poly([onDish(1.02, w - 0.05), onDish(1.2, w - 0.045), onDish(1.2, w + 0.045), onDish(1.02, w + 0.05)], '#39454b');
  // X-Band-Horn in der Mitte [Q]
  out += tube(V, add(V, Z, DISH.horn.top - 0.29), 0.026, 0.026, '#cfd3cf');
  out += tube(add(V, Z, DISH.horn.top - 0.29), add(V, Z, DISH.horn.top), 0.026, DISH.horn.radius, '#cfd3cf', { cap: '#39454b' });
  // Streben ab dem halben Radius, 1,9 cm dick [Q], die Zahl drei ist vereinfacht [A]
  const { sub } = DISH;
  const edge = DISH.vertexZ + sub.apex + sub.rise;
  const legs = [90, 210, 330].map((a) => (a * Math.PI) / 180 + AZ);
  const leg = (a) => [onDish(DISH.radius / 2, a), [sub.radius * Math.cos(a), sub.radius * Math.sin(a), edge]];
  out += struts([leg(legs[0])], 0.019, '#efede4');
  // Subreflektor, zur Schüssel hin gewölbt, als Kegelstumpf vereinfacht
  out += tube(C(DISH.vertexZ + sub.apex), C(edge), 0.09, sub.radius, '#e9e6db', { cap: '#f2efe6' });
  out += struts([leg(legs[1]), leg(legs[2])], 0.019, '#efede4');
  return out;
}

function lowGainAntenna() {
  const { z, radius, feed, depth } = DISH.lga;
  const at = (h) => C(DISH.vertexZ + h);
  // Mast zwischen S-Band-Speisung und Antenne [A]
  return (
    tube(at(DISH.sub.apex + DISH.sub.rise), at(DISH.focus + depth), feed, feed, '#c2c8c5') +
    tube(at(DISH.focus + depth), at(z - depth), 0.022, 0.022, '#c2c8c5') +
    tube(at(z - depth), at(z), feed, feed, '#8f9896') +
    tube(at(z), at(z + 0.0127), radius, radius, '#dedbd0')
  );
}

// ---------- Ausgabe: Reihenfolge von hinten nach vorn ----------
const parts = [
  ...magnetometerBoom(),
  ['rtg', rtg()],
  ...antennas(),
  ['bus', bus()],
  ['golden-record', goldenRecord()],
  ...scienceBoom(),
  ...scanPlatform(),
  ['high-gain-antenna', highGainAntenna()],
  ['low-gain-antenna', lowGainAntenna()],
];
const stops = (list) => list.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('');
const defs =
  `<linearGradient id="gold" x1="0" y1="0" x2="1" y2="1">${stops([[0, '#f7e3a0'], [0.5, '#d3a63a'], [1, '#a87b1e']])}</linearGradient>` +
  `<linearGradient id="dish-front" x1="1" y1="0.3" x2="0" y2="0.7">${stops([[0, '#aeb8b7'], [0.45, '#dfe2dd'], [1, '#ffffff']])}</linearGradient>` +
  `<linearGradient id="dish-back" x1="0" y1="0" x2="1" y2="0">${stops([[0, '#dcdcd4'], [0.35, '#c3c8c4'], [1, '#77827f']])}</linearGradient>` +
  [...gradients.values()]
    .map((g) => `<linearGradient id="${g.id}" gradientUnits="userSpaceOnUse" x1="${n(g.g0[0])}" y1="${n(g.g0[1])}" x2="${n(g.g1[0])}" y2="${n(g.g1[1])}">${stops(g.stops.map((c, i) => [[0, 0.3, 0.65, 1][i], c]))}</linearGradient>`)
    .join('');

const svg =
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1080 -620 1480 1540">\n` +
  `<!-- Erzeugt von scripts/draw-voyager.mjs, nicht von Hand ändern. 100 Einheiten = 1 m -->\n` +
  `<defs>${defs}</defs>\n` +
  parts.map(([id, body]) => `<g id="${id}" class="part">${body}</g>`).join('\n') +
  `\n</svg>\n`;
writeFileSync(new URL('../src/assets/voyager.svg', import.meta.url), svg);
console.log(`voyager.svg: ${(svg.length / 1024).toFixed(0)} KiB, ${parts.length} Teile`);
