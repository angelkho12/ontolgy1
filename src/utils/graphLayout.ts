import type { LayoutMode, NodeClass, NodePosition, OntologyGraph } from '../types/ontology';

export const GRAPH_WIDTH = 1040;
export const GRAPH_HEIGHT = 600;

/**
 * Fixed editorial coordinates tailored to the 5-tier LLM ecosystem value chain:
 * Company (left) → Resource (center-left) → Product (center) → Capability (center-right) → CustomerProblem (right)
 */
const CURATED_LAYERED_POSITIONS: Record<string, NodePosition> = {
  // Tier 0: Companies
  CO4: { x: 112, y: 102 }, // 델타칩 (하드웨어)
  CO2: { x: 112, y: 238 }, // 베타클라우드 (연산 인프라)
  CO1: { x: 112, y: 376 }, // 알파AI (모델 공급사·제품 운영사)
  CO3: { x: 112, y: 514 }, // 감마툴즈 (제품 운영사)

  // Tier 1: Resources
  R4: { x: 326, y: 92 }, // 델타 GPU
  R3: { x: 326, y: 200 }, // 베타 GPU 클러스터
  R5: { x: 326, y: 308 }, // 오메가 공개 모델 (대체 경로)
  R1: { x: 326, y: 416 }, // 알파 모델
  R2: { x: 326, y: 520 }, // 알파 API

  // Tier 2: Products (PR3 slightly nudged right/center while PR1/PR2 curve cleanly around it)
  PR1: { x: 548, y: 164 }, // 알파 챗
  PR3: { x: 548, y: 312 }, // 알파 코드
  PR2: { x: 548, y: 462 }, // 감마 코드

  // Tier 3: Capabilities
  CA4: { x: 758, y: 122 }, // 문서 검색
  CA2: { x: 758, y: 256 }, // 코드 오류 설명
  CA1: { x: 758, y: 382 }, // 코드 생성
  CA3: { x: 758, y: 502 }, // 수정안 적용

  // Tier 4: Customer Problems
  CP2: { x: 938, y: 164 }, // 사내 문서 탐색
  CP1: { x: 938, y: 382 }, // 코드 검토 시간 단축
};

const TIER_X: Record<NodeClass, number> = {
  Company: 112,
  Resource: 326,
  Product: 548,
  Capability: 758,
  CustomerProblem: 938,
};

export function computeLayeredLayout(graph: OntologyGraph): Record<string, NodePosition> {
  const positions: Record<string, NodePosition> = {};
  const byClass = new Map<NodeClass, string[]>();

  for (const node of graph.nodes) {
    if (CURATED_LAYERED_POSITIONS[node.gid]) {
      positions[node.gid] = { ...CURATED_LAYERED_POSITIONS[node.gid] };
    } else {
      const list = byClass.get(node.nodeClass) ?? [];
      list.push(node.gid);
      byClass.set(node.nodeClass, list);
    }
  }

  for (const [cls, gids] of byClass.entries()) {
    const x = TIER_X[cls];
    const step = GRAPH_HEIGHT / (gids.length + 1);
    gids.forEach((gid, index) => {
      positions[gid] = { x, y: Math.round(step * (index + 1)) };
    });
  }

  return positions;
}

export function computeRadialLayout(
  graph: OntologyGraph,
  centerGid?: string | null,
): Record<string, NodePosition> {
  const cx = GRAPH_WIDTH / 2;
  const cy = GRAPH_HEIGHT / 2;
  const positions: Record<string, NodePosition> = {};

  const primaryCenter =
    centerGid && graph.nodeMap[centerGid]
      ? centerGid
      : graph.nodeMap['R2']
        ? 'R2'
        : graph.nodes[0]?.gid;

  if (!primaryCenter) return positions;
  positions[primaryCenter] = { x: cx, y: cy };

  const directNeighbors: string[] = [];
  const outerNodes: string[] = [];

  for (const node of graph.nodes) {
    if (node.gid === primaryCenter) continue;
    const isDirect = graph.edges.some(
      (e) =>
        (e.startGid === primaryCenter && e.endGid === node.gid) ||
        (e.endGid === primaryCenter && e.startGid === node.gid),
    );
    if (isDirect) {
      directNeighbors.push(node.gid);
    } else {
      outerNodes.push(node.gid);
    }
  }

  const innerRx = 225;
  const innerRy = 136;
  directNeighbors.forEach((gid, i) => {
    const angle = (Math.PI * 2 * i) / Math.max(directNeighbors.length, 1) - Math.PI / 2;
    positions[gid] = {
      x: Math.round(cx + Math.cos(angle) * innerRx),
      y: Math.round(cy + Math.sin(angle) * innerRy),
    };
  });

  const outerRx = 416;
  const outerRy = 216;
  outerNodes.forEach((gid, i) => {
    const angle = (Math.PI * 2 * i) / Math.max(outerNodes.length, 1) - Math.PI / 2 + 0.25;
    positions[gid] = {
      x: Math.round(cx + Math.cos(angle) * outerRx),
      y: Math.round(cy + Math.sin(angle) * outerRy),
    };
  });

  return positions;
}

export function computeLayout(
  graph: OntologyGraph,
  mode: LayoutMode,
  centerGid?: string | null,
): Record<string, NodePosition> {
  return mode === 'radial'
    ? computeRadialLayout(graph, centerGid)
    : computeLayeredLayout(graph);
}

/**
 * Generates a quadratic Bezier edge path using a canonicalized normal vector
 * so bidirectional/parallel edges ALWAYS bow symmetrically to opposite sides.
 */
export function buildCurvedEdgePath(
  from: NodePosition,
  to: NodePosition,
  pairIndex = 0,
  pairCount = 1,
  customSpread?: number,
): { path: string; labelX: number; labelY: number } {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const dist = Math.hypot(dx, dy) || 1;

  // Canonical orientation ensures (A -> B) and (B -> A) share the SAME normal reference
  const isCanonical = from.x < to.x || (from.x === to.x && from.y <= to.y);
  const cdx = isCanonical ? dx : -dx;
  const cdy = isCanonical ? dy : -dy;
  const nx = -cdy / dist;
  const ny = cdx / dist;

  let offset = 0;
  if (pairCount > 1) {
    const spread = customSpread ?? 52;
    offset = (pairIndex - (pairCount - 1) / 2) * spread;
  } else if (Math.abs(dy) < 20 && Math.abs(dx) > 120) {
    offset = -16;
  } else if (Math.abs(dx) < 20 && Math.abs(dy) > 100) {
    offset = -24;
  } else {
    offset = 10;
  }

  const mx = (from.x + to.x) / 2 + nx * offset;
  const my = (from.y + to.y) / 2 + ny * offset;

  // Compute slightly tighter pull when edges run vertically (NODE_H=54 -> half=27)
  const verticalFactor = Math.abs(dy) / dist;
  const startPull = 26 + (1 - verticalFactor) * 10;
  const endPull = 31 + (1 - verticalFactor) * 10;

  const tDx = to.x - mx;
  const tDy = to.y - my;
  const tDist = Math.hypot(tDx, tDy) || 1;
  const ex = to.x - (tDx / tDist) * endPull;
  const ey = to.y - (tDy / tDist) * endPull;

  const sDx = mx - from.x;
  const sDy = my - from.y;
  const sDist = Math.hypot(sDx, sDy) || 1;
  const sx = from.x + (sDx / sDist) * startPull;
  const sy = from.y + (sDy / sDist) * startPull;

  const labelX = 0.25 * sx + 0.5 * mx + 0.25 * ex;
  const labelY = 0.25 * sy + 0.5 * my + 0.25 * ey;

  return {
    path: `M ${sx.toFixed(1)} ${sy.toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`,
    labelX,
    labelY,
  };
}
