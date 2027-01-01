import { describe, expect, it } from 'vitest';
import drawing from '../src/assets/voyager.svg?raw';
import { childrenOf, data, hasDrawing, homeOf, partById, pathTo, ROOT_ID, science, scienceOf, specRows, topicById } from '../src/data';
import { PROBES, type Part, type Spec } from '../src/data/types';
import { around, fit, scaleBar, shouldEnter, shouldLeave, zoomAt } from '../src/viewport';

describe('Ausschnitt', () => {
  const box = { x: -100, y: -50, w: 200, h: 100 };

  it('hält beim Zoomen den Punkt unter dem Zeiger fest', () => {
    const at = { x: 30, y: -20 };
    const next = zoomAt(box, at, 4);
    expect(next.w).toBe(50);
    expect((at.x - next.x) / next.w).toBeCloseTo((at.x - box.x) / box.w);
    expect((at.y - next.y) / next.h).toBeCloseTo((at.y - box.y) / box.h);
  });

  it('zoomt nicht über die Grenzen hinaus', () => {
    expect(zoomAt(box, { x: 0, y: 0 }, 1e9).w).toBe(1);
    expect(zoomAt(box, { x: 0, y: 0 }, 1e-9).w).toBe(6000);
  });

  it('zeigt den ganzen Ausschnitt auch im Hochformat', () => {
    expect(fit(box, 0.5)).toEqual({ x: -100, y: -200, w: 200, h: 400 });
  });

  it('wählt runde Längen für den Maßstab', () => {
    expect(scaleBar(1, 140)).toEqual({ px: 100, label: '1 m' });
    expect(scaleBar(0.01, 140)).toEqual({ px: 100, label: '1 cm' });
    expect(scaleBar(0.001, 140).label).toBe('1 mm');
    expect(scaleBar(10, 140, 1000).label).toBe('1 m');
  });

  it('öffnet die feinere Zeichnung ab 70 % und springt beim Zurückgehen nicht wieder hinein', () => {
    const part = { x: 0, y: 0, w: 70, h: 70 };
    expect(shouldEnter(part, { x: 0, y: 0, w: 101, h: 101 })).toBe(false);
    expect(shouldEnter(part, { x: 0, y: 0, w: 100, h: 100 })).toBe(true);
    for (const aspect of [0.5, 1, 2.2]) {
      expect(shouldEnter(part, around(part, aspect))).toBe(false);
      expect(shouldLeave(part, fit(part, aspect))).toBe(false);
    }
    expect(shouldLeave(part, { x: 0, y: 0, w: 176, h: 176 })).toBe(true);
  });
});

describe('Zeichnung und Daten', () => {
  const files = import.meta.glob<string>('../src/drawings/*.svg', { query: '?raw', import: 'default', eager: true });
  const drawings = new Map([[ROOT_ID, drawing]]);
  for (const p of data.parts) if (p.drawing) drawings.set(p.id, files[`../src/drawings/${p.drawing.src}`] ?? '');
  const drawn = (svg: string) => [...svg.matchAll(/<g (?:data-part-id|id)="([^"]+)" class="part">/g)].map((m) => m[1]!);

  it('zeichnet jedes Teil in der Zeichnung, zu der es gehört', () => {
    for (const part of data.parts) {
      if (part.id === ROOT_ID) continue;
      expect(drawn(drawings.get(homeOf(part.id))!), part.id).toContain(part.id);
    }
  });

  it('kennt jedes gezeichnete Teil und jede Datei', () => {
    for (const [id, svg] of drawings) {
      expect(drawn(svg).length, id).toBeGreaterThan(0);
      // Gezeichnet sind eigene Teile oder solche, auf die eines davon verweist.
      const own = drawn(svg).filter((p) => pathTo(p).some((x) => x.id === id));
      const linked = own.flatMap((p) => partById(p)!.related ?? []);
      for (const p of drawn(svg)) expect([...own, ...linked], p).toContain(p);
    }
    expect(Object.keys(files)).toHaveLength(drawings.size - 1);
    const ids = drawn(drawing);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('bildet einen Baum ohne Kreise und mit eindeutigen IDs', () => {
    expect(new Set(data.parts.map((p) => p.id)).size).toBe(data.parts.length);
    const specs = data.parts.flatMap((p) => p.specs.map((s) => s.id));
    expect(new Set(specs).size).toBe(specs.length);
    for (const p of data.parts) expect(pathTo(p.id)[0]!.id, p.id).toBe(ROOT_ID);
  });

  it('führt von der Sonde bis zur Dipolfolie', () => {
    expect(pathTo('hga-subreflector-dipole-layer').map((p) => p.id)).toEqual([ROOT_ID, 'high-gain-antenna', 'hga-subreflector', 'hga-subreflector-dipole-layer']);
    expect(homeOf('hga-subreflector-dipole-layer')).toBe('hga-subreflector');
    expect(hasDrawing('hga-subreflector-dipole-layer')).toBe(false);
  });

  it('arbeitet jede Baugruppe und jedes Instrument mit eigener Zeichnung und Unterteilen aus', () => {
    // Funkanlage und Bordcomputer sind in der Zeichnung des Busses schon Einzelteile.
    const flat = ['bus-telecom', 'bus-computers'];
    for (const part of data.parts.filter((p) => ['assembly', 'instrument'].includes(p.kind) && !flat.includes(p.id))) {
      expect(hasDrawing(part.id), part.id).toBe(true);
      expect(childrenOf(part.id).length, part.id).toBeGreaterThanOrEqual(2);
    }
  });

  it('findet jede erklärende Zeichnung', () => {
    const figures = import.meta.glob('../src/figures/*.svg');
    const used = [...data.parts.flatMap((p) => p.figure ?? []), ...science.topics.map((t) => ({ ...t.figure, sources: t.summarySources }))];
    for (const f of used) {
      expect(figures).toHaveProperty([`../src/figures/${f.src}`]);
      for (const c of f.sources) expect(data.sources).toHaveProperty([c.sourceId]);
    }
    expect(Object.keys(figures)).toHaveLength(new Set(used.map((f) => f.src)).size);
  });

  it('erklärt zu jedem Instrument die Wissenschaft und belegt jede Erkenntnis', () => {
    for (const part of data.parts.filter((p) => p.kind === 'instrument')) {
      const known = scienceOf(part.id);
      expect(topicById(known?.topic ?? '')?.instruments, part.id).toContain(part.id);
      expect(known!.findings.length, part.id).toBeGreaterThanOrEqual(2);
      for (const f of known!.findings) {
        expect(topicById(f.topic)?.instruments, f.text).toContain(part.id);
        expect(f.sources.length, f.text).toBeGreaterThan(0);
        for (const c of f.sources) expect(data.sources).toHaveProperty([c.sourceId]);
      }
    }
  });

  it('verknüpft Themen nur mit vorhandenen Instrumenten, Themen und Quellen', () => {
    for (const t of science.topics) {
      expect(science.groups.map((g) => g.id)).toContain(t.group);
      for (const id of t.instruments) expect(partById(id)?.kind, id).toBe('instrument');
      for (const id of t.related) expect(topicById(id), id).toBeDefined();
      for (const c of [...t.summarySources, ...t.sections.flatMap((s) => s.sources)]) expect(data.sources).toHaveProperty([c.sourceId]);
      // Nur Vergleiche aus dem Alltag kommen ohne Quelle aus.
      for (const s of t.sections) if (!s.sources.length) expect(['Stell dir vor', 'Probier es selbst'], t.id).toContain(s.title);
    }
  });

  it('verweist nur auf vorhandene Teile', () => {
    for (const part of data.parts) for (const id of part.related ?? []) expect(partById(id), id).toBeDefined();
  });

  it('nennt bei jeder offenen Frage, wo gesucht wurde', () => {
    for (const gap of data.parts.flatMap((p) => p.gaps)) {
      if (typeof gap === 'string') continue;
      expect(gap.checkedSources.length, gap.question).toBeGreaterThan(0);
      expect(Boolean(gap.leadSourceId), gap.question).toBe(gap.status === 'source-located');
      for (const id of [...gap.checkedSources, ...(gap.leadSourceId ? [gap.leadSourceId] : [])]) expect(data.sources).toHaveProperty([id]);
    }
  });

  it('belegt jede Angabe mit einer vorhandenen Quelle', () => {
    for (const part of data.parts) {
      if (part.parentId) expect(partById(part.parentId), part.id).toBeDefined();
      const cited = [part.summarySources, ...part.specs.map((s) => s.sources), ...PROBES.flatMap((p) => part.status?.[p].sources ?? [])];
      for (const c of cited.flat()) expect(data.sources).toHaveProperty([c.sourceId]);
      for (const spec of part.specs) expect(spec.sources.length, spec.id).toBeGreaterThan(0);
    }
  });

  it('trennt gemeinsame Werte von Werten einzelner Sonden', () => {
    const spec = (key: string, value: number, appliesTo: Spec['appliesTo']) => ({ key, value, appliesTo }) as Spec;
    const rows = specRows({
      specs: [spec('a', 1, ['voyager-1', 'voyager-2']), spec('b', 2, ['voyager-1']), spec('b', 3, ['voyager-2'])],
    } as Part);
    expect(rows.map((r) => r.key)).toEqual(['a', 'b']);
    expect(rows[0]!.shared.map((s) => s.value)).toEqual([1]);
    expect(rows[1]!.shared).toEqual([]);
    expect(PROBES.map((p) => rows[1]!.only[p].map((s) => s.value))).toEqual([[2], [3]]);
  });
});
