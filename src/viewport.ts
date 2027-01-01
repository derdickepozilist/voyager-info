export interface Box { x: number; y: number; w: number; h: number }
export interface Point { x: number; y: number }

export const UNITS_PER_METER = 100;
/** Kleinster und größter sichtbarer Ausschnitt in SVG-Einheiten (1 cm bis 60 m). */
const MIN_WIDTH = 1;
const MAX_WIDTH = 6000;

/** Erweitert einen Ausschnitt auf das Seitenverhältnis der Zeichenfläche. */
export function fit(box: Box, aspect: number): Box {
  const w = Math.max(box.w, box.h * aspect);
  const h = w / aspect;
  return { x: box.x + (box.w - w) / 2, y: box.y + (box.h - h) / 2, w, h };
}

/** Zoomt um einen Punkt, der dabei an seiner Stelle im Bild bleibt. */
export function zoomAt(box: Box, at: Point, factor: number): Box {
  const w = Math.min(MAX_WIDTH, Math.max(MIN_WIDTH, box.w / factor));
  const k = w / box.w;
  return { x: at.x - (at.x - box.x) * k, y: at.y - (at.y - box.y) * k, w, h: box.h * k };
}

/** Hält die Bildmitte über der Zeichnung, damit die Sonde nicht verloren geht. */
export function keepInside(box: Box, limits: Box): Box {
  const cx = Math.min(limits.x + limits.w, Math.max(limits.x, box.x + box.w / 2));
  const cy = Math.min(limits.y + limits.h, Math.max(limits.y, box.y + box.h / 2));
  return { ...box, x: cx - box.w / 2, y: cy - box.h / 2 };
}

/** Runde Länge für den Maßstab, die höchstens `maxPx` breit ist. */
export function scaleBar(unitsPerPx: number, maxPx: number): { px: number; label: string } {
  const max = (maxPx * unitsPerPx) / UNITS_PER_METER;
  const pow = 10 ** Math.floor(Math.log10(max));
  const meters = ([5, 2, 1].find((m) => m * pow <= max) ?? 1) * pow;
  const [value, unit] = meters >= 1 ? [meters, 'm'] : meters >= 0.01 ? [meters * 100, 'cm'] : [meters * 1000, 'mm'];
  return {
    px: (meters * UNITS_PER_METER) / unitsPerPx,
    label: `${new Intl.NumberFormat('de-DE', { maximumSignificantDigits: 3 }).format(value)} ${unit}`,
  };
}
