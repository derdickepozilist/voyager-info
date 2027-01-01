import { describe, expect, it } from 'vitest';
import drawing from '../src/assets/voyager.svg?raw';
import { drawnPartNames, placeholderParts } from '../src/data/placeholder-parts';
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

  it('hat für jede Gruppe eine eindeutige ID und einen Namen', () => {
    expect(new Set(ids).size).toBe(ids.length);
    expect([...ids].sort()).toEqual(Object.keys(drawnPartNames).sort());
  });

  it('belegt jede Angabe mit einer vorhandenen Quelle', () => {
    for (const part of placeholderParts.parts) {
      expect(ids).toContain(part.id);
      for (const spec of part.specs) {
        expect(spec.sourceIds.length).toBeGreaterThan(0);
        for (const id of spec.sourceIds) expect(placeholderParts.sources).toHaveProperty(id);
      }
    }
  });
});
