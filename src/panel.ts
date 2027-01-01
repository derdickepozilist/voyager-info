import { childrenOf, data, hasDrawing, partById, specRows, type SpecRow } from './data';
import { PROBES, PROBE_NAMES, type Citation, type Gap, type Part, type Probe, type Spec, type Status } from './data/types';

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

export function renderPanel(body: HTMLElement, part: Part, probe: Probe, open: (id: string) => void, enter?: () => void): void {
  // Quellen in der Reihenfolge nummerieren, in der sie vorkommen.
  const order: string[] = [];
  const locators = new Map<string, Set<string>>();
  const refs = (citations: Citation[]) => {
    const span = el('span', 'refs');
    for (const { sourceId, locator } of citations) {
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

  const partLink = (p: Part) => {
    const b = el('button', 'part-link', p.name.de);
    b.type = 'button';
    b.addEventListener('click', () => open(p.id));
    return b;
  };

  const sourceLink = (id: string) => {
    const source = data.sources[id]!;
    const a = el('a', '', source.title);
    a.href = source.url;
    a.target = '_blank';
    a.rel = 'noreferrer';
    return a;
  };
  const gapNode = (gap: string | Gap): HTMLElement => {
    if (typeof gap === 'string') return el('p', 'gap', gap);
    const links = gap.checkedSources.flatMap((id, i) => [i ? '; ' : '', sourceLink(id)]);
    const node = el('div', 'gap open', el('p', '', gap.question), el('p', 'note', `Nicht gefunden, geprüft am ${formatDate(gap.checkedAt)}: `, ...links));
    if (gap.leadSourceId) node.append(el('p', 'note', 'Nächste Spur: ', sourceLink(gap.leadSourceId)));
    return node;
  };

  const title = el('h2', '', part.name.de);
  title.tabIndex = -1;
  const english = el('p', 'english', part.name.en);
  english.lang = 'en';
  const nodes: Node[] = [title, english];

  const parent = part.parentId ? partById(part.parentId) : undefined;
  if (parent) nodes.push(el('p', 'parent', 'Gehört zu: ', partLink(parent)));
  nodes.push(el('p', 'summary', `${part.summary} `, refs(part.summarySources)));

  if (enter) {
    const b = el('button', 'enter', 'Genauer ansehen');
    b.type = 'button';
    b.addEventListener('click', enter);
    nodes.push(b);
  }

  if (part.figure) {
    const { src, alt, caption, sources } = part.figure;
    const image = el('div');
    image.innerHTML = figures[`./figures/${src}`] ?? '';
    image.setAttribute('role', 'img');
    image.setAttribute('aria-label', alt);
    nodes.push(el('figure', '', image, el('figcaption', '', `${caption} `, refs(sources))));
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

  const sources = el('ol', 'sources');
  for (const id of order) {
    const source = data.sources[id]!;
    const details = [source.publisher, source.year, ...(locators.get(id) ?? [])].filter(Boolean).join(', ');
    sources.append(el('li', '', sourceLink(id), el('span', '', details)));
  }
  nodes.push(el('h3', '', 'Quellen'), sources);
  body.replaceChildren(...nodes);
}
