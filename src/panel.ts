import type { Part, PartsFile, Spec } from './data/types';

const number = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 6 });

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className = '', text = ''): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

export function formatValue({ value, unit, certainty }: Spec): string {
  const text =
    typeof value === 'number' ? number.format(value)
    : typeof value === 'string' ? value
    : `${number.format(value.min)} bis ${number.format(value.max)}`;
  return `${certainty === 'approximate' ? 'etwa ' : ''}${text}${unit ? (unit === '°' ? '°' : ` ${unit}`) : ''}`;
}

export function renderPanel(body: HTMLElement, name: string, part: Part | undefined, file: PartsFile): void {
  const title = el('h2', '', part?.name.de ?? name);
  title.tabIndex = -1;
  if (!part) {
    body.replaceChildren(title, el('p', 'empty', 'Für dieses Teil gibt es noch keine Daten. Angaben mit Quellen hat bisher nur die Hochgewinnantenne.'));
    return;
  }

  // Quellen in der Reihenfolge nummerieren, in der sie vorkommen.
  const order = [...new Set([...part.summarySourceIds, ...part.specs.flatMap((s) => s.sourceIds)])];
  const refs = (ids: string[]) => {
    const sup = el('span', 'refs');
    for (const id of ids) {
      const source = file.sources[id];
      if (!source) continue;
      const a = el('a', '', String(order.indexOf(id) + 1));
      a.href = source.url;
      a.target = '_blank';
      a.rel = 'noreferrer';
      a.setAttribute('aria-label', `Quelle ${order.indexOf(id) + 1}: ${source.title}`);
      sup.append(a);
    }
    return sup;
  };

  const summary = el('p', 'summary', `${part.summary} `);
  summary.append(refs(part.summarySourceIds));

  const specs = el('dl');
  for (const spec of part.specs) {
    const row = el('div', 'spec');
    const only = spec.appliesTo.length === 1 ? (spec.appliesTo[0] === 'voyager-1' ? ' (Voyager 1)' : ' (Voyager 2)') : '';
    const value = el('dd', typeof spec.value === 'string' && !spec.unit ? 'text' : '', formatValue(spec));
    value.append(refs(spec.sourceIds));
    row.append(el('dt', '', spec.label + only), value);
    const note = [spec.certainty === 'conflicting' ? 'Die Quellen widersprechen sich.' : '', spec.note ?? ''].filter(Boolean).join(' ');
    if (note) row.append(el('dd', 'note', note));
    specs.append(row);
  }

  const list = el('ol', 'sources');
  for (const id of order) {
    const source = file.sources[id];
    if (!source) continue;
    const item = el('li');
    const a = el('a', '', source.title);
    a.href = source.url;
    a.target = '_blank';
    a.rel = 'noreferrer';
    item.append(a, el('span', '', source.publisher));
    list.append(item);
  }
  const english = el('p', 'english', part.name.en);
  english.lang = 'en';
  body.replaceChildren(title, english, summary, specs, el('h3', '', 'Quellen'), list);
}
