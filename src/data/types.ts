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
  /** Nur gesetzt, wenn die Quelle Messung und Forderung unterscheidet. */
  basis?: 'measured' | 'specified';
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

/** Offene Frage mit der Angabe, wo gesucht wurde. */
export interface Gap {
  question: string;
  status: 'open' | 'source-located';
  checkedSources: string[];
  checkedAt: string;
  /** Nächste Spur: Quelle ist bekannt, aber nicht zugänglich. */
  leadSourceId?: string;
}

/** Eigene, feinere Zeichnung eines Teils in src/drawings. */
export interface Drawing {
  src: string;
  view: 'front' | 'side' | 'section' | 'cutaway' | 'schematic';
  /** SVG-Einheiten je Meter, null bei nicht maßstäblichen Zeichnungen. */
  unitsPerMeter: number | null;
  note: string;
}

/** Erklärende Zeichnung in der Infotafel, Datei in src/figures. */
export interface Figure {
  src: string;
  alt: string;
  caption: string;
  sources: Citation[];
}

export interface Part {
  id: string;
  kind: string;
  parentId: string | null;
  name: { de: string; en: string };
  summary: string;
  summarySources: Citation[];
  specs: Spec[];
  gaps: (string | Gap)[];
  drawing?: Drawing;
  figure?: Figure;
  /** IDs verwandter Teile an anderen Ästen des Baums. */
  related?: string[];
  status?: Record<Probe, Status>;
}

/** Erklärung einer Wissenschaft oder eines Begriffs, in science.json. */
export interface Topic {
  id: string;
  group: string;
  name: { de: string; en: string };
  question: string;
  summary: string;
  summarySources: Citation[];
  figure: Pick<Figure, 'src' | 'alt'>;
  /** Abschnitte ohne Quelle enthalten nur einen Vergleich, keine Messwerte. */
  sections: { title: string; text: string; sources: Citation[] }[];
  /** IDs der Instrumente, die dazu gemessen haben. */
  instruments: string[];
  related: string[];
}

export interface Finding {
  when: string;
  text: string;
  sources: Citation[];
  topic: string;
}

export interface ScienceFile {
  groups: { id: string; name: string }[];
  topics: Topic[];
  /** Je Instrument das wichtigste Thema und die Erkenntnisse nach Jahr. */
  instruments: { id: string; topic: string; findings: Finding[] }[];
}

export interface PartsFile {
  schemaVersion: number;
  statusAsOf: string;
  sources: Record<string, Source>;
  parts: Part[];
}
