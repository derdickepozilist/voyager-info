import json from './parts.json';
import type { Part, PartsFile, Probe, Spec } from './types';

// TypeScript leitet aus JSON nur weite Typen ab, etwa string statt 'voyager-1'.
export const data = json as unknown as PartsFile;

const byId = new Map(data.parts.map((p) => [p.id, p]));
export const partById = (id: string): Part | undefined => byId.get(id);
export const childrenOf = (id: string): Part[] => data.parts.filter((p) => p.parentId === id);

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
