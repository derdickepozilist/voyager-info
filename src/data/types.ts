// Schema, auf das sich auch src/data/parts.json stützt.
export type Probe = 'voyager-1' | 'voyager-2';

export interface Source {
  title: string;
  publisher: string;
  url: string;
  retrieved: string;
}

export interface Spec {
  id: string;
  label: string;
  value: number | string | { min: number; max: number };
  unit: string | null;
  appliesTo: Probe[];
  certainty: 'documented' | 'approximate' | 'conflicting';
  sourceIds: string[];
  note?: string;
}

export interface Part {
  id: string;
  name: { de: string; en: string };
  parentId: string | null;
  summary: string;
  summarySourceIds: string[];
  specs: Spec[];
}

export interface PartsFile {
  schemaVersion: number;
  sources: Record<string, Source>;
  parts: Part[];
}
