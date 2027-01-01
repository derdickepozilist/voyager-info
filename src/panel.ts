import { childrenOf, data, hasDrawing, partById, science, scienceOf, specRows, topicById, type SpecRow } from './data';
import { PROBES, PROBE_NAMES, type Citation, type Gap, type Part, type Probe, type Spec, type Status, type Topic } from './data/types';

const number = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 6 });

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className = '', ...content: (string | Node)[]): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.append(...content);
  return node;
}

export function formatValue({ value, unit, certainty }: Spec): string {
  const text =
    typeof value === 'number' ? number.format(value)
    : typeof value === 'string' ? value
    : `${number.format(value.min)} bis ${number.format(value.max)}`;
  return `${certainty === 'approximate' && typeof value !== 'string' ? 'etwa ' : ''}${text}${unit ? (unit === '°' ? '°' : ` ${unit}`) : ''}`;
}

export function formatDate(iso: string): string {
  const [y, m, d] = iso.split('-');
  return [d, m, y].filter(Boolean).join('.');
}

export function formatStatus({ state, since, reason }: Status): string {
  if (state === 'on') return 'In Betrieb';
  const why = reason === 'power' ? ', um Strom zu sparen' : reason === 'degraded' ? ', weil es nicht mehr richtig arbeitete' : '';
  return `Abgeschaltet${since ? ` seit ${formatDate(since)}` : ''}${why}`;
}

const figures = import.meta.glob<string>('./figures/*.svg', { query: '?raw', import: 'default', eager: true });

const BASIS = { measured: 'gemessen', specified: 'gefordert' } as const;

/** Nummeriert Quellen in der Reihenfolge, in der sie vorkommen. */
function citations() {
  const order: string[] = [];
  const locators = new Map<string, Set<string>>();
  const refs = (list: Citation[]) => {
    const span = el('span', 'refs');
    for (const { sourceId, locator } of list) {
      const source = data.sources[sourceId];
      if (!source) continue;
      if (!order.includes(sourceId)) order.push(sourceId);
      if (locator) locators.set(sourceId, (locators.get(sourceId) ?? new Set()).add(locator));
      const index = order.indexOf(sourceId) + 1;
      const a = el('a', '', String(index));
      a.href = source.url;
      a.target = '_blank';
      a.rel = 'noreferrer';
      a.title = [source.title, locator].filter(Boolean).join(', ');
      a.setAttribute('aria-label', `Quelle ${index}: ${a.title}`);
      span.append(a);
    }
    return span;
  };
  const list = (): Node[] => {
    const sources = el('ol', 'sources');
    for (const id of order) {
      const source = data.sources[id]!;
      const details = [source.publisher, source.year, ...(locators.get(id) ?? [])].filter(Boolean).join(', ');
      sources.append(el('li', '', sourceLink(id), el('span', '', details)));
    }
    return [el('h3', '', 'Quellen'), sources];
  };
  return { refs, list };
}

function sourceLink(id: string): HTMLAnchorElement {
  const source = data.sources[id]!;
  const a = el('a', '', source.title);
  a.href = source.url;
  a.target = '_blank';
  a.rel = 'noreferrer';
  return a;
}

function linkButton(label: string, action: () => void, className = 'part-link'): HTMLButtonElement {
  const b = el('button', className, label);
  b.type = 'button';
  b.addEventListener('click', action);
  return b;
}

function heading(de: string, en = ''): Node[] {
  const title = el('h2', '', de);
  title.tabIndex = -1;
  // Gleich lautende englische Namen wären nur eine Wiederholung.
  if (!en || en.toLowerCase() === de.toLowerCase()) return [title];
  const english = el('p', 'english', en);
  english.lang = 'en';
  return [title, english];
}

/** Zeichnung mit Bildunterschrift. Bewegte Zeichnungen lassen sich anhalten. */
function figure({ src, alt }: { src: string; alt: string }, ...caption: (string | Node)[]): HTMLElement {
  const image = el('div');
  image.innerHTML = figures[`./figures/${src}`] ?? '';
  image.setAttribute('role', 'img');
  image.setAttribute('aria-label', alt);
  const node = el('figure', '', image);
  const svg = image.querySelector('svg');
  if (svg?.querySelector('animateMotion, animateTransform, animate')) {
    let running = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const toggle = linkButton('', () => {
      running = !running;
      update();
    }, 'motion');
    const update = () => {
      if (running) svg.unpauseAnimations();
      else svg.pauseAnimations();
      toggle.textContent = running ? 'Bewegung anhalten' : 'Bewegung abspielen';
    };
    update();
    node.append(toggle);
  }
  if (caption.length) node.append(el('figcaption', '', ...caption));
  return node;
}

/** Übersicht aller Themen, dazu der Weg über die Instrumente. */
export function renderScience(body: HTMLElement, open: (id: string) => void, openTopic: (id: string) => void): void {
  const nodes: Node[] = [...heading('Was Voyager entdeckt hat'), el('p', 'summary', 'Jedes Thema hat ein bewegtes Bild und kommt ohne Vorwissen aus.')];
  for (const group of science.groups) {
    const items = science.topics.filter((t) => t.group === group.id);
    nodes.push(el('h3', '', group.name), el('ul', 'topics', ...items.map((t) => el('li', '', linkButton(t.question, () => openTopic(t.id)), el('span', 'note', t.name.de)))));
  }
  const instruments = science.instruments.flatMap(({ id }) => partById(id) ?? []);
  nodes.push(el('h3', '', 'Erkenntnisse nach Instrument'), el('ul', 'children', ...instruments.map((p) => el('li', '', linkButton(p.name.de, () => open(p.id))))));
  body.replaceChildren(...nodes);
}

export function renderTopic(body: HTMLElement, topic: Topic, open: (id: string) => void, openTopic: (id: string | null) => void): void {
  const { refs, list } = citations();
  const names = (ids: string[], label: (id: string) => string | undefined, action: (id: string) => void) =>
    el('ul', 'children', ...ids.map((id) => el('li', '', linkButton(label(id) ?? id, () => action(id)))));
  body.replaceChildren(
    ...heading(topic.name.de, topic.name.en),
    el('p', 'parent', linkButton('Alle Entdeckungen', () => openTopic(null))),
    el('p', 'question', topic.question),
    el('p', 'summary', `${topic.summary} `, refs(topic.summarySources)),
    figure(topic.figure),
    ...topic.sections.flatMap((s) => [el('h3', '', s.title), el('p', 'section', `${s.text} `, refs(s.sources))]),
    el('h3', '', 'Gemessen mit'), names(topic.instruments, (id) => partById(id)?.name.de, open),
    el('h3', '', 'Passt dazu'), names(topic.related, (id) => topicById(id)?.name.de, openTopic),
    ...list(),
  );
}

export function renderPanel(body: HTMLElement, part: Part, probe: Probe, open: (id: string) => void, openTopic: (id: string) => void, enter?: () => void): void {
  const { refs, list: sourceList } = citations();

  const valueNodes = (spec: Spec, { tag = '', note = true } = {}): Node[] => {
    const value = el('span', typeof spec.value === 'string' && spec.value.length > 24 ? 'value text' : 'value', formatValue(spec), refs(spec.sources));
    if (tag) value.append(el('span', 'tag', tag));
    if (spec.basis && !spec.label.includes(BASIS[spec.basis])) value.append(el('span', 'tag', BASIS[spec.basis]));
    return note && spec.note ? [value, el('span', 'note', spec.note)] : [value];
  };
  const both = (cell: (p: Probe) => Node[]) =>
    PROBES.map((p) => el('dd', p === probe ? 'probe current' : 'probe', el('span', 'probe-name', PROBE_NAMES[p]), ...cell(p)));

  const specRow = ({ shared, only }: SpecRow): HTMLElement => {
    const all = [...shared, ...only['voyager-1'], ...only['voyager-2']];
    const row = el('div', 'spec', el('dt', '', all[0]!.label));
    if (shared.length === 0) {
      // Die Sonden weichen ab: Werte beider Sonden nebeneinander.
      row.classList.add('split');
      // Eine Anmerkung, die für beide gleich lautet, steht nur einmal darunter.
      const notes = new Set(all.map((s) => s.note));
      const common = PROBES.every((p) => only[p].length) && notes.size === 1 ? all[0]!.note : undefined;
      row.append(...both((p) => (only[p].length ? only[p].flatMap((s) => valueNodes(s, { note: !common })) : [el('span', 'value none', 'Keine Angabe')])));
      if (common) row.append(el('dd', 'note', common));
    } else {
      for (const s of all) row.append(el('dd', '', ...valueNodes(s, { tag: s.appliesTo.length === 1 ? `nur ${PROBE_NAMES[s.appliesTo[0]!]}` : '' })));
    }
    if (all.some((s) => s.certainty === 'conflicting')) row.append(el('dd', 'note', 'Die Quellen widersprechen sich.'));
    return row;
  };

  const partLink = (p: Part) => linkButton(p.name.de, () => open(p.id));

  const gapNode = (gap: string | Gap): HTMLElement => {
    if (typeof gap === 'string') return el('p', 'gap', gap);
    const links = gap.checkedSources.flatMap((id, i) => [i ? '; ' : '', sourceLink(id)]);
    const node = el('div', 'gap open', el('p', '', gap.question), el('p', 'note', `Nicht gefunden, geprüft am ${formatDate(gap.checkedAt)}: `, ...links));
    if (gap.leadSourceId) node.append(el('p', 'note', 'Nächste Spur: ', sourceLink(gap.leadSourceId)));
    return node;
  };

  const nodes: Node[] = heading(part.name.de, part.name.en);

  const parent = part.parentId ? partById(part.parentId) : undefined;
  if (parent) nodes.push(el('p', 'parent', 'Gehört zu: ', partLink(parent)));
  nodes.push(el('p', 'summary', `${part.summary} `, refs(part.summarySources)));

  if (enter) nodes.push(linkButton('Genauer ansehen', enter, 'enter'));

  if (part.figure) nodes.push(figure(part.figure, `${part.figure.caption} `, refs(part.figure.sources)));

  const known = scienceOf(part.id);
  const main = known && topicById(known.topic);
  if (known && main) {
    nodes.push(
      el('h3', '', main.question),
      figure(main.figure, `${main.summary} `, refs(main.summarySources)),
      linkButton(`Mehr dazu: ${main.name.de}`, () => openTopic(main.id), 'part-link more'),
      el('h3', '', 'Erkenntnisse'),
      el('ul', 'findings', ...known.findings.map((f) => {
        const topic = topicById(f.topic);
        return el('li', '', el('b', '', f.when), el('div', '', `${f.text} `, refs(f.sources), ...(topic && topic !== main ? [el('br'), linkButton(topic.name.de, () => openTopic(topic.id))] : [])));
      })),
      el('h3', '', 'Technische Daten'),
    );
  }

  const list = el('dl');
  const { status } = part;
  if (status) {
    const row = el('div', 'spec split', el('dt', '', `Betriebszustand, Stand ${formatDate(data.statusAsOf)}`));
    row.append(
      ...both((p) => {
        const s = status[p];
        const value = el('span', 'value text', el('i', `dot ${s.state}`), formatStatus(s), refs(s.sources));
        return s.note ? [value, el('span', 'note', s.note)] : [value];
      }),
    );
    list.append(row);
  }
  list.append(...specRows(part).map(specRow));
  nodes.push(list);

  const children = childrenOf(part.id);
  if (children.length) nodes.push(el('h3', '', 'Teile davon'), el('ul', 'children', ...children.map((c) => el('li', '', partLink(c)))));
  const related = (part.related ?? []).flatMap((id) => partById(id) ?? []);
  if (related.length) nodes.push(el('h3', '', 'Siehe auch'), el('ul', 'children', ...related.map((p) => el('li', '', partLink(p)))));
  if (part.gaps.length) nodes.push(el('h3', '', 'Nicht belegt'), ...part.gaps.map(gapNode));
  if (!hasDrawing(part.id)) nodes.push(el('p', 'note deeper', 'Eine genauere Zeichnung dieses Teils gibt es noch nicht.'));

  nodes.push(...sourceList());
  body.replaceChildren(...nodes);
}
