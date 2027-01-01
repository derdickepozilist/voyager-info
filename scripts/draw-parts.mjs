// Zeichnet die Detailstufen aller Teile außer der Schüssel. Aufruf: npm run draw
//
// Jede Zeichnung hat ihren eigenen Nullpunkt. Maßstäbliche Zeichnungen stehen in
// Millimetern, Teilchenteleskope in Zehntelmillimetern. Der Maßstab steht als
// unitsPerMeter am Teil in src/data/parts.json, null heißt nicht maßstäblich.
//
// [Q] = belegtes Maß, Quelle steht am Teil in src/data/parts.json
// [A] = Annahme, in der Zeichnung gestrichelt (Klasse "assumed")
import { A, bar, circle, ellipse, group, hit, line, n, path, poly, range, ray, rect, SHADES, tube, write } from './svg.mjs';

const C = {
  white: '#e9e6da', light: '#d9d6cb', metal: '#b9bfc0', mid: '#8f9896', dark: '#59605f', black: '#26323a',
  gold: '#d3a63a', brass: '#b8a06a', copper: '#c98f5a', glass: '#b7d3de', silicon: '#7f93a8', hot: '#d9703a',
  blanket: '#4c5557', green: '#7fa08a',
};
const draw = (name, box, groups) => write(name, box, [SHADES, ...groups]);
const rad = (d) => (d * Math.PI) / 180;
const polar = (x, y, r, d) => [x + r * Math.cos(rad(d)), y + r * Math.sin(rad(d))];

// ---------- Bus, von der Erde aus gesehen ----------
function bus() {
  const AP = 890; // [Q] 178 cm von Fläche zu Fläche
  const R = AP / Math.cos(rad(18));
  const DEEP = 185; // [A] Tiefe der Fächer, der Tank lässt höchstens 535 mm zu
  // Fach 3 liegt bei +y, Fach 8 gegenüber, gezählt wird im Uhrzeigersinn [Q].
  const mid = (bay) => (bay - 3) * 36;
  const at = (bay, out, side) => {
    const a = rad(mid(bay));
    return [out * Math.cos(a) - side * Math.sin(a), out * Math.sin(a) + side * Math.cos(a)];
  };
  const block = (bay, r0, r1, w, fill, cls) => poly([at(bay, r0, -w), at(bay, r1, -w), at(bay, r1, w), at(bay, r0, w)], fill, cls);
  const ring = (r) => range(10).map((i) => polar(0, 0, r, 18 + 36 * i));
  const inner = (AP - DEEP) / Math.cos(rad(18));
  const d = (list) => `M${list.map(([x, y]) => `${n(x)} ${n(y)}`).join('L')}Z`;
  const frame =
    `<path class="ink" fill-rule="evenodd" d="${d(ring(R))}${d(ring(inner))}" fill="${C.metal}" stroke="${C.black}"/>` +
    range(10).map((i) => line([polar(0, 0, inner, 18 + 36 * i), polar(0, 0, R, 18 + 36 * i)])).join('');
  const module = (bay, fill, cls = A) => block(bay, AP - DEEP + 22, AP - 22, 205, fill, cls);
  const slots = (bay, k) => range(k).map((i) => line([at(bay, AP - DEEP + 45, -160 + (i * 320) / (k - 1)), at(bay, AP - 45, -160 + (i * 320) / (k - 1))])).join('');
  const telecom = [9, 10, 1].map((b) => module(b, '#8fa9b8', 'ink') + slots(b, 5)).join('');
  const computers = [4, 5, 7].map((b) => module(b, C.green) + slots(b, 9)).join('');
  const [tx, ty] = at(3, AP - DEEP / 2, 0);
  const tape = module(3, C.light) + [-85, 85].map((s) => circle(tx, ty + s, 58, '#6b5a48', A) + circle(tx, ty + s, 16, C.white, A)).join('');
  const gyros = module(8, '#c9b9a0') + [-120, 0, 120].map((s) => { const [x, y] = at(8, AP - DEEP / 2, s); return circle(x, y, 46, C.brass, A) + circle(x, y, 12, C.black, A); }).join('');
  // Lamellen an vier Fächern [Q], welche das sind, ist [A].
  const louvers = [1, 4, 7, 9].map((b) => block(b, AP, AP + 34, 215, C.white, A) + range(12).map((i) => line([at(b, AP + 2, -195 + i * 35.5), at(b, AP + 32, -183 + i * 35.5)])).join('')).join('');
  const T = 355; // [Q] Durchmesser 71 cm
  const tank =
    circle(0, 0, T, '#aeb4b3') + `<circle r="${T}" fill="url(#round-x)" pointer-events="none"/>` +
    path(`M${-T} 0C-180 120 180 120 ${T} 0`, 'none', A) + circle(0, 0, 34, C.mid, A);
  const trackers = [-75, 75].map((s) => { // [Q] zwei nebeneinander auf dem oberen Ring, Fach [A]
    const q = (r, t) => at(2, r, s + t);
    return poly([q(700, -45), q(880, -45), q(880, 45), q(700, 45)], C.light, A) + poly([q(880, -34), q(1000, -56), q(1000, 56), q(880, 34)], C.black, A);
  }).join('');
  // Zwei Zweige zu je sechs Düsen für die Lage, vier für die Bahn [Q], Orte [A].
  const nozzle = (deg, spread, fill) => { const a = polar(0, 0, R + 10, deg); const b = polar(0, 0, R + 78, deg + spread); return bar(a, b, 30, fill, A); };
  const thrusters = [18, 90, 162, 198, 270, 342].flatMap((w) => [nozzle(w - 2, -2, C.brass), nozzle(w + 2, 2, C.brass)]).join('') +
    [54, 126, 234, 306].map((w) => nozzle(w, 0, C.copper)).join('');
  const plate = bar([560, 1070], [1060, 760], 36, C.white, A); // [Q] 0,36 m², Lage [A]
  const plateFeet = bar([700, 720], [760, 935], 14, C.metal, A) + bar([800, 620], [860, 872], 14, C.metal, A);
  const record = block(6, AP + 4, AP + 26, 150, C.gold, A); // [Q] Durchmesser, Fach [A]
  draw('bus', [-1250, -1150, 2500, 2350], [
    group('bus-shunt-radiator', plateFeet + plate),
    group('bus-thrusters', thrusters),
    group('bus-frame', frame),
    group('bus-telecom', telecom),
    group('bus-computers', computers),
    group('bus-tape-recorder', tape),
    group('bus-gyros', gyros),
    group('bus-louvers', louvers),
    group('golden-record', record),
    group('bus-star-trackers', trackers),
    group('bus-propellant-tank', tank),
  ]);
}

// ---------- Generatoren, einer aufgeschnitten ----------
function rtg() {
  const L = 508; // [Q] ältere Angabe, JPL nennt 58 cm
  const R = 203; // [Q] über die Rippen
  const CASE = 145; // [A]
  const GAP = 60; // [A]
  const x = (i) => i * (L + GAP);
  const closed = (i) =>
    rect(x(i), -R, L, 2 * R, C.mid) + tube(x(i) - 18, -CASE, L + 36, 2 * CASE, C.dark, 'x') +
    [-70, 0, 70].map((y) => rect(x(i), y - 5, L, 10, C.metal)).join('') +
    rect(x(i) - 18, -CASE, 18, 2 * CASE, C.metal) + rect(x(i) + L, -CASE, 18, 2 * CASE, C.metal);
  const opened =
    [-1, 1].map((s) => rect(0, Math.min(s * CASE, s * R), L, R - CASE, C.mid)).join('') +
    rect(-18, -CASE, L + 36, 2 * CASE, C.metal) + rect(6, -CASE + 16, L - 12, 2 * CASE - 32, '#171f25');
  const couples = [-1, 1].map((s) => range(16).map((i) => {
    const u = 22 + i * 29.5;
    const a = Math.min(s * 84, s * 127);
    return rect(u, a, 9, 43, C.copper) + rect(u + 11, a, 9, 43, C.silicon) + rect(u - 2, s > 0 ? 80 : -86, 24, 6, C.hot);
  }).join('')).join('');
  // 24 Kugeln je Generator [Q], im Schnitt sind zwölf zu sehen. Anordnung [A].
  const heat = rect(24, -72, L - 48, 144, '#3b4247', A) + range(12).map((i) => circle(62 + (i % 6) * 77, i < 6 ? -35 : 35, 30, C.hot, A) + circle(62 + (i % 6) * 77, i < 6 ? -35 : 35, 20, '#f0a25c', A)).join('');
  const end = x(2) + L;
  const mount = range(2).map((i) => tube(x(i) + L + 18, -60, GAP - 36, 120, C.metal, 'x', A)).join('');
  const boom = mount + [-1, 1].map((s) => bar([end + 20, s * 95], [end + 900, s * 300], 42, C.light, A) + bar([end + 20, s * 95], [end + 900, s * 60], 30, C.light, A)).join('') +
    rect(end + 890, -340, 46, 680, C.metal, A);
  draw('rtg', [-90, -420, 2760, 840], [
    group('rtg-boom', boom),
    group('rtg-case', opened + closed(1) + closed(2)),
    group('rtg-unicouples', couples),
    group('rtg-heat-source', heat),
  ]);
}

function heatSource() {
  // Eine Brennstoffkugel, die Schalen sind stufenweise freigelegt. Dicken [A].
  const cut = (r, from, to) => { const [x0, y0] = polar(0, 0, r, from); const [x1, y1] = polar(0, 0, r, to); return `${n(x0)} ${n(y0)}A${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${n(x1)} ${n(y1)}`; };
  const shell = (r, inner, from, to, fill) => {
    const [x1, y1] = polar(0, 0, inner, to); const [x0, y0] = polar(0, 0, inner, from);
    return path(`M${cut(r, from, to)}L${n(x1)} ${n(y1)}A${inner} ${inner} 0 ${to - from > 180 ? 1 : 0} 0 ${n(x0)} ${n(y0)}Z`, fill, A);
  };
  const sphere = (x, y) => circle(x, y, 78, '#3f474c', A) + ellipse(x - 24, y - 28, 20, 13, '#6a757b', A);
  const others = [[-420, -90], [-420, 90], [420, -90], [420, 90]].map(([x, y]) => sphere(x, y)).join('');
  draw('rtg-heat-source', [-540, -260, 1080, 520], [
    group('rtg-graphite-shell', others + shell(210, 150, 0, 360 - 0.01, '#4a5359') + path(`M${cut(210, 20, 250)}L0 0Z`, '#59636a', A)),
    group('rtg-iridium-shell', shell(150, 122, 0, 359.99, '#dfe4e6') + path(`M${cut(150, 70, 250)}L0 0Z`, '#c3cbce', A)),
    group('rtg-fuel', circle(0, 0, 122, C.hot, A) + ellipse(-36, -42, 44, 30, '#f0a25c', A)),
  ]);
}

// ---------- Golden Record ----------
function goldenRecord() {
  const R = 150; // [Q] 30 cm
  const g = (body) => `<g stroke-width="1">${body}</g>`;
  const etch = (d) => `<path class="ink" d="${d}" fill="none" stroke="#5c430c"/>`;
  const zone = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="transparent"/>`;
  const ticks = (x, y, bits) => [...bits].map((b, i) => (b === '1' ? `M${x + i * 4} ${y}v5` : `M${x + i * 4 - 1.2} ${y + 2.5}h2.4`)).join('');
  const cover = circle(0, 0, R + 6, '#c9a24a') + circle(0, 0, R, '#e3c673');
  const play = zone(-118, -100, 104, 104) + etch(`M-36 -52a33 33 0 1 0 -66 0a33 33 0 1 0 66 0M-62 -52a7 7 0 1 0 -14 0a7 7 0 1 0 14 0M-46 -84h12v12h-12zM-40 -72v10`) +
    etch(`M-104 -6h70M-104 -2h70M-44 -18h10v8h-10z`) + etch(ticks(-96, -94, '101101101'));
  const picture = zone(8, -118, 104, 122) + etch('M14 -92l4 0l3 -14l4 22l5 -16l4 12l5 -8l4 4h8l4 -14l4 20l5 -14l4 8h10') +
    etch(`M24 -74h56v28h-56z${range(6).map((i) => `M${29 + i * 9} -74v28`).join('')}`) + etch('M24 -38h56v34h-56zM64 -21a12 12 0 1 0 -24 0a12 12 0 1 0 24 0');
  // 14 Pulsare [Q]. Winkel und Längen sind vereinfacht [A], es ist keine lesbare Karte.
  const map = zone(-112, 10, 112, 100) + etch([8, 31, 52, 78, 97, 124, 148, 171, 196, 223, 246, 281, 309, 334].map((w, i) => {
    const [x, y] = polar(-52, 56, 24 + ((i * 17) % 23), w);
    return `M-52 56L${n(x)} ${n(y)}`;
  }).join('') + 'M-52 56H10');
  const hydrogen = zone(24, 32, 78, 50) + etch('M50 56a11 11 0 1 0 -22 0a11 11 0 1 0 22 0M98 56a11 11 0 1 0 -22 0a11 11 0 1 0 22 0M50 56h26M39 45v-5M39 67v5M87 45v-5M87 67v-5M63 52v-8');
  const uranium = circle(8, 118, 10, '#7f8b70', A); // [Q] etwa 2 cm, Lage [A]
  const X = 360;
  const grooves = range(13).map((i) => `<circle cx="${X}" r="${146 - i * 7}" fill="none" stroke="#8a6a20" stroke-width=".6" pointer-events="none"/>`).join('');
  const disc = circle(X, 0, R, C.gold) + grooves + circle(X, 0, 50, '#e6c35c', A) + circle(X, 0, 4, C.black, A);
  const mark = `<path d="M${X - 56} 0A56 56 0 0 1 ${X + 56} 0" fill="none" stroke="transparent" stroke-width="12"/>` + path(`M${X - 56} 0A56 56 0 0 1 ${X + 56} 0`, 'none', A);
  const stylus = rect(545, -42, 34, 24, C.mid, A) + poly([[555, -18], [569, -18], [562, 4]], C.metal, A) + rect(545, 26, 34, 10, C.metal, A);
  draw('golden-record', [-175, -175, 775, 350], [
    group('record-cover', cover), group('record-playing', g(play)), group('record-pictures', g(picture)),
    group('record-pulsar-map', g(map)), group('record-hydrogen', g(hydrogen)), group('record-uranium', uranium),
    group('record-disc', disc), group('record-inscription', mark), group('record-stylus', stylus),
  ]);
}

// ---------- Magnetometer-Ausleger, gekürzt ----------
const zigzag = (x, h) => path(`M${x - 8} ${-h}l10 ${h * 0.7}l-14 ${h * 0.6}l10 ${h * 0.7}M${x + 8} ${-h}l10 ${h * 0.7}l-14 ${h * 0.6}l10 ${h * 0.7}`);
function mast(x0, x1, r, bays) {
  const w = (x1 - x0) / bays;
  let out = '';
  for (let i = 0; i < bays; i++) out += line([[x0 + i * w, -r], [x0 + (i + 1) * w, r]]) + line([[x0 + i * w, r], [x0 + (i + 1) * w, -r]]);
  for (let i = 0; i <= bays; i++) out += line([[x0 + i * w, -r], [x0 + i * w, r]]);
  return out + [-r, 0, r].map((y) => bar([x0, y], [x1, y], 4, C.gold)).join('') + hit([[x0, 0], [x1, 0]], r * 2);
}
function magBoom() {
  const r = 46;
  const truss = [[-250, -150, 20, -40], [-250, 150, 20, 40], [-250, -150, 20, 40]].map(([a, b, c, d]) => bar([a, b], [c, d], 12, C.light, A)).join('');
  const canister = truss + tube(0, -56, 290, 112, C.metal) + rect(284, -62, 14, 124, C.mid);
  const deploy = rect(-46, -34, 46, 68, C.mid, A) + circle(-23, 0, 20, C.brass, A) + line([[-3, 0], [300, 0]], A);
  const dampers = [-32, 0, 32].map((y) => rect(-62, y - 9, 16, 18, '#7b4a38', A)).join('');
  const sensor = (x) => rect(x - 26, -30, 52, 60, C.white, A) + circle(x, 0, 15, C.copper, A);
  const high = [[-190, -118], [-80, 74]].map(([x, y]) => rect(x - 18, y - 18, 36, 36, C.white, A) + circle(x, y, 9, C.copper, A)).join('');
  draw('magnetometer-boom', [-290, -210, 1560, 420], [
    group('mag-boom-mast', mast(298, 660, r, 7) + mast(700, 1160, r, 9) + zigzag(680, r + 8)),
    group('mag-boom-canister', canister), group('mag-boom-deployment', deploy), group('mag-boom-dampers', dampers),
    group('magnetometer', sensor(620) + sensor(1190) + high),
  ]);
}

function mastDetail() {
  // Drei Felder des Mastes. Durchmesser [Q], Feldlänge aus 13 m und 91 Feldern, Zahl der Holme [A].
  const [D, B] = [228.6, 143];
  const ys = [-D / 2, -D / 9, D / 2];
  const X = range(4).map((i) => i * B);
  const longerons = ys.map((y) => tube(-30, y - 5, 3 * B + 60, 10, C.gold, 'x', A) + line([[-30, y + 2], [3 * B + 30, y + 2]], A)).join('');
  const battens = X.map((x) => bar([x, ys[0]], [x, ys[2]], 7, C.light, A) + bar([x, ys[0]], [x + 22, ys[1]], 5, C.light, A) + bar([x + 22, ys[1]], [x, ys[2]], 5, C.light, A) + ys.map((y, k) => rect(x + (k === 1 ? 15 : -7), y - 9, 14, 18, C.metal, A)).join('')).join('');
  const diagonals = range(3).map((i) => [[0, 2], [2, 0]].map(([a, b]) => line([[X[i], ys[a]], [X[i + 1], ys[b]]]) + hit([[X[i], ys[a]], [X[i + 1], ys[b]]], 10)).join('')).join('');
  draw('mag-boom-mast', [-60, -150, 3 * B + 120, 300], [group('mast-diagonals', diagonals), group('mast-battens', battens), group('mast-longerons', longerons)]);
}

// ---------- Magnetometer ----------
function magnetometer() {
  const ring = (x, y, r, tilt) => `<g transform="translate(${x} ${y}) rotate(${tilt})">${ellipse(0, 0, r, r * 0.45, C.copper, A)}${ellipse(0, 0, r * 0.62, r * 0.24, C.white, A)}${range(7).map((i) => line([[-r + 6 + i * ((2 * r - 12) / 6), -r * 0.36], [-r + 6 + i * ((2 * r - 12) / 6), r * 0.36]])).join('')}</g>`;
  const triad = (x, y, s, r) => rect(x - s, y - s, 2 * s, 2 * s, C.white, A) + ring(x, y - s * 0.52, r, 0) + ring(x - s * 0.46, y + s * 0.38, r, 62) + ring(x + s * 0.46, y + s * 0.38, r, -62);
  const wires = path('M-235 90V190H-60M-235 90M60 190H235V90M-330 -60', 'none', A);
  const flip = [-380, 40].map((x) => rect(x + 262, -40, 40, 80, C.brass, A) + path(`M${x + 268} -22l28 9l-28 9l28 9l-28 9`, 'none', A)).join('');
  const boxes = [-205, 15].map((x) => rect(x, 170, 190, 110, C.mid, A) + range(5).map((i) => line([[x + 22, 190 + i * 17], [x + 168, 190 + i * 17]])).join('')).join('');
  draw('magnetometer', [-400, -150, 800, 455], [
    group('mag-electronics', wires + boxes),
    group('mag-low-field', triad(-235, -20, 105, 44) + triad(185, -20, 105, 44)),
    group('mag-flipper', flip),
    group('mag-high-field', triad(-330, 210, 46, 19) + triad(330, 210, 46, 19)),
  ]);
}

// ---------- Instrumentenausleger ----------
function scienceBoom() {
  const L = 2300; // [Q]
  const H = 160; // [A]
  const W = L / 8;
  const truss = rect(-60, -H - 60, 60, 2 * H + 120, C.metal, A) + range(8).map((i) => bar([i * W, i % 2 ? H : -H], [(i + 1) * W, i % 2 ? -H : H], 22, C.dark, A)).join('') +
    range(9).map((i) => bar([i * W, -H], [i * W, H], 18, C.dark, A)).join('') + [-H, H].map((y) => tube(0, y - 17, L, 34, C.dark)).join('') + hit([[0, 0], [L, 0]], 2 * H);
  // CRS und LECP sitzen sich in der Mitte gegenüber, PLS weiter außen [Q].
  const M = L / 2;
  const crs = rect(M - 130, H + 17, 260, 190, C.light, A) + range(3).map((i) => tube(M - 105 + i * 78, H + 207, 54, 90, C.metal, 'y', A)).join('');
  const lecp = rect(M - 50, -H - 57, 100, 40, C.mid, A) + ellipse(M, -H - 62, 120, 20, C.metal, A) + rect(M - 105, -H - 232, 210, 165, C.light, A) + tube(M - 170, -H - 190, 65, 60, C.dark, 'x', A) + path(`M${M + 105} ${-H - 190}a45 45 0 0 1 0 90z`, C.brass, A);
  const P = L * 0.84;
  const pls = rect(P - 90, -H - 167, 180, 150, C.light, A) + poly([[P - 90, -H - 167], [P - 45, -H - 245], [P + 45, -H - 245], [P + 90, -H - 167]], C.brass, A) + tube(P + 90, -H - 130, 60, 80, C.brass, 'x', A);
  const S = L + 40;
  const platform = tube(L, -70, 110, 140, C.metal, 'x', A) + rect(S + 70, -260, 130, 520, C.light, A) +
    tube(S + 200, -270, 340, 230, C.white, 'x', A) + tube(S + 200, -20, 250, 170, C.white, 'x', A) + poly([[S + 200, 190], [S + 300, 170], [S + 300, 420], [S + 200, 400]], C.gold, A);
  draw('science-boom', [-120, -560, 3080, 1060], [
    group('science-boom-truss', truss), group('cosmic-ray', crs), group('low-energy-particles', lecp), group('plasma-science', pls), group('scan-platform', platform),
  ]);
}

// ---------- Schwenkplattform, Blick in die Öffnungen ----------
function scanPlatform() {
  const lens = (x, y, outer, open, color) => circle(x, y, outer, color) + circle(x, y, open, C.black) + circle(x, y, open * 0.38, '#5d6f7c', A);
  const bench = rect(-330, -60, 760, 120, C.metal, A);
  const actuators = tube(-60, -420, 120, 130, C.mid, 'y', A) + ellipse(0, -290, 130, 24, C.brass, A) + tube(-60, -266, 120, 206, C.metal, 'y', A) + circle(0, 0, 76, C.brass, A) + range(18).map((i) => line([polar(0, 0, 64, i * 20), polar(0, 0, 76, i * 20)])).join('');
  const iss = lens(-260, -205, 125, 88.25, C.white) + lens(-260, 180, 100, 28.6, C.white); // [Q] Öffnung und Breite
  const iris = circle(360, -60, 262, C.gold, A) + circle(360, -60, 250, '#e6d9ae') + circle(360, -60, 38.1, C.mid) + [90, 210, 330].map((w) => bar(polar(360, -60, 38, w), polar(360, -60, 250, w), 9, C.metal, A)).join('');
  const pps = lens(60, 190, 92, 76.2, C.light); // [Q] 6 Zoll
  const uvs = rect(200, 250, 147.8, 171.5, C.mid) + rect(262, 285, 24, 100, C.black, A); // [Q]
  const arm = bar([60, 60], [60, 100], 40, C.metal, A) + bar([274, 60], [274, 250], 40, C.metal, A) + bar([-260, -80], [-260, 80], 60, C.metal, A);
  draw('scan-platform', [-460, -470, 1180, 940], [
    group('scan-platform-bench', arm + bench), group('scan-platform-actuators', actuators), group('imaging-science', iss),
    group('infrared-spectrometer', iris), group('photopolarimeter', pps), group('ultraviolet-spectrometer', uvs),
  ]);
}

// ---------- Stabantennen, gekürzt ----------
function radioAntennas() {
  // Die beiden Stäbe stehen im rechten Winkel [Q].
  const [a, b, c, e] = [[0, -34], [-190, -129], [-226, -147], [-380, -224]];
  const t = [[0, 34], [-95, 224], [-113, 260], [-190, 414]];
  const elements = bar(a, b, 9, C.copper) + bar(c, e, 9, C.copper) + bar(t[0], t[1], 9, C.copper) + bar(t[2], t[3], 9, C.copper) + hit([a, e], 40) + hit([t[0], t[3]], 40);
  const spool = (y) => rect(-10, y - 30, 110, 60, C.metal, A) + circle(42, y, 23, C.copper, A) + circle(42, y, 15, C.light, A) + circle(42, y, 6, C.black, A) + rect(72, y - 18, 24, 36, C.mid, A);
  const pra = rect(125, -95, 210, 88, C.light, A) + range(6).map((i) => line([[145, -82 + i * 12], [315, -82 + i * 12]])).join('');
  const pws = rect(125, 7, 130, 88, C.gold, A) + range(6).map((i) => line([[140, 20 + i * 12], [240, 20 + i * 12]])).join('');
  draw('radio-astronomy-antennas', [-400, -240, 760, 670], [
    group('antenna-elements', elements), group('antenna-deployer', spool(-34) + spool(34)),
    group('planetary-radio-astronomy', pra), group('plasma-wave', pws),
  ]);
}

// ---------- Kameras im Schnitt ----------
const wheel = (x, y, r, tint) => rect(x, y - r, 10, 2 * r, C.mid, A) + [-0.62, 0.62].map((k, i) => rect(x - 2, y + k * r - 20, 14, 40, tint[i], A)).join('');
function cameras() {
  // Telekamera: Länge 0,98, Breite 0,25, Öffnung 176,5 mm [Q]. Lage der Optik [A].
  const na = rect(0, -125, 980, 250, C.white) + rect(14, -111, 952, 222, '#39454b') +
    path('M30 -88.25Q48 0 30 88.25L46 88.25Q58 0 46 -88.25Z', C.glass, A) + [-1, 1].map((s) => path(`M560 ${s * 30}Q580 ${s * 60} 572 ${s * 92}L594 ${s * 92}L594 ${s * 30}Z`, C.metal, A)).join('') +
    path('M92 -30Q104 0 92 30L80 30L80 -30Z', C.metal, A) + [[640, 24], [668, 24]].map(([x, r]) => ellipse(x, 0, 8, r, C.glass, A)).join('');
  const Y = 330;
  const wa = rect(430, Y - 100, 550, 200, C.white) + rect(444, Y - 86, 522, 172, '#39454b') +
    [[465, 28.6], [492, 28], [560, 24], [586, 22], [640, 18]].map(([x, r]) => ellipse(x, Y, 9, r, C.glass, A)).join(''); // [Q] fünf Linsen, dazu eine Staublinse
  const filters = wheel(715, 34, 78, ['#8d7bd0', '#dfe7ea']) + wheel(715, Y + 28, 54, ['#e0913f', '#dfe7ea']);
  const tubes = [0, Y].map((y) => ellipse(762, y, 5, 16, C.glass, A) + rect(790, y - 24, 150, 48, C.mid, A) + tube(786, y - 12.5, 150, 25, '#a9c6d1', 'x') + rect(786, y - 5.57, 5, 11.14, C.hot)).join('');
  const light = [-70, 70].map((y) => ray([[-90, y], [566, y], [92, y * 0.28], [788, 0]])).join('') + [-20, 20].map((y) => ray([[340, Y + y], [560, Y + y * 0.8], [788, Y]])).join('');
  draw('imaging-science', [-110, -160, 1130, 630], [
    group('iss-narrow-angle', na), group('iss-wide-angle', wa), group('iss-filters', filters), group('iss-vidicon', tubes + light),
  ]);
}

// ---------- Infrarot-Spektrometer im Schnitt ----------
function iris() {
  const f = (y) => 300 + (y * y) / 900;
  const ys = range(21).map((i) => -250 + i * 25);
  const half = (s) => { const q = ys.filter((y) => y * s >= 50); const face = q.map((y) => [620 - f(y), y]); return poly([...face, ...[...q].reverse().map((y) => [650 - f(y), y])], C.gold); };
  const primary = half(-1) + half(1);
  const secondary = path('M62 -38.1Q74 0 62 38.1L48 38.1L48 -38.1Z', C.metal) + [-1, 1].map((s) => bar([55, s * 38], [240, s * 262], 8, C.light, A)).join('');
  const dichroic = bar([395, -34], [455, 34], 8, C.glass, A);
  const house = rect(480, -95, 270, 190, C.light, A);
  const inter = house + bar([545, -34], [605, 34], 8, '#9fc3b4', A) + rect(720, -36, 12, 72, C.metal, A) + rect(540, -82, 70, 11, C.metal, A) + rect(553, 66, 44, 18, C.hot, A) + rect(690, -9, 30, 18, C.mid, A);
  const radio = rect(385, 105, 80, 90, C.silicon, A) + rect(398, 100, 54, 8, C.glass, A) + rect(410, 150, 30, 18, C.hot, A);
  const radiator = rect(760, -190, 26, 380, C.white, A) + rect(750, -40, 10, 80, C.metal, A);
  const light = [-190, 190].map((y) => ray([[-60, y], [620 - f(y), y], [66, y * 0.15], [425, 0], [575, 0]])).join('') + ray([[425, 0], [425, 155]], '#4d84b8');
  draw('infrared-spectrometer', [-90, -290, 920, 580], [
    group('iris-primary-mirror', primary), group('iris-interferometer', inter), group('iris-radiator', radiator), group('iris-radiometer', radio),
    group('iris-secondary-mirror', secondary), group('iris-dichroic', light + dichroic),
  ]);
}

// ---------- Photopolarimeter ----------
function pps() {
  const disc = (x, count, fills) => ellipse(x, 62, 26, 100, C.metal, A) + range(count).map((i) => ellipse(x + 17 * Math.cos(rad(i * (360 / count) - 90)), 62 + 66 * Math.sin(rad(i * (360 / count) - 90)), 5, count > 4 ? 16 : 20, fills[i % fills.length], A)).join('') + ellipse(x, 62, 4, 9, C.black, A);
  const telescope = rect(0, -92, 220, 184, C.light, A) + rect(10, -80, 210, 160, '#39454b', A) + [-1, 1].map((s) => path(`M186 ${s * 16}Q196 ${s * 50} 180 ${s * 76.2}L202 ${s * 76.2}L202 ${s * 16}Z`, C.metal)).join('') + path('M58 -24Q66 0 58 24L48 24L48 -24Z', C.metal, A);
  const light = [-60, 60].map((y) => ray([[-60, y], [186, y], [60, y * 0.35], [265, 0], [600, 0]])).join('');
  const pmt = rect(575, -52, 210, 104, C.dark, A) + tube(592, -34, 180, 68, C.glass, 'x', A) + rect(592, -34, 8, 68, C.hot, A) + range(6).map((i) => bar([628 + i * 22, i % 2 ? 10 : -24], [642 + i * 22, i % 2 ? 24 : -10], 4, C.metal, A)).join('');
  draw('photopolarimeter', [-80, -130, 900, 320], [
    group('pps-telescope', telescope + light), group('pps-aperture-wheel', disc(275, 4, [C.black])),
    group('pps-analyzer-wheel', disc(375, 8, ['#8fa9b8', '#b7c7cf'])), group('pps-filter-wheel', disc(475, 8, ['#e0913f', '#7fbf7a', '#6f9fd0', '#8d7bd0', '#a77bd0', '#c7a4dd', '#9a3b33', '#c25a48'])),
    group('pps-photomultiplier', pmt + ray([[275, 0], [592, 0]])),
  ]);
}

// ---------- Ultraviolett-Spektrometer ----------
function uvs() {
  // Gehäuse 431,8 mm lang, 171,5 mm hoch [Q]. Strahlengang [A].
  const house = rect(0, 0, 431.8, 171.5, C.light) + rect(6, 6, 419.8, 159.5, '#39454b');
  const plates = range(13).map((i) => rect(14 + i * 17, 14, 3, 24, C.metal) + rect(14 + i * 17, 62, 3, 24, C.metal)).join('');
  const mirror = bar([22, 42], [38, 60], 4, C.glass, A);
  const grating = path('M404 30Q414 50 404 90L418 90L418 30Z', C.gold, A) + range(12).map((i) => line([[406, 34 + i * 4.8], [411, 34 + i * 4.8]])).join('');
  const det = rect(140, 108, 60, 44, C.mid, A) + [178, 184].map((x) => rect(x, 116, 4, 28, C.silicon, A)).join('') + rect(168, 123.5, 3, 13, C.copper);
  const light = [44, 56].map((y) => ray([[-50, y], [407, y], [190, 130]], '#8d7bd0')).join('') + ray([[-40, 74], [30, 51]], '#4d84b8');
  draw('ultraviolet-spectrometer', [-60, -24, 515, 220], [
    group('uvs-housing', house), group('uvs-collimator', plates), group('uvs-grating', grating), group('uvs-detector', det + light), group('uvs-occultation-mirror', mirror),
  ]);
}

// ---------- Höhenstrahlungsdetektor: je ein Teleskop im Schnitt, 10 Einheiten = 1 mm ----------
function crs() {
  const wafer = (x, y, area, t, fill, cls) => { const w = 20 * Math.sqrt(area / Math.PI) * 10; return t < 0.2 ? `<rect x="${n(x - w / 2)}" y="${n(y)}" width="${n(w)}" height="3" fill="#d5e2ea"/>` : rect(x - w / 2, y, w, t * 10, fill, cls); }; // [Q] Fläche in cm² und Dicke in mm, sehr dünne Scheiben sind 0,3 mm dick gezeichnet
  const stack = (x, list, gap) => { let y = 0; let out = ''; for (const [area, t, fill, g = gap] of list) { out += wafer(x, y, area, t, fill); y += t * 10 + g; } return [out, y]; };
  const shell = (x, w, y0, y1) => rect(x - w / 2 - 30, y0, w + 60, y1 - y0, C.light, A) + rect(x - w / 2 - 12, y0, w + 24, y1 - y0 - 14, '#39454b', A);
  const [het, hh] = stack(0, [[8, 0.15, C.silicon, 90], [8, 0.15, C.silicon, 50], [8, 3, C.green], ...range(6).map(() => [8, 6, '#6f9079']), [8, 2, C.silicon], [8, 2, C.silicon]], 12);
  const [let4, lh] = stack(560, [[2.8, 0.035, C.silicon, 90], [2.8, 0.035, C.silicon, 50], [4.5, 0.45, C.green], [4.5, 0.45, C.green]], 40);
  // Zwischen den acht Scheiben liegen sechs Lagen Wolfram [Q], die Zuordnung ist [A].
  const W = [0.25, 0.56, 1.12, 1.6, 2.03, 2.34];
  const [tet, th] = stack(1080, range(8).flatMap((i) => [[4.5, 3, '#6f9079'], ...(i > 0 && i < 7 ? [[4.5, W[i - 1], C.black]] : [])]), 8);
  const foil = rect(560 - 130, -90, 260, 4, C.metal, A); // [Q] 3 µm Aluminium, hier zu dick
  draw('cosmic-ray', [-290, -190, 1660, 1000], [
    group('crs-het', shell(0, 330, -90, hh + 30) + het), group('crs-let', shell(560, 250, -90, lh + 30) + let4 + foil), group('crs-tet', shell(1080, 250, -90, th + 30) + tet),
  ]);
}

// ---------- LECP ----------
function lecp() {
  const shield = path('M-330 -190Q-400 0 -330 190L-312 190Q-378 0 -312 -190Z', C.metal, A) + bar([-340, 190], [-300, 300], 22, C.metal, A) + rect(-310, 290, 150, 20, C.metal, A);
  const step = rect(-70, 190, 140, 110, C.mid, A) + circle(0, 245, 36, C.brass, A) + range(8).map((i) => { const [x, y] = polar(0, 245, 27, i * 45); return circle(x, y, 4, C.black, A); }).join('') + tube(-26, 140, 52, 50, C.metal, 'y', A) + ellipse(0, 138, 230, 24, C.light, A);
  const lempa = rect(-210, -130, 200, 262, C.light, A) + poly([[-210, -70], [-250, -95], [-250, 5], [-210, -20]], C.dark, A) + rect(-175, -100, 46, 110, '#9a3b33', A) + rect(-110, -62, 8, 30, C.silicon, A) + [[-165, 30], [-120, 30]].map(([x, y]) => rect(x, y, 26, 7, C.silicon, A)).join('') + path('M-150 -130a42 42 0 0 1 84 0z', C.brass, A);
  const disc = (x, r, w, c) => rect(x, -r - 30, w, 2 * r, c, A);
  const lept = rect(10, -130, 210, 262, C.light, A) + rect(26, -92, 180, 124, '#39454b', A) + rect(40, -88, 150, 9, C.copper, A) + rect(40, 19, 150, 9, C.copper, A) +
    disc(52, 12, 3, C.silicon) + disc(76, 34, 4, C.silicon) + disc(98, 35, 24, '#6f9079') + disc(130, 35, 24, '#6f9079') + disc(166, 34, 4, C.silicon) + poly([[220, -62], [262, -88], [262, 28], [220, 2]], C.dark, A) + tube(-10, -38, 36, 16, C.dark, 'x', A);
  draw('low-energy-particles', [-430, -220, 760, 560], [
    group('lecp-sunshield', shield), group('lecp-stepper', step), group('lecp-lempa', lempa), group('lecp-lept', lept),
  ]);
}

// ---------- Plasma-Instrument: Hauptsensor von vorn und im Schnitt ----------
function pls() {
  const tri = (r, off = -90) => range(3).map((i) => polar(-220, 0, r, off + i * 120));
  const faces = range(3).map((i) => { const a = tri(200)[i]; const b = tri(200)[(i + 1) % 3]; return [a, b, [-220, 0]]; });
  const shrink = (f, k) => { const m = [0, 1].map((j) => (f[0][j] + f[1][j] + f[2][j]) / 3); return f.map((p) => p.map((v, j) => m[j] + (v - m[j]) * k)); };
  const main = circle(-220, 0, 222, C.light, A) + faces.map((f, i) => poly(f, [C.brass, '#cdb67d', '#a88f57'][i]) + poly(shrink(f, 0.66), C.black, A)).join('');
  const lateral = rect(-470, 130, 110, 110, C.brass, A) + circle(-415, 185, 40, C.black, A);
  // Ein Becher im Schnitt: Öffnung oben, Kollektor unten.
  const X = 130;
  const cup = poly([[X - 20, -190], [X + 20, -190], [X + 20, 170], [X + 300, 170], [X + 300, -190], [X + 340, -190], [X + 340, 210], [X - 20, 210]], C.brass, A);
  const grid = (y, c) => `<path class="ink" d="M${X + 24} ${y}H${X + 296}" fill="none" stroke="${c}" stroke-dasharray="5 4"/>` + hit([[X + 24, y], [X + 296, y]], 16);
  const grids = [-170, -148, 20, 42, 64, 86].map((y) => grid(y, '#5d6f7c')).join('') + [-90, -65, -40].map((y) => grid(y, '#b5532a')).join(''); // [Q] sechs Schirm-, drei Modulatorgitter
  const collector = rect(X + 40, 130, 240, 14, C.copper, A);
  draw('plasma-science', [-500, -250, 1000, 510], [
    group('pls-main-sensor', main + cup), group('pls-lateral-sensor', lateral), group('pls-grids', grids), group('pls-collectors', collector),
  ]);
}

// ---------- Radioempfänger als Baugruppen im geöffneten Gehäuse ----------
const board = (x, y, w, h, fill, rows) => rect(x, y, w, h, fill, A) + range(rows).map((i) => range(Math.floor((w - 20) / 34)).map((k) => rect(x + 12 + k * 34, y + 12 + i * ((h - 16) / rows), 24, Math.min(16, (h - 30) / rows), (i + k) % 3 ? C.dark : C.brass, A)).join('')).join('');
const wire = (list) => line(list, A);
function pws() {
  const house = rect(0, 0, 620, 360, C.gold, A) + rect(18, 18, 584, 324, '#2f5a46', A) + range(5).map((i) => circle(0, 60 + i * 60, 9, C.metal, A)).join('');
  const pre = [50, 200].map((y) => poly([[50, y], [50, y + 100], [140, y + 50]], C.light, A) + wire([[-60, y + 50], [50, y + 50]]) + wire([[140, y + 50], [190, y + 50]])).join('');
  // 16 Filter: acht aktive und acht passive [Q]
  const analyzer = rect(190, 40, 390, 150, '#3d6e57', A) + range(16).map((i) => rect(204 + i * 23, 172 - 100 * Math.exp(-i / 18), 15, 100 * Math.exp(-i / 18), i < 8 ? C.brass : C.silicon, A)).join('');
  const wave = rect(190, 215, 390, 105, '#3d6e57', A) + path('M205 268c12 -50 24 -50 36 0s24 50 36 0s24 -50 36 0s24 50 36 0s24 -50 36 0', 'none') + range(8).map((i) => rect(410 + i * 20, 300 - [20, 48, 66, 60, 38, 22, 30, 52][i], 20, [20, 48, 66, 60, 38, 22, 30, 52][i], C.glass, A)).join('');
  draw('plasma-wave', [-90, -30, 740, 420], [group('pws-housing', house), group('pws-preamplifiers', pre), group('pws-spectrum-analyzer', analyzer), group('pws-waveform-receiver', wave)]);
}
function pra() {
  const frame = rect(0, 0, 640, 400, C.light, A) + wire([[-70, 90], [30, 90]]) + wire([[-70, 250], [30, 250]]);
  draw('planetary-radio-astronomy', [-100, -30, 770, 460], [
    group('pra-low-band', frame + board(30, 30, 300, 125, '#3d6e57', 3)), group('pra-high-band', wire([[330, 260], [400, 260]]) + board(30, 180, 300, 190, '#46705d', 5)),
    group('pra-synthesizer', wire([[330, 90], [400, 90]]) + rect(400, 30, 210, 125, C.silicon, A) + rect(425, 55, 50, 75, C.metal, A) + path('M500 92c8 -34 16 -34 24 0s16 34 24 0s16 -34 24 0', 'none')),
    group('pra-data-processor', board(400, 180, 210, 190, C.green, 5)),
  ]);
}

bus(); rtg(); heatSource(); goldenRecord(); magBoom(); mastDetail(); magnetometer(); scienceBoom(); scanPlatform();
radioAntennas(); cameras(); iris(); pps(); uvs(); crs(); lecp(); pls(); pws(); pra();
