export interface Box { x: number; y: number; w: number; h: number }
export interface Point { x: number; y: number }

export const UNITS_PER_METER = 100;
/** Kleinste und größte sichtbare Breite in SVG-Einheiten. */
export interface Limits { min: number; max: number }
/** Zeichnung der Sonde: 1 cm bis 60 m. */
export const ROOT_LIMITS: Limits = { min: 1, max: 6000 };

/** Ab diesem Anteil der Ansicht öffnet sich die feinere Zeichnung eines Teils.
 *  Gemittelt über Breite und Höhe, damit auch flache Teile erreichbar sind. */
export const ENTER_AT = 0.7;
/** Unter diesem Anteil geht es zurück zur gröberen Zeichnung. */
export const LEAVE_AT = 0.4;
export const shouldEnter = (part: Box, view: Box): boolean => Math.sqrt((part.w * part.h) / (view.w * view.h)) >= ENTER_AT;
export const shouldLeave = (whole: Box, view: Box): boolean => Math.max(whole.w / view.w, whole.h / view.h) < LEAVE_AT;

/** Ausschnitt um ein Teil, der nach dem Zurückgehen nicht sofort wieder hineinspringt. */
export function around(part: Box, aspect: number): Box {
  const pad = 1 / ((ENTER_AT + LEAVE_AT) / 2);
  const w = part.w * pad;
  const h = part.h * pad;
  return fit({ x: part.x + (part.w - w) / 2, y: part.y + (part.h - h) / 2, w, h }, aspect);
}

/** Erweitert einen Ausschnitt auf das Seitenverhältnis der Zeichenfläche. */
export function fit(box: Box, aspect: number): Box {
  const w = Math.max(box.w, box.h * aspect);
  const h = w / aspect;
  return { x: box.x + (box.w - w) / 2, y: box.y + (box.h - h) / 2, w, h };
}

/** Zoomt um einen Punkt, der dabei an seiner Stelle im Bild bleibt. */
export function zoomAt(box: Box, at: Point, factor: number, limits = ROOT_LIMITS): Box {
  const w = Math.min(limits.max, Math.max(limits.min, box.w / factor));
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
export function scaleBar(unitsPerPx: number, maxPx: number, unitsPerMeter = UNITS_PER_METER): { px: number; label: string } {
  const max = (maxPx * unitsPerPx) / unitsPerMeter;
  const pow = 10 ** Math.floor(Math.log10(max));
  const meters = ([5, 2, 1].find((m) => m * pow <= max) ?? 1) * pow;
  const [value, unit] = meters >= 1 ? [meters, 'm'] : meters >= 0.01 ? [meters * 100, 'cm'] : [meters * 1000, 'mm'];
  return {
    px: (meters * unitsPerMeter) / unitsPerPx,
    label: `${new Intl.NumberFormat('de-DE', { maximumSignificantDigits: 3 }).format(value)} ${unit}`,
  };
}
