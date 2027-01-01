import './style.css';
import drawing from './assets/voyager.svg?raw';
import { data, partById } from './data';
import { PROBE_NAMES, type Probe } from './data/types';
import { formatDate, renderPanel } from './panel';
import { starfield } from './stars';
import { fit, keepInside, scaleBar, zoomAt, type Box, type Point } from './viewport';

const $ = <T extends Element>(selector: string, root: ParentNode = document): T => {
  const node = root.querySelector<T>(selector);
  if (!node) throw new Error(`Element fehlt: ${selector}`);
  return node;
};

$('#sky').innerHTML = starfield();
const stage = $<HTMLElement>('#stage');
stage.innerHTML = drawing;
const svg = $<SVGSVGElement>('svg', stage);
const panel = $<HTMLElement>('#panel');
const panelBody = $<HTMLElement>('#panel-body');
const hint = $<HTMLElement>('#hint');
const scale = $<HTMLElement>('#scale');

svg.setAttribute('preserveAspectRatio', 'none');
svg.setAttribute('role', 'group');
svg.setAttribute('aria-label', 'Zeichnung der Voyager-Sonde');

// ---------- Ausschnitt ----------
const { x, y, width, height } = svg.viewBox.baseVal;
const whole: Box = { x, y, w: width, h: height };
const aspect = () => stage.clientWidth / stage.clientHeight;
let view = fit(whole, aspect());

function show(next: Box): void {
  view = keepInside(next, whole);
  svg.setAttribute('viewBox', `${view.x} ${view.y} ${view.w} ${view.h}`);
  const bar = scaleBar(view.w / stage.clientWidth, scale.clientWidth);
  $<HTMLElement>('i', scale).style.width = `${bar.px}px`;
  $<HTMLElement>('span', scale).textContent = bar.label;
}

function toDrawing(clientX: number, clientY: number): Point {
  const r = stage.getBoundingClientRect();
  return {
    x: view.x + ((clientX - r.left) / r.width) * view.w,
    y: view.y + ((clientY - r.top) / r.height) * view.h,
  };
}

const zoomCenter = (factor: number) =>
  show(zoomAt(view, { x: view.x + view.w / 2, y: view.y + view.h / 2 }, factor));

$('#zoom-in').addEventListener('click', () => zoomCenter(1.6));
$('#zoom-out').addEventListener('click', () => zoomCenter(1 / 1.6));
$('#zoom-all').addEventListener('click', () => show(fit(whole, aspect())));

// Beim Ändern der Fenstergröße bleiben Bildmitte und Maßstab erhalten.
let stageWidth = stage.clientWidth;
new ResizeObserver(() => {
  if (!stage.clientWidth || !stage.clientHeight) return;
  const w = (view.w * stage.clientWidth) / stageWidth;
  const h = w / aspect();
  stageWidth = stage.clientWidth;
  show({ x: view.x + (view.w - w) / 2, y: view.y + (view.h - h) / 2, w, h });
}).observe(stage);

stage.addEventListener(
  'wheel',
  (e) => {
    e.preventDefault();
    const px = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1);
    // ctrlKey meldet der Browser auch beim Aufziehen auf dem Trackpad.
    show(zoomAt(view, toDrawing(e.clientX, e.clientY), Math.exp(-px * (e.ctrlKey ? 0.01 : 0.0016))));
  },
  { passive: false },
);

// ---------- Ziehen, Aufziehen, Klicken ----------
const DRAG_THRESHOLD = 5;
const pointers = new Map<number, Point>();
let start: Point = { x: 0, y: 0 };
let moved = false;

stage.addEventListener('pointerdown', (e) => {
  if (e.button !== 0) return;
  if (pointers.size === 0) {
    start = { x: e.clientX, y: e.clientY };
    moved = false;
  } else {
    moved = true;
  }
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
});

window.addEventListener('pointermove', (e) => {
  const last = pointers.get(e.pointerId);
  if (!last) return;
  const now = { x: e.clientX, y: e.clientY };
  if (!moved) {
    if (Math.hypot(now.x - start.x, now.y - start.y) < DRAG_THRESHOLD) return;
    moved = true;
  }
  stage.classList.add('dragging');
  const before = [...pointers.values()];
  pointers.set(e.pointerId, now);
  const after = [...pointers.values()];
  const [a0, b0] = before;
  const [a1, b1] = after;
  if (!a0 || !a1) return;
  const mid = (p: Point, q?: Point): Point => (q ? { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 } : p);
  const m0 = mid(a0, b0);
  const m1 = mid(a1, b1);
  const k = view.w / stage.clientWidth;
  let next = { ...view, x: view.x - (m1.x - m0.x) * k, y: view.y - (m1.y - m0.y) * k };
  if (b0 && b1) {
    const d0 = Math.hypot(a0.x - b0.x, a0.y - b0.y);
    const d1 = Math.hypot(a1.x - b1.x, a1.y - b1.y);
    const r = stage.getBoundingClientRect();
    const at = { x: next.x + (m1.x - r.left) * k, y: next.y + (m1.y - r.top) * k };
    if (d0 > 0 && d1 > 0) next = zoomAt(next, at, d1 / d0);
  }
  show(next);
});

const release = (e: PointerEvent) => {
  pointers.delete(e.pointerId);
  if (pointers.size === 0) stage.classList.remove('dragging');
};
window.addEventListener('pointerup', release);
window.addEventListener('pointercancel', release);

// ---------- Sonde und Auswahl ----------
const parts = [...svg.querySelectorAll<SVGGElement>('g.part')];
const probeButtons = [...document.querySelectorAll<HTMLButtonElement>('#probes button')];
const instruments = data.parts.filter((p) => p.status);
let probe: Probe = 'voyager-1';
let selected: string | null = null;

function render(): void {
  for (const b of probeButtons) b.setAttribute('aria-pressed', String(b.dataset.probe === probe));
  const running = instruments.filter((p) => p.status?.[probe].state === 'on').length;
  $('#running').textContent = `${running} von ${instruments.length} Instrumenten in Betrieb`;
  $('#as-of').textContent = `Stand ${formatDate(data.statusAsOf)}`;
  svg.setAttribute('aria-label', `Zeichnung von ${PROBE_NAMES[probe]}`);

  for (const g of parts) {
    const part = partById(g.id);
    const state = part?.status?.[probe].state;
    const name = (part?.name.de ?? g.id) + (state ? (state === 'on' ? ', in Betrieb' : ', abgeschaltet') : '');
    g.classList.toggle('on', state === 'on');
    g.classList.toggle('selected', g.id === selected);
    g.setAttribute('aria-pressed', String(g.id === selected));
    g.setAttribute('aria-label', name);
    $('title', g).textContent = name;
  }

  const part = selected ? partById(selected) : undefined;
  panel.hidden = !part;
  hint.hidden = Boolean(part);
  if (part) renderPanel(panelBody, part, probe, (id) => select(id, true));
}

function select(id: string | null, focusPanel = false): void {
  const previous = selected;
  const hadFocus = panel.contains(document.activeElement);
  selected = id;
  render();
  if (id) {
    panel.scrollTop = 0;
    if (focusPanel) $<HTMLElement>('h2', panelBody).focus();
  } else if (previous && hadFocus) {
    parts.find((g) => g.id === previous)?.focus();
  }
}

for (const g of parts) {
  g.setAttribute('role', 'button');
  g.setAttribute('tabindex', '0');
  g.prepend(document.createElementNS('http://www.w3.org/2000/svg', 'title'));
  g.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    select(g.id, true);
  });
}

for (const b of probeButtons) {
  b.addEventListener('click', () => {
    probe = b.dataset.probe as Probe;
    render();
  });
}

stage.addEventListener('click', (e) => {
  if (moved) return;
  select((e.target as Element).closest('g.part')?.id ?? null);
});
$('#close').addEventListener('click', () => select(null));
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && selected) select(null);
});

render();
show(view);
