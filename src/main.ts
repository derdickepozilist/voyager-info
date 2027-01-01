import './style.css';
import drawing from './assets/voyager.svg?raw';
import { data, hasDrawing, homeOf, partById, pathTo, ROOT_ID, topicById } from './data';
import { PROBE_NAMES, type Probe } from './data/types';
import { formatDate, renderPanel, renderScience, renderTopic } from './panel';
import { starfield } from './stars';
import {
  around, fit, keepInside, ROOT_LIMITS, scaleBar, shouldEnter, shouldLeave, UNITS_PER_METER, zoomAt,
  type Box, type Limits, type Point,
} from './viewport';

const $ = <T extends Element>(selector: string, root: ParentNode = document): T => {
  const node = root.querySelector<T>(selector);
  if (!node) throw new Error(`Element fehlt: ${selector}`);
  return node;
};

$('#sky').innerHTML = starfield();
const stage = $<HTMLElement>('#stage');
const panel = $<HTMLElement>('#panel');
const panelBody = $<HTMLElement>('#panel-body');
const hint = $<HTMLElement>('#hint');
const scale = $<HTMLElement>('#scale');
const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

// ---------- Zeichnungen ----------
/** Die gerade gezeigte Zeichnung: die Sonde oder ein Teil mit eigener Zeichnung. */
interface Scene {
  id: string;
  svg: SVGSVGElement;
  whole: Box;
  limits: Limits;
  unitsPerMeter: number | null;
  parts: SVGGElement[];
}

// Feinere Zeichnungen lädt der Browser erst, wenn sie gebraucht werden.
const loaders = import.meta.glob<string>('./drawings/*.svg', { query: '?raw', import: 'default' });
const loaded = new Map<string, Promise<string>>();
function load(id: string): Promise<string> {
  const known = loaded.get(id);
  if (known) return known;
  const loader = loaders[`./drawings/${partById(id)?.drawing?.src}`];
  const markup = id === ROOT_ID ? Promise.resolve(drawing) : loader ? loader() : Promise.reject(new Error(`Zeichnung fehlt: ${id}`));
  loaded.set(id, markup);
  markup.catch(() => loaded.delete(id));
  return markup;
}

// In Detailzeichnungen kann ein Teil aus mehreren Gruppen bestehen.
const partId = (g: Element): string => (g as SVGGElement).dataset.partId ?? g.id;

function mount(id: string, markup: string): Scene {
  stage.innerHTML = markup;
  const svg = $<SVGSVGElement>('svg', stage);
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.setAttribute('role', 'group');
  const { x, y, width, height } = svg.viewBox.baseVal;
  const root = id === ROOT_ID;
  const parts = [...svg.querySelectorAll<SVGGElement>('g.part')];
  const seen = new Set<string>();
  for (const g of parts) {
    g.prepend(document.createElementNS('http://www.w3.org/2000/svg', 'title'));
    if (seen.has(partId(g))) {
      g.setAttribute('aria-hidden', 'true');
      continue;
    }
    seen.add(partId(g));
    g.setAttribute('role', 'button');
    g.setAttribute('tabindex', '0');
    g.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      select(partId(g), true);
    });
  }
  return {
    id, svg, parts,
    whole: { x, y, w: width, h: height },
    limits: root ? ROOT_LIMITS : { min: width / 400, max: Math.max(width, height) * 20 },
    unitsPerMeter: root ? UNITS_PER_METER : (partById(id)?.drawing?.unitsPerMeter ?? null),
  };
}

const groupsOf = (id: string) => scene.parts.filter((g) => partId(g) === id);

/** Umriss eines Teils in der aktuellen Zeichnung. */
function boxOf(id: string): Box | null {
  const boxes = groupsOf(id).map((g) => g.getBBox());
  if (!boxes.length) return null;
  const x = Math.min(...boxes.map((b) => b.x));
  const y = Math.min(...boxes.map((b) => b.y));
  return { x, y, w: Math.max(...boxes.map((b) => b.x + b.width)) - x, h: Math.max(...boxes.map((b) => b.y + b.height)) - y };
}

// ---------- Ausschnitt ----------
const aspect = () => stage.clientWidth / stage.clientHeight;
let scene = mount(ROOT_ID, drawing);

const narrow = window.matchMedia('(max-width: 760px)');

/** Ganze Zeichnung. Detailzeichnungen bleiben dabei frei von Kopfzeile und Knöpfen, auf dem Telefon auch die Sonde. */
function overview(): Box {
  if (scene.id === ROOT_ID && !narrow.matches) return fit(scene.whole, aspect());
  const { clientWidth: w, clientHeight: h } = stage;
  const head = $<HTMLElement>('header').offsetHeight + 16;
  const foot = 80;
  const free = Math.max(h - head - foot, h * 0.3);
  const k = Math.max(scene.whole.w / w, scene.whole.h / free);
  return { x: scene.whole.x + (scene.whole.w - w * k) / 2, y: scene.whole.y + scene.whole.h / 2 - (head + free / 2) * k, w: w * k, h: h * k };
}
let view = fit(scene.whole, aspect());
/** Die Ansicht zeigt alles und passt sich an, bis jemand zoomt oder schiebt. */
let showsAll = true;

function show(next: Box): void {
  view = keepInside(next, scene.whole);
  scene.svg.setAttribute('viewBox', `${view.x} ${view.y} ${view.w} ${view.h}`);
  const bar = scene.unitsPerMeter ? scaleBar(view.w / stage.clientWidth, scale.clientWidth, scene.unitsPerMeter) : null;
  $<HTMLElement>('i', scale).hidden = !bar;
  if (bar) $<HTMLElement>('i', scale).style.width = `${bar.px}px`;
  $<HTMLElement>('span', scale).textContent = bar?.label ?? 'Nicht maßstäblich';
}

function showAll(): void {
  showsAll = true;
  show(overview());
}

function toDrawing(clientX: number, clientY: number): Point {
  const r = stage.getBoundingClientRect();
  return {
    x: view.x + ((clientX - r.left) / r.width) * view.w,
    y: view.y + ((clientY - r.top) / r.height) * view.h,
  };
}

/** Zoomt um eine Stelle auf dem Bildschirm und wechselt dabei, wenn nötig, die Zeichnung. */
function zoom(clientX: number, clientY: number, factor: number): void {
  if (switching) return;
  showsAll = false;
  show(zoomAt(view, toDrawing(clientX, clientY), factor, scene.limits));
  followZoom(clientX, clientY, factor);
}

function followZoom(clientX: number, clientY: number, factor: number): void {
  if (factor > 1) {
    const target = document.elementFromPoint(clientX, clientY)?.closest('g.part');
    const id = target && stage.contains(target) ? partId(target) : null;
    const box = id && hasDrawing(id) ? boxOf(id) : null;
    if (id && box && shouldEnter(box, view)) void go(id, selected && id, { topic });
  } else if (factor < 1 && scene.id !== ROOT_ID && shouldLeave(scene.whole, view)) {
    void go(homeOf(scene.id), selected && scene.id, { from: scene.id, topic });
  }
}

const zoomCenter = (factor: number) => {
  const r = stage.getBoundingClientRect();
  zoom(r.left + r.width / 2, r.top + r.height / 2, factor);
};

$('#zoom-in').addEventListener('click', () => zoomCenter(1.6));
$('#zoom-out').addEventListener('click', () => zoomCenter(1 / 1.6));
$('#zoom-all').addEventListener('click', () => showAll());

// Beim Ändern der Fenstergröße bleiben Bildmitte und Maßstab erhalten.
let stageWidth = stage.clientWidth;
new ResizeObserver(() => {
  if (!stage.clientWidth || !stage.clientHeight) return;
  if (showsAll) {
    stageWidth = stage.clientWidth;
    showAll();
    return;
  }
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
    zoom(e.clientX, e.clientY, Math.exp(-px * (e.ctrlKey ? 0.01 : 0.0016)));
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
  if (!last || switching) return;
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
  let factor = 1;
  let next = { ...view, x: view.x - (m1.x - m0.x) * k, y: view.y - (m1.y - m0.y) * k };
  if (b0 && b1) {
    const d0 = Math.hypot(a0.x - b0.x, a0.y - b0.y);
    const d1 = Math.hypot(a1.x - b1.x, a1.y - b1.y);
    const r = stage.getBoundingClientRect();
    const at = { x: next.x + (m1.x - r.left) * k, y: next.y + (m1.y - r.top) * k };
    if (d0 > 0 && d1 > 0) factor = d1 / d0;
    next = zoomAt(next, at, factor, scene.limits);
  }
  showsAll = false;
  show(next);
  followZoom(m1.x, m1.y, factor);
});

const release = (e: PointerEvent) => {
  pointers.delete(e.pointerId);
  if (pointers.size === 0) stage.classList.remove('dragging');
};
window.addEventListener('pointerup', release);
window.addEventListener('pointercancel', release);

// ---------- Sonde und Auswahl ----------
const probeButtons = [...document.querySelectorAll<HTMLButtonElement>('#probes button')];
const instruments = data.parts.filter((p) => p.status);
let probe: Probe = 'voyager-1';
let selected: string | null = null;
/** Offenes Thema der Infotafel. 'alle' steht für die Übersicht. */
const ALL_TOPICS = 'alle';
let topic: string | null = null;

function render(): void {
  for (const b of probeButtons) b.setAttribute('aria-pressed', String(b.dataset.probe === probe));
  const running = instruments.filter((p) => p.status?.[probe].state === 'on').length;
  $('#running').textContent = `${running} von ${instruments.length} Instrumenten in Betrieb`;
  $('#as-of').textContent = `Stand ${formatDate(data.statusAsOf)}`;
  const root = scene.id === ROOT_ID;
  const own = partById(scene.id)?.drawing;
  scene.svg.setAttribute('aria-label', root ? `Zeichnung von ${PROBE_NAMES[probe]}` : `Zeichnung: ${partById(scene.id)?.name.de}`);
  $<HTMLElement>('#legend').hidden = !root;
  $<HTMLElement>('#drawing-note').hidden = !own;
  $('#drawing-note').textContent = own?.note ?? '';
  $('#zoom-all').textContent = root ? 'Ganze Sonde' : 'Alles zeigen';
  hint.textContent = root ? 'Klicke auf ein Teil der Sonde, zum Beispiel auf die Schüssel.' : 'Klicke auf ein Teil der Zeichnung.';

  const explained = topic ? topicById(topic) : undefined;
  for (const g of scene.parts) {
    const id = partId(g);
    const part = partById(id);
    const state = part?.status?.[probe].state;
    const name = (part?.name.de ?? id) + (state ? (state === 'on' ? ', in Betrieb' : ', abgeschaltet') : '');
    g.classList.toggle('on', state === 'on');
    g.classList.toggle('selected', id === selected || Boolean(explained?.instruments.includes(id)));
    if (g.hasAttribute('role')) {
      g.setAttribute('aria-pressed', String(id === selected));
      g.setAttribute('aria-label', name);
    }
    $('title', g).textContent = name;
  }

  renderPath();
  const shown = partById(selected ?? scene.id);
  const page = explained?.name.de ?? (topic ? 'Was Voyager entdeckt hat' : shown && shown.id !== ROOT_ID ? shown.name.de : '');
  document.title = page ? `${page} – Voyager erkunden` : 'Voyager erkunden';
  const part = selected ? partById(selected) : undefined;
  panel.hidden = !part && !topic;
  hint.hidden = !panel.hidden;
  $('#science').setAttribute('aria-pressed', String(Boolean(topic)));
  if (part) {
    const deeper = part.id !== scene.id && hasDrawing(part.id) && part.id !== ROOT_ID;
    renderPanel(panelBody, part, probe, open, openTopic, deeper ? () => void go(part.id, part.id, { focus: true }) : undefined);
  } else if (explained) {
    renderTopic(panelBody, explained, open, openTopic);
  } else if (topic) {
    renderScience(panelBody, open, openTopic);
  }
}

/** Pfad wie „Sonde › Schüssel › Subreflektor“. Jede Stufe führt dorthin zurück. */
function renderPath(): void {
  const path = pathTo(selected ?? scene.id);
  const nav = $<HTMLElement>('#path');
  nav.hidden = path.length < 2;
  nav.replaceChildren(
    ...path.map((p, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = p.id === ROOT_ID ? 'Sonde' : p.name.de;
      if (i === path.length - 1) b.setAttribute('aria-current', 'true');
      b.addEventListener('click', () => void (p.id === ROOT_ID ? go(ROOT_ID, null) : openLink(p.id)));
      return b;
    }),
  );
}

// ---------- Wechsel der Zeichnung ----------
/** Sperrt Zoomgesten, solange die Zeichnung wechselt. */
let switching = false;
/** Nummer des letzten Wechsels. Ältere, noch ladende Wechsel verfallen. */
let latest = 0;
interface Place { scene: string; selected: string | null; topic?: string | null }

/** Schreibt die Stelle in die Adresse, damit sie sich verlinken lässt. */
function remember(): void {
  const id = selected ?? (scene.id === ROOT_ID ? null : scene.id);
  const hash = topic ? `#wissen/${topic}` : id ? `#${id}` : '';
  const last = history.state as Place | null;
  if (location.hash === hash && last?.scene === scene.id) return;
  history.pushState({ scene: scene.id, selected, topic } satisfies Place, '', hash || location.pathname + location.search);
}

async function go(id: string, select: string | null, { focus = false, from = '', push = true, topic: nextTopic = null as string | null } = {}): Promise<void> {
  const run = ++latest;
  const changed = id !== scene.id;
  if (changed) {
    switching = true;
    $<HTMLElement>('#error').hidden = true;
    try {
      const markup = await load(id);
      if (run !== latest) return;
      const inward = pathTo(id).some((p) => p.id === scene.id);
      pointers.clear();
      stage.classList.remove('dragging');
      scene = mount(id, markup);
      if (!calm.matches) {
        scene.svg.animate([{ opacity: 0, transform: `scale(${inward ? 0.92 : 1.08})` }, { opacity: 1, transform: 'none' }], { duration: 280, easing: 'ease-out' });
      }
      // Der Rest einer Scrollbewegung soll nicht gleich weiterspringen.
      setTimeout(() => { if (run === latest) switching = false; }, 350);
    } catch {
      if (run !== latest) return;
      switching = false;
      $('#error').textContent = 'Die genauere Zeichnung ließ sich nicht laden. Bitte versuche es noch einmal.';
      $<HTMLElement>('#error').hidden = false;
      return;
    }
  } else {
    switching = false;
  }
  selected = select;
  topic = nextTopic;
  // Erst die Infotafel zeigen, weil sie die Zeichenfläche schmaler macht.
  render();
  stageWidth = stage.clientWidth;
  if (changed) {
    const box = from ? boxOf(from) : null;
    showsAll = !box;
    if (box) view = around(box, aspect());
  }
  if (showsAll) view = overview();
  show(view);
  if (push) remember();
  if (select || topic) panel.scrollTop = 0;
  if (focus && select) $<HTMLElement>('h2', panelBody).focus();
}

/** Öffnet ein Teil: mit eigener Zeichnung von innen, sonst dort, wo es zu sehen ist. */
const openLink = (id: string, push = true) => go(hasDrawing(id) ? id : homeOf(id), id, { focus: push, push });

/** Öffnet ein Teil aus der Infotafel und bleibt, wenn möglich, in der Zeichnung. */
function open(id: string): void {
  if (id === scene.id || groupsOf(id).length) select(id, true);
  else void go(homeOf(id), id, { focus: true });
}

function select(id: string | null, focusPanel = false): void {
  const previous = selected;
  const hadTopic = topic;
  const hadFocus = panel.contains(document.activeElement);
  selected = id;
  topic = null;
  render();
  remember();
  if (id) {
    // Die feinere Zeichnung schon laden, während man die Infotafel liest.
    if (hasDrawing(id)) load(id).catch(() => undefined);
    panel.scrollTop = 0;
    if (focusPanel) $<HTMLElement>('h2', panelBody).focus();
  } else if (previous && hadFocus) {
    groupsOf(previous)[0]?.focus();
  } else if (hadTopic && hadFocus) {
    $<HTMLElement>('#science').focus();
  }
}

/** Zeigt ein Thema in der Infotafel, ohne Angabe die Übersicht. Die Zeichnung bleibt stehen. */
function openTopic(id: string | null): void {
  selected = null;
  topic = id ?? ALL_TOPICS;
  render();
  remember();
  panel.scrollTop = 0;
  $<HTMLElement>('h2', panelBody).focus();
}
$('#science').addEventListener('click', () => (topic ? select(null) : openTopic(null)));

for (const b of probeButtons) {
  b.addEventListener('click', () => {
    probe = b.dataset.probe as Probe;
    render();
  });
}

stage.addEventListener('click', (e) => {
  if (moved) return;
  const g = (e.target as Element).closest('g.part');
  select(g ? partId(g) : null);
});
$('#close').addEventListener('click', () => select(null));
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && (selected || topic)) select(null);
});

window.addEventListener('popstate', (e) => {
  const place = e.state as Place | null;
  if (place && partById(place.scene)) void go(place.scene, place.selected, { push: false, topic: place.topic ?? null });
  else openHash();
});

function openHash(): void {
  // IDs bestehen nur aus Kleinbuchstaben, Ziffern und Strichen. Alles andere führt zur Sonde.
  const id = location.hash.slice(1);
  const [area, name = ''] = id.split('/');
  if (area === 'wissen') void go(ROOT_ID, null, { push: false, topic: topicById(name) ? name : ALL_TOPICS });
  else if (partById(id)) void openLink(id, false);
  else void go(ROOT_ID, null, { push: false });
}

render();
show(overview());
if (location.hash) openHash();
