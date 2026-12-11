import { demo } from './demo.js';
import { maxBytes, parseReport, pathText, visibleTree } from './model.js';
import { renderInspector, renderRows } from './view.js';
import './style.css';

const step = 160;
const byId = (id) => document.getElementById(id);
const ui = {
  file: byId('file'), search: byId('search'), scope: byId('scope'),
  rows: byId('rows'), limit: byId('more'), empty: byId('empty'),
  count: byId('result-count'), inspector: byId('inspector'), status: byId('import-status'),
  copyPath: byId('copy-path'), copyStatus: byId('copy-status'),
};

let report;
let selected;
let closed = new Set();
let maxRows = step;
let importVersion = 0;
let lastInspected;

function announce(message, error = false) {
  ui.status.textContent = message;
  ui.status.dataset.error = String(error);
}

function render(focusSelector) {
  const result = visibleTree(report, { text: ui.search.value, scope: ui.scope.value, closed });
  const shown = result.rows.slice(0, maxRows);
  if (!shown.some(({ node }) => node.data.id === selected)) {
    selected = (shown.find(({ match }) => match) ?? shown[0])?.node.data.id;
  }
  renderRows(ui.rows, result, selected, closed, maxRows);
  if (!lastInspected || lastInspected.report !== report || lastInspected.selected !== selected) {
    renderInspector(ui.inspector, report.byId.get(selected));
    ui.copyStatus.textContent = '';
    lastInspected = { report, selected };
  }
  ui.empty.hidden = result.rows.length > 0;
  ui.copyPath.disabled = selected === undefined;
  const total = report.nodes.length - 1;
  const shownCount = Math.min(result.rows.length, maxRows);
  ui.count.textContent = result.filtering
    ? result.hitCount + (result.hitCount === 1 ? ' resultado' : ' resultados') + (result.hitCount ? ' · Caminhos incluídos' : '')
    : total + (total === 1 ? ' dependência' : ' dependências') + ' · ' + shownCount + ' linhas visíveis';
  ui.limit.hidden = shownCount >= result.rows.length;
  ui.limit.textContent = 'Mostrar mais (' + (result.rows.length - shownCount) + ')';
  if (focusSelector) ui.rows.querySelector(focusSelector)?.focus({ preventScroll: true });
}

function openReport(next, label, isDemo = false) {
  report = next;
  ui.search.value = '';
  ui.scope.replaceChildren(new Option('Todos', ''), ...report.scopes.map((scope) => new Option(scope, scope)));
  maxRows = step;
  closed = new Set(report.nodes.filter((node) => node.depth > 1 && node.children?.length).map((node) => node.data.id));
  if (isDemo) {
    for (const node of report.root.children) if (node.data.name !== 'jackson-databind') closed.add(node.data.id);
    selected = report.nodes.find(({ data }) => data.name === 'jackson-core').data.id;
  } else selected = report.root.data.id;
  announce(label);
  render();
}

function showDemo() {
  importVersion++;
  openReport(parseReport(JSON.stringify(demo)), 'Exemplo carregado · demo-api', true);
}

async function importFile(file) {
  const current = ++importVersion;
  try {
    if (file.size > maxBytes) throw new Error('O relatório excede 5 MB. Exporte um módulo menor.');
    const next = parseReport(await file.text());
    if (current === importVersion) openReport(next, file.name);
  } catch (error) {
    if (current === importVersion) announce(error.message || 'Não consegui abrir o arquivo.', true);
  }
}

async function copyText(value, feedback) {
  try {
    await navigator.clipboard.writeText(value);
    feedback.textContent = 'Copiado.';
  } catch {
    feedback.textContent = 'O navegador não liberou a cópia. Selecione o texto para copiá-lo.';
  }
}

byId('open').addEventListener('click', () => ui.file.click());
byId('demo').addEventListener('click', showDemo);
ui.file.addEventListener('change', () => {
  const file = ui.file.files[0];
  if (file) void importFile(file);
  ui.file.value = '';
});

for (const [control, event] of [[ui.search, 'input'], [ui.scope, 'change']]) {
  control.addEventListener(event, () => { maxRows = step; render(); });
}

ui.rows.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.dataset.toggle !== undefined) {
    const id = Number(button.dataset.toggle);
    if (!closed.delete(id)) closed.add(id);
    render('[data-toggle="' + id + '"]');
  } else if (button.dataset.pick !== undefined) {
    selected = Number(button.dataset.pick);
    render('[data-pick="' + selected + '"]');
  }
});

ui.limit.addEventListener('click', () => {
  maxRows += step;
  render();
  ui.rows.querySelectorAll('[data-pick]')[maxRows - step]?.focus();
});
ui.copyPath.addEventListener('click', () => {
  if (selected !== undefined) void copyText(pathText(report.byId.get(selected)), ui.copyStatus);
});
byId('copy-command').addEventListener('click', () => {
  void copyText(byId('maven-command').textContent, byId('command-status'));
});
byId('guide-link').addEventListener('click', () => { byId('guia').open = true; });
if (location.hash === '#guia') byId('guia').open = true;
showDemo();
