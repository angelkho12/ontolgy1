import type {
  DependencyChainStep,
  GraphFilterOptions,
  Neo4jRawRecord,
  NodeClass,
  OntologyEdge,
  OntologyGraph,
  OntologyNode,
  RelationType,
} from '../types/ontology';
import { CLASS_ORDER, RELATION_META, RELATION_ORDER } from './ontologyMeta';

function asString(value: unknown): string {
  return typeof value === 'string' ? value : value == null ? '' : String(value);
}

function asOptionalString(value: unknown): string | undefined {
  if (typeof value === 'string' && value.trim().length > 0) return value;
  return undefined;
}

function asOptionalNumber(value: unknown): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  return undefined;
}

function sortByGidPrefix(a: OntologyNode, b: OntologyNode): number {
  const classDiff = CLASS_ORDER.indexOf(a.nodeClass) - CLASS_ORDER.indexOf(b.nodeClass);
  if (classDiff !== 0) return classDiff;
  const numA = Number.parseInt(a.gid.replace(/^\D+/, ''), 10) || 0;
  const numB = Number.parseInt(b.gid.replace(/^\D+/, ''), 10) || 0;
  return numA - numB;
}

/**
 * Parses an array of Neo4j path export records into a deduplicated ontology graph.
 */
export function parseNeo4jPaths(records: Neo4jRawRecord[]): OntologyGraph {
  const nodeByGid = new Map<string, OntologyNode>();
  const edgeById = new Map<string, OntologyEdge>();

  for (const record of records) {
    const segments = record?.p?.segments ?? [];
    for (const seg of segments) {
      for (const rawNode of [seg.start, seg.end]) {
        const props = rawNode.properties ?? {};
        const gid = asString(props.gid);
        if (!gid || nodeByGid.has(gid)) continue;

        const rawClass = asString(props.class || rawNode.labels?.[0]);
        const nodeClass = (CLASS_ORDER.includes(rawClass as NodeClass)
          ? rawClass
          : 'Resource') as NodeClass;

        nodeByGid.set(gid, {
          gid,
          nodeClass,
          labels: rawNode.labels ?? [nodeClass],
          name: asString(props.name) || gid,
          desc: asString(props.desc),
          role: asOptionalString(props.role),
          source: asOptionalString(props.source),
          customers: asOptionalString(props.customers),
          type: asOptionalString(props.type),
          access: asOptionalString(props.access),
          elementId: rawNode.elementId,
          rawProperties: { ...props },
        });
      }

      const rel = seg.relationship;
      const startGid = asString(seg.start.properties?.gid);
      const endGid = asString(seg.end.properties?.gid);
      const relId = rel.elementId || `${startGid}-${rel.type}-${endGid}`;
      if (!edgeById.has(relId)) {
        const rProps = rel.properties ?? {};
        const relType = (RELATION_ORDER.includes(rel.type as RelationType)
          ? rel.type
          : 'DEPENDS_ON') as RelationType;

        edgeById.set(relId, {
          id: relId,
          elementId: rel.elementId,
          startGid,
          endGid,
          type: relType,
          evidence: asString(rProps.evidence),
          role: asOptionalString(rProps.role),
          sets: asOptionalString(rProps.sets),
          level: asOptionalNumber(rProps.level),
          factor: asOptionalString(rProps.factor),
          task: asOptionalString(rProps.task),
          forCapability: asOptionalString(rProps.for_capability),
          switchCost: asOptionalString(rProps.switch_cost),
          rawProperties: { ...rProps },
        });
      }
    }
  }

  const nodes = Array.from(nodeByGid.values()).sort(sortByGidPrefix);
  const edges = Array.from(edgeById.values()).sort((a, b) => {
    const typeDiff = RELATION_ORDER.indexOf(a.type) - RELATION_ORDER.indexOf(b.type);
    if (typeDiff !== 0) return typeDiff;
    return `${a.startGid}->${a.endGid}`.localeCompare(`${b.startGid}->${b.endGid}`);
  });

  const nodeMap: Record<string, OntologyNode> = {};
  const classCounts: Record<NodeClass, number> = {
    Company: 0,
    Product: 0,
    Resource: 0,
    Capability: 0,
    CustomerProblem: 0,
  };
  const degreeMap: Record<string, { in: number; out: number; total: number }> = {};

  for (const n of nodes) {
    nodeMap[n.gid] = n;
    classCounts[n.nodeClass] += 1;
    degreeMap[n.gid] = { in: 0, out: 0, total: 0 };
  }

  const edgeMap: Record<string, OntologyEdge> = {};
  const relationCounts: Record<RelationType, number> = {
    OFFERS: 0,
    CONTROLS: 0,
    USES_RESOURCE: 0,
    ENABLES: 0,
    GIVES_ACCESS_TO: 0,
    RUNS_ON: 0,
    PROVIDES: 0,
    SOLVES: 0,
    SUBSTITUTES: 0,
    COMPLEMENTS: 0,
    DEPENDS_ON: 0,
  };

  for (const e of edges) {
    edgeMap[e.id] = e;
    relationCounts[e.type] += 1;
    if (degreeMap[e.startGid]) {
      degreeMap[e.startGid].out += 1;
      degreeMap[e.startGid].total += 1;
    }
    if (degreeMap[e.endGid]) {
      degreeMap[e.endGid].in += 1;
      degreeMap[e.endGid].total += 1;
    }
  }

  return {
    nodes,
    edges,
    nodeMap,
    edgeMap,
    classCounts,
    relationCounts,
    degreeMap,
  };
}

export function getNeighborhood(
  graph: OntologyGraph,
  gid: string,
): { nodeIds: Set<string>; edgeIds: Set<string> } {
  const nodeIds = new Set<string>([gid]);
  const edgeIds = new Set<string>();

  for (const edge of graph.edges) {
    if (edge.startGid === gid || edge.endGid === gid) {
      edgeIds.add(edge.id);
      nodeIds.add(edge.startGid);
      nodeIds.add(edge.endGid);
    }
  }

  return { nodeIds, edgeIds };
}

export function filterGraph(
  graph: OntologyGraph,
  options: GraphFilterOptions,
): { visibleNodes: OntologyNode[]; visibleEdges: OntologyEdge[]; matchedQueryIds: Set<string> } {
  const q = options.query.trim().toLowerCase();
  const activeSet = new Set(options.activeClasses);

  const matchedQueryIds = new Set<string>();
  for (const node of graph.nodes) {
    if (!q) {
      matchedQueryIds.add(node.gid);
      continue;
    }
    const haystack = [
      node.gid,
      node.name,
      node.desc,
      node.nodeClass,
      node.role ?? '',
      node.type ?? '',
      node.customers ?? '',
      node.access ?? '',
    ]
      .join(' ')
      .toLowerCase();
    if (haystack.includes(q)) {
      matchedQueryIds.add(node.gid);
    }
  }

  const neighborhood =
    options.focusNodeId && options.focusOneHop
      ? getNeighborhood(graph, options.focusNodeId)
      : null;

  const visibleNodes = graph.nodes.filter((node) => {
    if (!activeSet.has(node.nodeClass)) return false;
    if (neighborhood && !neighborhood.nodeIds.has(node.gid)) return false;
    if (q && !matchedQueryIds.has(node.gid)) return false;
    return true;
  });

  const visibleNodeSet = new Set(visibleNodes.map((n) => n.gid));

  const visibleEdges = graph.edges.filter((edge) => {
    if (!visibleNodeSet.has(edge.startGid) || !visibleNodeSet.has(edge.endGid)) return false;
    if (options.edgeGroup !== 'all') {
      const meta = RELATION_META[edge.type];
      if (meta.group !== options.edgeGroup) return false;
    }
    if (neighborhood && !neighborhood.edgeIds.has(edge.id)) return false;
    return true;
  });

  return { visibleNodes, visibleEdges, matchedQueryIds };
}

/**
 * Traces the longest infrastructure/API dependency chain starting from an external product or resource.
 */
export function getInfrastructureChain(
  graph: OntologyGraph,
  startGid = 'PR2',
): DependencyChainStep[] {
  const visited = new Set<string>();
  const steps: DependencyChainStep[] = [];
  let currentGid: string | undefined = startGid;

  const allowedTypes: RelationType[] = ['USES_RESOURCE', 'GIVES_ACCESS_TO', 'RUNS_ON'];

  while (currentGid && !visited.has(currentGid)) {
    const node = graph.nodeMap[currentGid];
    if (!node) break;
    visited.add(currentGid);

    const nextEdge = graph.edges.find(
      (e) => e.startGid === currentGid && allowedTypes.includes(e.type) && !visited.has(e.endGid),
    );

    steps.push({
      gid: node.gid,
      name: node.name,
      nodeClass: node.nodeClass,
      subLabel: node.type || node.role || node.nodeClass,
      edgeTypeToNext: nextEdge?.type,
      edgeNoteToNext: nextEdge?.forCapability || nextEdge?.evidence || undefined,
    });

    currentGid = nextEdge?.endGid;
  }

  return steps;
}

/**
 * Returns the highest-degree nodes (hubs) in the graph.
 */
export function getHubNodes(graph: OntologyGraph, limit = 3) {
  return [...graph.nodes]
    .map((node) => ({
      node,
      degree: graph.degreeMap[node.gid] ?? { in: 0, out: 0, total: 0 },
    }))
    .sort((a, b) => b.degree.total - a.degree.total)
    .slice(0, limit);
}

/**
 * Returns all company-to-company DEPENDS_ON edges sorted by level desc.
 */
export function getDependencyEdges(graph: OntologyGraph): OntologyEdge[] {
  return graph.edges
    .filter((e) => e.type === 'DEPENDS_ON')
    .sort((a, b) => (b.level ?? -1) - (a.level ?? -1));
}

/**
 * Returns all SUBSTITUTES and COMPLEMENTS relationships.
 */
export function getCompetitionEdges(graph: OntologyGraph): OntologyEdge[] {
  return graph.edges.filter((e) => e.type === 'SUBSTITUTES' || e.type === 'COMPLEMENTS');
}

/**
 * Returns connected edges split by direction for a given node.
 */
export function getNodeRelations(graph: OntologyGraph, gid: string) {
  return {
    outgoing: graph.edges.filter((e) => e.startGid === gid),
    incoming: graph.edges.filter((e) => e.endGid === gid),
  };
}
