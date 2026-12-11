import { chain, coordinate } from './model.js';

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

const svgNS = 'http://www.w3.org/2000/svg';

function arrow() {
  const svg = document.createElementNS(svgNS, 'svg');
  const path = document.createElementNS(svgNS, 'path');
  svg.setAttribute('viewBox', '0 0 16 16');
  svg.setAttribute('aria-hidden', 'true');
  path.setAttribute('d', 'm6 3 5 5-5 5');
  svg.append(path);
  return svg;
}

function lineItem({ node, match }, selected, { filtering, closed }) {
  const { data, depth } = node;
  const li = element('li', 'row');
  li.dataset.indented = String(depth > 0);
  li.dataset.context = String(!match);
  li.dataset.selected = String(selected === data.id);
  li.style.setProperty('--depth', depth);
  const line = element('div', 'line');
  let opener = element('span');
  if (node.children?.length && !filtering) {
    const expanded = !closed.has(data.id);
    opener = element('button', 'disclose');
    opener.type = 'button';
    opener.dataset.toggle = String(data.id);
    opener.setAttribute('aria-expanded', String(expanded));
    opener.setAttribute('aria-label', (expanded ? 'Recolher ' : 'Expandir ') + data.name);
    opener.append(arrow());
  }
  const pick = element('button', 'row-pick');
  pick.type = 'button';
  pick.dataset.pick = String(data.id);
  pick.setAttribute('aria-pressed', String(selected === data.id));
  const labels = element('span');
  labels.append(element('span', 'artifact', data.name), element('span', 'group', data.group + ':' + data.type));
  pick.append(labels, element('span', 'scope-label', node.depth ? data.scope || '—' : 'módulo'), element('span', 'version', data.version));
  line.append(opener, pick);
  li.append(line);
  return li;
}

export function renderRows(container, result, selected, closed, maxRows) {
  const frag = document.createDocumentFragment();
  for (const row of result.rows.slice(0, maxRows)) {
    frag.append(lineItem(row, selected, { filtering: result.filtering, closed }));
  }
  container.replaceChildren(frag);
}

export function renderInspector(container, selected) {
  if (!selected) {
    container.replaceChildren(element('p', 'metadata', 'Selecione uma dependência na árvore para ver seu caminho.'));
    return;
  }
  const { depth, data } = selected;
  const title = element('h3', 'selected-name', data.name);
  const coordinates = element('p', 'metadata', 'Coordenadas: ');
  coordinates.append(element('code', '', coordinate(data)));
  const kind = depth === 0 ? 'módulo' : depth === 1 ? 'direta' : 'transitiva';
  const scope = element('p', 'metadata', 'Escopo: ');
  scope.append(element('code', '', data.scope || 'não informado'), ' · ' + kind);
  const list = element('ol', 'path');
  for (const node of chain(selected)) {
    const item = element('li');
    item.append(element('strong', '', node.data.name), element('small', '', coordinate(node.data)));
    list.append(item);
  }
  container.replaceChildren(title, coordinates, scope, list);
}
