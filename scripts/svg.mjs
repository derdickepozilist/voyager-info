// Gemeinsame Grundformen für die Detailzeichnungen.
import { mkdirSync, writeFileSync } from 'node:fs';

export const INK = '#26323a';
export const n = (v) => String(+v.toFixed(2));
export const pts = (list) => list.map(([x, y]) => `${n(x)} ${n(y)}`).join('L');
export const poly = (list, fill, cls = 'ink') => `<path class="${cls}" d="M${pts(list)}Z" fill="${fill}" stroke="${INK}" stroke-linejoin="round"/>`;
export const rect = (x, y, w, h, fill, cls) => poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], fill, cls);
export const group = (id, body) => `<g data-part-id="${id}" class="part">${body}</g>`;

export function write(name, [x, y, w, h], groups) {
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${[x, y, w, h].map(n).join(' ')}">\n` +
    `<!-- Erzeugt von npm run draw, nicht von Hand ändern. -->\n${groups.join('\n')}\n</svg>\n`;
  const dir = new URL('../src/drawings/', import.meta.url);
  mkdirSync(dir, { recursive: true });
  writeFileSync(new URL(`${name}.svg`, dir), svg);
  console.log(`${name}.svg: ${(svg.length / 1024).toFixed(0)} KiB`);
}

// ---------- Weitere Formen für scripts/draw-parts.mjs ----------
const stroke = `stroke="${INK}" stroke-linejoin="round" stroke-linecap="round"`;
export const A = 'ink assumed'; // [A] angenommen, gestrichelt
export const path = (d, fill = 'none', cls = 'ink') => `<path class="${cls}" d="${d}" fill="${fill}" ${stroke}/>`;
export const line = (list, cls = 'ink') => path(`M${pts(list)}`, 'none', cls);
export const circle = (x, y, r, fill, cls = 'ink') => `<circle class="${cls}" cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${fill}" ${stroke}/>`;
export const ellipse = (x, y, rx, ry, fill, cls = 'ink') => `<ellipse class="${cls}" cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" fill="${fill}" ${stroke}/>`;
/** Linie mit echter Dicke. */
export const bar = ([x0, y0], [x1, y1], w, fill, cls) => {
  const l = Math.hypot(x1 - x0, y1 - y0);
  const [dx, dy] = [(-(y1 - y0) / l) * (w / 2), ((x1 - x0) / l) * (w / 2)];
  return poly([[x0 + dx, y0 + dy], [x1 + dx, y1 + dy], [x1 - dx, y1 - dy], [x0 - dx, y0 - dy]], fill, cls);
};
/** Unsichtbare breite Linie, damit dünne Teile leicht zu treffen sind. */
export const hit = (list, w) => `<path class="hit" d="M${pts(list)}" fill="none" stroke="transparent" stroke-width="${n(w)}" stroke-linecap="round"/>`;
/** Zylinder von der Seite: 'x' liegt waagerecht, 'y' steht senkrecht. */
export const tube = (x, y, w, h, fill, axis = 'x', cls = 'ink') =>
  rect(x, y, w, h, fill, cls) + `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="url(#round-${axis})" pointer-events="none"/>`;
export const ray = (list, color = '#e0a52e') => `<path class="ink" d="M${pts(list)}" fill="none" stroke="${color}" pointer-events="none"/>`;
export const range = (count) => Array.from({ length: count }, (_, i) => i);
const stops = '<stop offset="0" stop-color="#fff" stop-opacity=".1"/><stop offset=".3" stop-color="#fff" stop-opacity=".45"/><stop offset="1" stop-color="#14202a" stop-opacity=".4"/>';
export const SHADES = `<defs><linearGradient id="round-x" x1="0" y1="0" x2="0" y2="1">${stops}</linearGradient><linearGradient id="round-y" x1="0" y1="0" x2="1" y2="0">${stops}</linearGradient></defs>`;
