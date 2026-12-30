export type NodeClass =
  | 'Company'
  | 'Product'
  | 'Resource'
  | 'Capability'
  | 'CustomerProblem';

export type RelationType =
  | 'OFFERS'
  | 'CONTROLS'
  | 'USES_RESOURCE'
  | 'ENABLES'
  | 'GIVES_ACCESS_TO'
  | 'RUNS_ON'
  | 'PROVIDES'
  | 'SOLVES'
  | 'SUBSTITUTES'
  | 'COMPLEMENTS'
  | 'DEPENDS_ON';

export type EdgeGroup = 'all' | 'dependency' | 'value' | 'competition' | 'control';

export type LayoutMode = 'layered' | 'radial';

export type AppView = 'graph' | 'schema' | 'directory' | 'cypher';

export interface Neo4jRawNode {
  identity: number;
  labels: string[];
  properties: Record<string, unknown>;
  elementId: string;
}

export interface Neo4jRawRelationship {
  identity: number;
  start: number;
  end: number;
  type: string;
  properties: Record<string, unknown>;
  elementId: string;
  startNodeElementId: string;
  endNodeElementId: string;
}

export interface Neo4jRawSegment {
  start: Neo4jRawNode;
  relationship: Neo4jRawRelationship;
  end: Neo4jRawNode;
}

export interface Neo4jRawRecord {
  p: {
    start: Neo4jRawNode;
    end: Neo4jRawNode;
    segments: Neo4jRawSegment[];
    length: number;
  };
}

export interface OntologyNode {
  gid: string;
  nodeClass: NodeClass;
  labels: string[];
  name: string;
  desc: string;
  role?: string;
  source?: string;
  customers?: string;
  type?: string;
  access?: string;
  elementId: string;
  rawProperties: Record<string, unknown>;
}

export interface OntologyEdge {
  id: string;
  elementId: string;
  startGid: string;
  endGid: string;
  type: RelationType;
  evidence: string;
  role?: string;
  sets?: string;
  level?: number;
  factor?: string;
  task?: string;
  forCapability?: string;
  switchCost?: string;
  rawProperties: Record<string, unknown>;
}

export interface OntologyGraph {
  nodes: OntologyNode[];
  edges: OntologyEdge[];
  nodeMap: Record<string, OntologyNode>;
  edgeMap: Record<string, OntologyEdge>;
  classCounts: Record<NodeClass, number>;
  relationCounts: Record<RelationType, number>;
  degreeMap: Record<string, { in: number; out: number; total: number }>;
}

export interface NodePosition {
  x: number;
  y: number;
}

export interface GraphFilterOptions {
  query: string;
  activeClasses: NodeClass[];
  edgeGroup: EdgeGroup;
  focusNodeId: string | null;
  focusOneHop: boolean;
}

export interface DependencyChainStep {
  gid: string;
  name: string;
  nodeClass: NodeClass;
  subLabel: string;
  edgeTypeToNext?: RelationType;
  edgeNoteToNext?: string;
}

export interface CypherQueryTemplate {
  id: string;
  title: string;
  category: string;
  description: string;
  cypher: string;
}

export interface QueryPreviewResult {
  columns: string[];
  rows: string[][];
  summary: string;
}
