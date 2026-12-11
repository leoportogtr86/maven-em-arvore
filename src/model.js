import { hierarchy } from 'd3-hierarchy';

export const maxBytes = 5 * 1024 * 1024;
const maxNodes = 15000;
const maxDepth = 100;

function readField(raw, key, optional = false) {
  const value = raw[key];
  if (optional && (value === undefined || value === null || value === '')) return '';
  if (typeof value !== 'string' || !value.trim() || value.length > 400) {
    throw new Error('O relatório tem um campo inválido: ' + key + '.');
  }
  return value.trim();
}

export function parseReport(source) {
  let raw;
  try {
    raw = JSON.parse(source.replace(/^\uFEFF/, ''));
  } catch {
    throw new Error('Este arquivo não é um JSON válido. Gere um novo relatório com o comando abaixo.');
  }
  let size = 0;
  function normalize(value, depth) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      throw new Error('Esperava a árvore JSON de um módulo Maven por arquivo.');
    }
    if (++size > maxNodes || depth > maxDepth) {
      throw new Error('O relatório é grande demais. Gere a árvore de um módulo por vez.');
    }
    const fields = {
      group: readField(value, 'groupId'),
      name: readField(value, 'artifactId'),
      version: readField(value, 'version'),
      type: readField(value, 'type', true) || 'jar',
      classifier: readField(value, 'classifier', true),
      scope: readField(value, 'scope', true),
      id: size - 1,
    };
    const { children } = value;
    if (children !== undefined && !Array.isArray(children)) {
      throw new Error('O campo children precisa ser uma lista no relatório Maven.');
    }
    fields.children = (children ?? []).map((child) => normalize(child, depth + 1));
    return fields;
  }
  const root = hierarchy(normalize(raw, 0));
  const nodes = [];
  root.eachBefore((node) => nodes.push(node));
  const byId = new Map(nodes.map((node) => [node.data.id, node]));
  const scopes = [...new Set(nodes.filter((node) => node.depth).map((node) => node.data.scope || 'não informado'))].sort();
  return { root, nodes, byId, scopes };
}

export function coordinate({ group, name, type, classifier, version }) {
  return [group, name, type, classifier, version].filter(Boolean).join(':');
}

export function chain(node) {
  return node.ancestors().reverse();
}

export function pathText(node) {
  return chain(node).map(({ data }) => coordinate(data)).join(' → ');
}

export function visibleTree(report, { text = '', scope = '', closed = new Set() } = {}) {
  const terms = text.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const filtering = Boolean(terms.length || scope);
  const hits = new Set();
  const context = new Set();
  if (filtering) {
    for (const node of report.nodes) {
      const info = node.data;
      if (scope && (!node.depth || (info.scope || 'não informado') !== scope)) continue;
      if (!terms.every((term) => coordinate(info).toLowerCase().includes(term))) continue;
      hits.add(info.id);
      for (let p = node; p && !context.has(p.data.id); p = p.parent) context.add(p.data.id);
    }
  }
  const rows = [];
  const stack = [report.root];
  while (stack.length) {
    const node = stack.pop();
    if (filtering && !context.has(node.data.id)) continue;
    rows.push({ node, match: !filtering || hits.has(node.data.id) });
    if (filtering || !closed.has(node.data.id)) {
      for (let i = (node.children?.length ?? 0) - 1; i >= 0; i--) stack.push(node.children[i]);
    }
  }
  return { rows, hitCount: filtering ? hits.size : report.nodes.length, filtering };
}
