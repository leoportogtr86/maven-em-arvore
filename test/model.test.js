import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chain, coordinate, parseReport, pathText, visibleTree } from '../src/model.js';
import { demo } from '../src/demo.js';

const loadDemo = () => parseReport(JSON.stringify(demo));
const names = (rows) => rows.map(({ node }) => node.data.name);

test('lê a saída de um módulo e identifica dependências diretas e transitivas', () => {
  const report = loadDemo();
  assert.equal(report.nodes.length, 10);
  assert.equal(report.root.children.length, 3);
  assert.deepEqual(report.scopes, ['compile', 'test']);
  const core = report.nodes.find(({ data }) => data.name === 'jackson-core');
  assert.deepEqual(chain(core).map(({ data }) => data.name), ['demo-api', 'jackson-databind', 'jackson-core']);
  assert.ok(pathText(core).endsWith('com.fasterxml.jackson.core:jackson-core:jar:2.17.3'));
});

test('busca mantém os ancestrais e encontra dependência recolhida', () => {
  const report = loadDemo();
  const closed = new Set([report.root.data.id]);
  assert.deepEqual(names(visibleTree(report, { closed }).rows), ['demo-api']);
  const result = visibleTree(report, { text: 'Fasterxml jackson-core', scope: 'compile', closed });
  assert.deepEqual(names(result.rows), ['demo-api', 'jackson-databind', 'jackson-core']);
  assert.deepEqual(result.rows.map(({ match }) => match), [false, false, true]);
});

test('restringe pelo escopo sem esconder o caminho', () => {
  const result = visibleTree(loadDemo(), { scope: 'test' });
  assert.equal(result.hitCount, 2);
  assert.deepEqual(names(result.rows), ['demo-api', 'junit-jupiter', 'junit-jupiter-api']);
  assert.equal(visibleTree(loadDemo(), { text: 'inexistente' }).rows.length, 0);
});

test('não mistura ocorrências da mesma biblioteca em caminhos diferentes', () => {
  const child = { groupId: 'abc', artifactId: 'tool', type: 'jar', classifier: 'tests', version: '1.2' };
  const report = parseReport(JSON.stringify({ ...demo, children: [
    { ...demo.children[0], children: [child] },
    { ...demo.children[1], children: [child] },
  ] }));
  const found = report.nodes.filter(({ data }) => data.name === 'tool');
  assert.notEqual(found[0].data.id, found[1].data.id);
  assert.notEqual(pathText(found[0]), pathText(found[1]));
  assert.equal(coordinate(found[0].data), 'abc:tool:jar:tests:1.2');
});

test('aceita folha sem children e BOM; rejeita HTML, JSON concatenado e formato inválido', () => {
  assert.equal(parseReport('\uFEFF' + JSON.stringify({ ...demo, children: undefined })).nodes.length, 1);
  assert.throws(() => parseReport('<html>'), /JSON válido/);
  assert.throws(() => parseReport(JSON.stringify(demo) + JSON.stringify(demo)), /JSON válido/);
  assert.throws(() => parseReport(JSON.stringify([demo])), /um módulo/);
  assert.throws(() => parseReport(JSON.stringify({ ...demo, children: {} })), /children/);
});

test('rejeita árvores profundas antes de passá-las ao D3', () => {
  let raw = { ...demo, children: [] };
  for (let i = 0; i < 102; i++) raw = { ...demo, children: [raw] };
  assert.throws(() => parseReport(JSON.stringify(raw)), /grande demais/);
});
