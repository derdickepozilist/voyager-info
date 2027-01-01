// Typen zu parts.json. Die Felder erklärt README.md in diesem Ordner.
export type Probe = 'voyager-1' | 'voyager-2';
export const PROBES: readonly Probe[] = ['voyager-1', 'voyager-2'];
export const PROBE_NAMES: Record<Probe, string> = { 'voyager-1': 'Voyager 1', 'voyager-2': 'Voyager 2' };

export interface Source {
  title: string;
  publisher: string;
  year: number | null;
  url: string;
  retrieved: string;
}

export interface Citation {
  sourceId: string;
  locator: string | null;
}

export interface Spec {
  id: string;
  key: string;
  label: string;
  value: number | string | { min: number; max: number };
  unit: string | null;
  appliesTo: Probe[];
  certainty: 'documented' | 'approximate' | 'conflicting';
  sources: Citation[];
  note?: string;
}

export interface Status {
  state: 'on' | 'off';
  since: string | null;
  reason: 'power' | 'degraded' | null;
  sources: Citation[];
  note?: string;
}

export interface Part {
  id: string;
  kind: string;
  parentId: string | null;
  name: { de: string; en: string };
  summary: string;
  summarySources: Citation[];
  specs: Spec[];
  gaps: string[];
  status?: Record<Probe, Status>;
}

export interface PartsFile {
  schemaVersion: number;
  statusAsOf: string;
  sources: Record<string, Source>;
  parts: Part[];
}
