import { describe, expect, it } from 'vitest';
import drawing from '../src/assets/voyager.svg?raw';
import { data, partById, specRows } from '../src/data';
import { PROBES, type Part, type Spec } from '../src/data/types';
import { fit, scaleBar, zoomAt } from '../src/viewport';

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
  });
});

describe('Zeichnung und Daten', () => {
  const ids = [...drawing.matchAll(/<g id="([^"]+)" class="part">/g)].map((m) => m[1]!);

  it('zeichnet jedes Teil aus den Daten genau einmal', () => {
    const expected = data.parts.filter((p) => p.parentId !== null).map((p) => p.id);
    expect([...ids].sort()).toEqual(expected.sort());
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
