import type {
  CypherQueryTemplate,
  OntologyEdge,
  OntologyGraph,
  OntologyNode,
  QueryPreviewResult,
} from '../types/ontology';
import { CLASS_META, getLevelMeta } from './ontologyMeta';

export function escapeCypherString(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

function formatPropValue(value: unknown): string {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return String(value);
  }
  return `'${escapeCypherString(String(value ?? ''))}'`;
}

export function generateNodeCypher(node: OntologyNode): string {
  const propKeys = ['name', 'class', 'type', 'role', 'customers', 'access', 'source', 'desc'];
  const sets: string[] = [];

  for (const key of propKeys) {
    const val = node.rawProperties[key];
    if (val !== undefined && val !== '') {
      sets.push(`n.${key} = ${formatPropValue(val)}`);
    }
  }

  return `MERGE (n:${node.nodeClass} {gid: '${escapeCypherString(node.gid)}'}) SET ${sets.join(', ')};`;
}

export function generateEdgeCypher(edge: OntologyEdge): string {
  const props: string[] = [];
  const entries = Object.entries(edge.rawProperties).filter(([, v]) => v !== undefined);
  for (const [k, v] of entries) {
    props.push(`${k}: ${formatPropValue(v)}`);
  }
  const propBlock = props.length > 0 ? ` {${props.join(', ')}}` : '';
  return `MATCH (a {gid: '${escapeCypherString(edge.startGid)}'}), (b {gid: '${escapeCypherString(edge.endGid)}'}) MERGE (a)-[r:${edge.type}]->(b) SET r +=${propBlock};`;
}

export const CYPHER_QUERY_TEMPLATES: CypherQueryTemplate[] = [
  {
    id: 'high-risk-deps',
    title: '고위험 기업 의존 관계 조회 (level >= 2)',
    category: '의존도 분석',
    description: '중단 시 핵심 기능이 멈추거나 대체 비용이 큰 기업 간 의존 관계를 추출합니다.',
    cypher: `MATCH (a:Company)-[r:DEPENDS_ON]->(b:Company)
WHERE r.level >= 2
RETURN a.name AS from_company, b.name AS to_company,
       r.factor AS factor, r.level AS level, r.evidence AS evidence
ORDER BY r.level DESC;`,
  },
  {
    id: 'infra-chain',
    title: '감마 코드의 모델·인프라·하드웨어 의존 사슬',
    category: '의존 사슬',
    description: '제품이 호출하는 API에서 실제 GPU 하드웨어까지 이어지는 전체 실행 경로를 추적합니다.',
    cypher: `MATCH p = (pr:Product {gid: 'PR2'})-[:USES_RESOURCE|GIVES_ACCESS_TO|RUNS_ON*1..5]->(r:Resource)
RETURN [n IN nodes(p) | n.gid + ' ' + n.name] AS chain,
       [rel IN relationships(p) | type(rel)] AS relations
ORDER BY length(p) DESC LIMIT 1;`,
  },
  {
    id: 'competing-products',
    title: '동일 고객 문제를 해결하는 제품·기능 매핑',
    category: '경쟁 구도',
    description: '여러 제품이 같은 고객 문제(CustomerProblem)를 두고 경쟁하거나 겹치는 지점을 찾습니다.',
    cypher: `MATCH (pr:Product)-[:PROVIDES]->(ca:Capability)-[:SOLVES]->(cp:CustomerProblem)
RETURN cp.name AS problem, ca.name AS capability,
       collect(pr.name) AS products
ORDER BY size(products) DESC;`,
  },
  {
    id: 'substitution-paths',
    title: '대체·보완 관계 및 전환 비용 조회',
    category: '대체 경로',
    description: '제품 간 대체/보완 업무(task)와 자원 교체 시 발생하는 전환 비용(switch_cost)을 확인합니다.',
    cypher: `MATCH (a)-[r:SUBSTITUTES|COMPLEMENTS]->(b)
RETURN type(r) AS rel_type, a.name AS source, b.name AS target,
       coalesce(r.task, '-') AS task,
       coalesce(r.switch_cost, '-') AS switch_cost,
       r.evidence AS evidence;`,
  },
  {
    id: 'hub-resources',
    title: '중심 허브 노드 분석 (연결 수 상위)',
    category: '병목 탐지',
    description: '생태계 내에서 가장 많은 관계를 매개하는 병목 후보 노드를 연결 수 기준으로 정렬합니다.',
    cypher: `MATCH (n)
OPTIONAL MATCH (n)-[r]-()
RETURN n.gid AS gid, n.name AS name, labels(n)[0] AS class,
       count(r) AS degree
ORDER BY degree DESC
LIMIT 6;`,
  },
];

/**
 * Executes the analytical query templates locally on the parsed graph so users can inspect live results without Neo4j.
 */
export function runQueryPreview(
  graph: OntologyGraph,
  queryId: string,
): QueryPreviewResult {
  switch (queryId) {
    case 'high-risk-deps': {
      const rows = graph.edges
        .filter((e) => e.type === 'DEPENDS_ON' && (e.level ?? -1) >= 2)
        .sort((a, b) => (b.level ?? 0) - (a.level ?? 0))
        .map((e) => [
          graph.nodeMap[e.startGid]?.name ?? e.startGid,
          graph.nodeMap[e.endGid]?.name ?? e.endGid,
          e.factor ?? '-',
          `Lv.${e.level} (${getLevelMeta(e.level).label})`,
          e.evidence || '-',
        ]);
      return {
        columns: ['출발 기업', '대상 기업', '요인', '수준', '근거'],
        rows,
        summary: `총 ${rows.length}건의 고위험(level ≥ 2) 의존 관계가 확인되었습니다.`,
      };
    }

    case 'infra-chain': {
      const chain: string[] = [];
      const rels: string[] = [];
      const allowed = new Set(['USES_RESOURCE', 'GIVES_ACCESS_TO', 'RUNS_ON']);
      const visited = new Set<string>();
      let curr: string | undefined = 'PR2';

      while (curr && !visited.has(curr)) {
        visited.add(curr);
        const node = graph.nodeMap[curr];
        if (node) chain.push(`${node.gid} ${node.name}`);
        const next = graph.edges.find(
          (e) => e.startGid === curr && allowed.has(e.type) && !visited.has(e.endGid),
        );
        if (next) {
          rels.push(next.type);
          curr = next.endGid;
        } else {
          curr = undefined;
        }
      }

      const rows = rels.map((rel, i) => [String(i + 1), chain[i], rel, chain[i + 1]]);
      return {
        columns: ['단계', '출발 노드', '관계', '도착 노드'],
        rows,
        summary: `PR2 감마 코드에서 하드웨어까지 ${rels.length}단계 단일 공급 사슬이 이어집니다.`,
      };
    }

    case 'competing-products': {
      const rows: string[][] = [];
      const grouped = new Map<string, { problem: string; cap: string; products: string[] }>();

      for (const e of graph.edges) {
        if (e.type !== 'PROVIDES') continue;
        const product = graph.nodeMap[e.startGid];
        const cap = graph.nodeMap[e.endGid];
        if (!product || !cap) continue;
        const solveEdge = graph.edges.find(
          (s) => s.type === 'SOLVES' && s.startGid === cap.gid,
        );
        const problem = solveEdge ? graph.nodeMap[solveEdge.endGid] : undefined;
        const key = `${problem?.gid ?? '-'}::${cap.gid}`;
        const entry = grouped.get(key) ?? {
          problem: problem?.name ?? '-',
          cap: cap.name,
          products: [],
        };
        if (!entry.products.includes(product.name)) entry.products.push(product.name);
        grouped.set(key, entry);
      }

      const sorted = Array.from(grouped.values()).sort(
        (a, b) => b.products.length - a.products.length,
      );
      for (const item of sorted) {
        rows.push([item.problem, item.cap, item.products.join(', '), `${item.products.length}개`]);
      }

      return {
        columns: ['고객 문제', '기능', '제공 제품', '중복 수'],
        rows,
        summary: `총 ${rows.length}개 기능 경로가 고객 문제로 수렴하며, 2개 제품 이상이 겹치는 경쟁 기능은 ${
          sorted.filter((s) => s.products.length >= 2).length
        }건입니다.`,
      };
    }

    case 'substitution-paths': {
      const rows = graph.edges
        .filter((e) => e.type === 'SUBSTITUTES' || e.type === 'COMPLEMENTS')
        .map((e) => [
          e.type,
          graph.nodeMap[e.startGid]?.name ?? e.startGid,
          graph.nodeMap[e.endGid]?.name ?? e.endGid,
          e.task ?? '-',
          e.switchCost ?? '-',
          e.evidence || '-',
        ]);
      return {
        columns: ['관계', '출발', '도착', '업무 (task)', '전환 비용', '근거'],
        rows,
        summary: `대체·보완 관계 총 ${rows.length}건이 등록되어 있습니다.`,
      };
    }

    case 'hub-resources':
    default: {
      const rows = [...graph.nodes]
        .map((n) => ({
          node: n,
          deg: graph.degreeMap[n.gid] ?? { in: 0, out: 0, total: 0 },
        }))
        .sort((a, b) => b.deg.total - a.deg.total)
        .slice(0, 6)
        .map((item) => [
          item.node.gid,
          item.node.name,
          CLASS_META[item.node.nodeClass].labelKo,
          String(item.deg.in),
          String(item.deg.out),
          String(item.deg.total),
        ]);
      return {
        columns: ['ID', '이름', '클래스', '유입', '유출', '총 연결'],
        rows,
        summary: `가장 연결이 집중된 노드는 ${rows[0]?.[1] ?? '-'} (${rows[0]?.[5] ?? 0}건)입니다.`,
      };
    }
  }
}

function escapeCsvCell(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function nodesToCsv(nodes: OntologyNode[], degreeMap: OntologyGraph['degreeMap']): string {
  const header = ['gid', 'class', 'name', 'type', 'role', 'customers', 'access', 'source', 'degree', 'desc'];
  const lines = [header.join(',')];
  for (const n of nodes) {
    const row = [
      n.gid,
      n.nodeClass,
      n.name,
      n.type ?? '',
      n.role ?? '',
      n.customers ?? '',
      n.access ?? '',
      n.source ?? '',
      String(degreeMap[n.gid]?.total ?? 0),
      n.desc,
    ].map(escapeCsvCell);
    lines.push(row.join(','));
  }
  return `\uFEFF${lines.join('\r\n')}`;
}

export function edgesToCsv(edges: OntologyEdge[], nodeMap: OntologyGraph['nodeMap']): string {
  const header = ['start_gid', 'start_name', 'type', 'end_gid', 'end_name', 'level', 'factor', 'role', 'sets', 'task', 'for_capability', 'switch_cost', 'evidence'];
  const lines = [header.join(',')];
  for (const e of edges) {
    const row = [
      e.startGid,
      nodeMap[e.startGid]?.name ?? '',
      e.type,
      e.endGid,
      nodeMap[e.endGid]?.name ?? '',
      e.level !== undefined ? String(e.level) : '',
      e.factor ?? '',
      e.role ?? '',
      e.sets ?? '',
      e.task ?? '',
      e.forCapability ?? '',
      e.switchCost ?? '',
      e.evidence,
    ].map(escapeCsvCell);
    lines.push(row.join(','));
  }
  return `\uFEFF${lines.join('\r\n')}`;
}
