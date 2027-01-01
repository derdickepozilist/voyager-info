import json from './parts.json';
import scienceJson from './science.json';
import type { Part, PartsFile, Probe, ScienceFile, Spec, Topic } from './types';

// TypeScript leitet aus JSON nur weite Typen ab, etwa string statt 'voyager-1'.
export const data = json as unknown as PartsFile;
export const science: ScienceFile = scienceJson;

const byId = new Map(data.parts.map((p) => [p.id, p]));
export const partById = (id: string): Part | undefined => byId.get(id);
export const childrenOf = (id: string): Part[] => data.parts.filter((p) => p.parentId === id);

export const topicById = (id: string): Topic | undefined => science.topics.find((t) => t.id === id);
export const scienceOf = (partId: string) => science.instruments.find((i) => i.id === partId);

/** Die Sonde selbst. Ihre Zeichnung ist die oberste Ebene. */
export const ROOT_ID = data.parts.find((p) => p.parentId === null)!.id;
export const hasDrawing = (id: string): boolean => id === ROOT_ID || Boolean(partById(id)?.drawing);

/** Alle Teile von der Sonde bis zum genannten Teil. */
export function pathTo(id: string): Part[] {
  const path: Part[] = [];
  for (let p = partById(id); p && !path.includes(p); p = p.parentId ? partById(p.parentId) : undefined) path.unshift(p);
  return path;
}

/** Zeichnung, in der ein Teil als Einzelteil zu sehen ist. */
export const homeOf = (id: string): string =>
  pathTo(id).slice(0, -1).reverse().find((p) => hasDrawing(p.id))?.id ?? ROOT_ID;

export interface SpecRow {
  key: string;
  /** Gilt für beide Sonden gemeinsam, bei Widersprüchen mehrere Werte. */
  shared: Spec[];
  /** Gilt nur für eine Sonde. */
  only: Record<Probe, Spec[]>;
}

/** Fasst Werte mit demselben Schlüssel zusammen und trennt sie nach Sonde. */
export function specRows(part: Part): SpecRow[] {
  const rows = new Map<string, SpecRow>();
  for (const spec of part.specs) {
    const row = rows.get(spec.key) ?? { key: spec.key, shared: [], only: { 'voyager-1': [], 'voyager-2': [] } };
    rows.set(spec.key, row);
    if (spec.appliesTo.length > 1) row.shared.push(spec);
    else for (const probe of spec.appliesTo) row.only[probe].push(spec);
  }
  return [...rows.values()];
}
