import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import type { Neo4jRawRecord } from '../types/ontology';
import {
  edgesToCsv,
  escapeCypherString,
  generateEdgeCypher,
  generateNodeCypher,
  nodesToCsv,
  runQueryPreview,
} from './cypher';
import { buildCurvedEdgePath, computeLayeredLayout, computeRadialLayout } from './graphLayout';
import {
  filterGraph,
  getCompetitionEdges,
  getDependencyEdges,
  getHubNodes,
  getInfrastructureChain,
  parseNeo4jPaths,
} from './ontologyData';
import { CLASS_ORDER } from './ontologyMeta';

const rawJsonPath = path.resolve(process.cwd(), 'src/data/llmEcosystem.json');
const rawRecords = JSON.parse(fs.readFileSync(rawJsonPath, 'utf-8')) as Neo4jRawRecord[];
const graph = parseNeo4jPaths(rawRecords);

test('parses exact 18 unique nodes and 37 unique edges with accurate class counts', () => {
  assert.equal(graph.nodes.length, 18);
  assert.equal(graph.edges.length, 37);
  assert.deepEqual(graph.classCounts, {
    Company: 4,
    Product: 3,
    Resource: 5,
    Capability: 4,
    CustomerProblem: 2,
  });
  assert.equal(graph.relationCounts.DEPENDS_ON, 5);
  assert.equal(graph.relationCounts.PROVIDES, 7);
  assert.equal(graph.relationCounts.SUBSTITUTES, 3);
  assert.equal(graph.relationCounts.COMPLEMENTS, 1);
  assert.equal(graph.relationCounts.RUNS_ON, 2);
  assert.equal(graph.relationCounts.GIVES_ACCESS_TO, 1);
});

test('traces full PR2 infrastructure dependency chain to GPU hardware', () => {
  const chain = getInfrastructureChain(graph, 'PR2');
  assert.deepEqual(
    chain.map((step) => step.gid),
    ['PR2', 'R2', 'R1', 'R3', 'R4'],
  );
  assert.equal(chain[0].edgeTypeToNext, 'USES_RESOURCE');
  assert.equal(chain[1].edgeTypeToNext, 'GIVES_ACCESS_TO');
  assert.equal(chain[2].edgeTypeToNext, 'RUNS_ON');
  assert.equal(chain[3].edgeTypeToNext, 'RUNS_ON');
});

test('filters graph by class, search query, edge group, and 1-hop neighborhood', () => {
  const companyOnly = filterGraph(graph, {
    query: '',
    activeClasses: ['Company'],
    edgeGroup: 'all',
    focusNodeId: null,
    focusOneHop: false,
  });
  assert.equal(companyOnly.visibleNodes.length, 4);
  assert.equal(companyOnly.visibleEdges.length, 5);

  const searchAlpha = filterGraph(graph, {
    query: '알파',
    activeClasses: [...CLASS_ORDER],
    edgeGroup: 'all',
    focusNodeId: null,
    focusOneHop: false,
  });
  assert.ok(searchAlpha.visibleNodes.length >= 4);
  assert.ok(searchAlpha.visibleNodes.some((n) => n.gid === 'CO1'));

  const oneHop = filterGraph(graph, {
    query: '',
    activeClasses: [...CLASS_ORDER],
    edgeGroup: 'all',
    focusNodeId: 'CO4',
    focusOneHop: true,
  });
  assert.ok(oneHop.visibleNodes.some((n) => n.gid === 'CO4'));
  assert.ok(oneHop.visibleNodes.some((n) => n.gid === 'R4'));
  assert.ok(oneHop.visibleNodes.some((n) => n.gid === 'CO2'));
  assert.equal(oneHop.visibleNodes.length, 3);
});

test('identifies hubs, critical dependencies, and competition pairs accurately', () => {
  const hubs = getHubNodes(graph, 3);
  assert.equal(hubs.length, 3);
  assert.equal(hubs[0].node.gid, 'R2'); // 알파 API has highest degree

  const deps = getDependencyEdges(graph);
  assert.equal(deps.length, 5);
  assert.equal(deps[0].level, 3);

  const comp = getCompetitionEdges(graph);
  assert.equal(comp.length, 4);
});

test('layout generators assign valid finite positions to every node and build curves', () => {
  const layered = computeLayeredLayout(graph);
  const radial = computeRadialLayout(graph, 'R2');
  for (const node of graph.nodes) {
    assert.ok(Number.isFinite(layered[node.gid].x) && Number.isFinite(layered[node.gid].y));
    assert.ok(Number.isFinite(radial[node.gid].x) && Number.isFinite(radial[node.gid].y));
  }
  const curveA = buildCurvedEdgePath(layered.CO1, layered.CO2, 0, 2, 58);
  const curveB = buildCurvedEdgePath(layered.CO2, layered.CO1, 1, 2, 58);
  assert.ok(curveA.path.startsWith('M '));
  assert.ok(Number.isFinite(curveA.labelX) && Number.isFinite(curveA.labelY));
  assert.ok(Math.abs(curveA.labelX - curveB.labelX) > 20, 'bidirectional edges must bow to opposite sides');
});

test('Cypher generation escapes single quotes and previews execute cleanly', () => {
  assert.equal(escapeCypherString("alpha's 'model'"), "alpha\\'s \\'model\\'");
  const nodeCypher = generateNodeCypher(graph.nodeMap.CO1);
  assert.ok(nodeCypher.includes("MERGE (n:Company {gid: 'CO1'})"));
  const edgeCypher = generateEdgeCypher(getDependencyEdges(graph)[0]);
  assert.ok(edgeCypher.includes('DEPENDS_ON'));

  for (const id of [
    'high-risk-deps',
    'infra-chain',
    'competing-products',
    'substitution-paths',
    'hub-resources',
  ]) {
    const res = runQueryPreview(graph, id);
    assert.ok(res.columns.length > 0);
    assert.ok(res.rows.length > 0);
  }
});

test('CSV export includes UTF-8 BOM and proper header rows', () => {
  const nCsv = nodesToCsv(graph.nodes, graph.degreeMap);
  assert.ok(nCsv.startsWith('\uFEFFgid,class,name'));
  assert.equal(nCsv.split('\r\n').length, 19);

  const eCsv = edgesToCsv(graph.edges, graph.nodeMap);
  assert.ok(eCsv.startsWith('\uFEFFstart_gid,start_name,type'));
  assert.equal(eCsv.split('\r\n').length, 38);
});
