import { useMemo, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent, WheelEvent as ReactWheelEvent } from 'react';
import { Maximize2, Minus, Plus, RotateCcw } from 'lucide-react';
import type {
  EdgeGroup,
  LayoutMode,
  NodePosition,
  OntologyEdge,
  OntologyGraph,
  OntologyNode,
} from '../types/ontology';
import {
  buildCurvedEdgePath,
  GRAPH_HEIGHT,
  GRAPH_WIDTH,
} from '../utils/graphLayout';
import { CLASS_META, CLASS_ORDER, getLevelMeta, RELATION_META } from '../utils/ontologyMeta';

interface OntologyGraphCanvasProps {
  graph: OntologyGraph;
  visibleNodes: OntologyNode[];
  visibleEdges: OntologyEdge[];
  positions: Record<string, NodePosition>;
  layoutMode: LayoutMode;
  edgeGroup: EdgeGroup;
  selectedNodeId: string | null;
  selectedEdgeId: string | null;
  onSelectNode: (gid: string | null) => void;
  onSelectEdge: (edgeId: string | null) => void;
  onMoveNode: (gid: string, pos: NodePosition) => void;
  onResetLayout: () => void;
  onResetFilters: () => void;
}

const NODE_W = 148;
const NODE_H = 54;

const TIER_HEADERS = [
  { label: '기업 (Company)', x: 108 },
  { label: '자원 (Resource)', x: 326 },
  { label: '제품 (Product)', x: 548 },
  { label: '기능 (Capability)', x: 758 },
  { label: '고객 문제', x: 938 },
];

export function OntologyGraphCanvas({
  visibleNodes,
  visibleEdges,
  positions,
  layoutMode,
  edgeGroup,
  selectedNodeId,
  selectedEdgeId,
  onSelectNode,
  onSelectEdge,
  onMoveNode,
  onResetLayout,
  onResetFilters,
}: OntologyGraphCanvasProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [hoveredEdgeId, setHoveredEdgeId] = useState<string | null>(null);

  const dragRef = useRef<{
    type: 'pan' | 'node';
    gid?: string;
    startClientX: number;
    startClientY: number;
    originX: number;
    originY: number;
    moved: boolean;
  } | null>(null);

  // Connected set for highlighting around selected/hovered node or edge
  const activeFocus = useMemo(() => {
    const focusEdge = selectedEdgeId
      ? visibleEdges.find((e) => e.id === selectedEdgeId)
      : hoveredEdgeId
        ? visibleEdges.find((e) => e.id === hoveredEdgeId)
        : undefined;

    if (focusEdge) {
      return {
        nodeIds: new Set([focusEdge.startGid, focusEdge.endGid]),
        edgeIds: new Set([focusEdge.id]),
        hasFocus: true,
      };
    }

    const focusNode = selectedNodeId || hoveredNodeId;
    if (focusNode) {
      const nodeIds = new Set([focusNode]);
      const edgeIds = new Set<string>();
      for (const e of visibleEdges) {
        if (e.startGid === focusNode || e.endGid === focusNode) {
          edgeIds.add(e.id);
          nodeIds.add(e.startGid);
          nodeIds.add(e.endGid);
        }
      }
      return { nodeIds, edgeIds, hasFocus: true };
    }

    return { nodeIds: new Set<string>(), edgeIds: new Set<string>(), hasFocus: false };
  }, [selectedEdgeId, hoveredEdgeId, selectedNodeId, hoveredNodeId, visibleEdges]);

  // Group parallel edges between the same unordered node pair for clean curving
  const edgeGeometries = useMemo(() => {
    const pairBuckets = new Map<string, OntologyEdge[]>();
    for (const edge of visibleEdges) {
      const pairKey = [edge.startGid, edge.endGid].sort().join('--');
      const list = pairBuckets.get(pairKey) ?? [];
      list.push(edge);
      pairBuckets.set(pairKey, list);
    }

    return visibleEdges.map((edge) => {
      const from = positions[edge.startGid];
      const to = positions[edge.endGid];
      if (!from || !to) return null;
      const pairKey = [edge.startGid, edge.endGid].sort().join('--');
      const bucket = pairBuckets.get(pairKey) ?? [edge];
      const index = bucket.findIndex((e) => e.id === edge.id);
      const isLongSameColumn =
        layoutMode === 'layered' &&
        Math.abs(from.x - to.x) < 10 &&
        Math.abs(from.y - to.y) > 200;
      const customSpread = isLongSameColumn ? 210 : bucket.length > 1 ? 58 : undefined;
      const curve = buildCurvedEdgePath(from, to, index, bucket.length, customSpread);
      return { edge, ...curve };
    });
  }, [visibleEdges, positions, layoutMode]);

  const toSvgScale = () => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0) return { sx: 1, sy: 1 };
    return { sx: GRAPH_WIDTH / rect.width, sy: GRAPH_HEIGHT / rect.height };
  };

  const handleCanvasPointerDown = (e: ReactPointerEvent<SVGSVGElement>) => {
    if ((e.target as Element).closest('[data-node-id], [data-edge-id]')) return;
    dragRef.current = {
      type: 'pan',
      startClientX: e.clientX,
      startClientY: e.clientY,
      originX: pan.x,
      originY: pan.y,
      moved: false,
    };
  };

  const handleNodePointerDown = (
    e: ReactPointerEvent<SVGGElement>,
    node: OntologyNode,
  ) => {
    e.stopPropagation();
    const pos = positions[node.gid] ?? { x: 0, y: 0 };
    dragRef.current = {
      type: 'node',
      gid: node.gid,
      startClientX: e.clientX,
      startClientY: e.clientY,
      originX: pos.x,
      originY: pos.y,
      moved: false,
    };
  };

  const handlePointerMove = (e: ReactPointerEvent<SVGSVGElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    const dxClient = e.clientX - drag.startClientX;
    const dyClient = e.clientY - drag.startClientY;
    if (!drag.moved && Math.hypot(dxClient, dyClient) > 4) {
      drag.moved = true;
      try {
        svgRef.current?.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer already released
      }
    }
    if (!drag.moved) return;
    const { sx, sy } = toSvgScale();
    if (drag.type === 'pan') {
      setPan({
        x: drag.originX + dxClient * sx,
        y: drag.originY + dyClient * sy,
      });
    } else if (drag.type === 'node' && drag.gid) {
      onMoveNode(drag.gid, {
        x: Math.max(58, Math.min(GRAPH_WIDTH - 58, drag.originX + (dxClient * sx) / zoom)),
        y: Math.max(46, Math.min(GRAPH_HEIGHT - 36, drag.originY + (dyClient * sy) / zoom)),
      });
    }
  };

  const handlePointerUp = () => {
    const drag = dragRef.current;
    dragRef.current = null;
    if (!drag) return;
    if (!drag.moved) {
      if (drag.type === 'pan') {
        onSelectNode(null);
        onSelectEdge(null);
      } else if (drag.type === 'node' && drag.gid) {
        onSelectNode(drag.gid);
        onSelectEdge(null);
      }
    }
  };

  const handleWheel = (e: ReactWheelEvent<SVGSVGElement>) => {
    if (!e.ctrlKey && !e.metaKey) return;
    e.preventDefault();
    const factor = e.deltaY > 0 ? 0.92 : 1.08;
    setZoom((z) => Math.max(0.65, Math.min(2.1, Number((z * factor).toFixed(2)))));
  };

  const handleFitView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    onResetLayout();
  };

  // Show inline edge label when specifically selected, hovered, or filtered to a small group
  const shouldShowEdgeLabel = (edge: OntologyEdge) => {
    if (edge.id === selectedEdgeId || edge.id === hoveredEdgeId) return true;
    if (activeFocus.hasFocus && activeFocus.edgeIds.has(edge.id)) return true;
    if (edgeGroup === 'dependency' || edgeGroup === 'competition') return true;
    return false;
  };

  const uniqueColors = Array.from(
    new Set([
      ...Object.values(RELATION_META).map((m) => m.color),
      '#64748B',
      '#334155',
      '#B45309',
      '#B91C1C',
    ]),
  );

  return (
    <div className="relative flex flex-col overflow-hidden rounded-lg border border-[#E2E6EA] bg-white">
      {/* Subtle canvas utility strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#ECEFF2] px-4 py-2 text-xs text-[#52606D]">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="font-medium text-[#141921] tabular-nums">
            노드 {visibleNodes.length} · 관계 {visibleEdges.length}
          </span>
          <span aria-hidden="true" className="hidden text-[#CBD2D9] sm:inline">|</span>
          <span className="hidden sm:inline">노드·관계 클릭으로 상세 확인 · 드래그로 이동</span>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.65, Number((z - 0.15).toFixed(2))))}
            aria-label="축소"
            className="inline-flex h-7 w-7 items-center justify-center rounded border border-[#E2E6EA] bg-white text-[#334155] transition-colors hover:bg-[#F1F5F9]"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          <span className="w-11 text-center font-mono text-[11px] text-[#334155] tabular-nums">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(2.1, Number((z + 0.15).toFixed(2))))}
            aria-label="확대"
            className="inline-flex h-7 w-7 items-center justify-center rounded border border-[#E2E6EA] bg-white text-[#334155] transition-colors hover:bg-[#F1F5F9]"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={handleFitView}
            aria-label="화면 맞춤 및 위치 초기화"
            className="ml-1 inline-flex h-7 items-center gap-1 rounded border border-[#E2E6EA] bg-white px-2 text-[11px] font-medium text-[#334155] transition-colors hover:bg-[#F1F5F9]"
          >
            <Maximize2 className="h-3 w-3" />
            <span>맞춤</span>
          </button>
        </div>
      </div>

      {/* Main SVG Viewport */}
      <div className="graph-grid-bg relative h-[280px] w-full select-none sm:h-[480px] lg:h-[548px]">
        {visibleNodes.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center">
            <p className="text-sm font-medium text-[#141921]">
              현재 검색어와 필터 조건에 해당하는 노드가 없습니다.
            </p>
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#CBD2D9] bg-white px-3.5 py-2 text-xs font-medium text-[#141921] transition-colors hover:bg-[#F1F5F9]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>필터 초기화</span>
            </button>
          </div>
        ) : (
          <svg
            ref={svgRef}
            data-testid="ontology-graph"
            viewBox={`0 0 ${GRAPH_WIDTH} ${GRAPH_HEIGHT}`}
            className="h-full w-full cursor-grab active:cursor-grabbing"
            role="img"
            aria-label="범용 LLM 생태계 온톨로지 그래프"
            onPointerDown={handleCanvasPointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={handlePointerUp}
            onWheel={handleWheel}
          >
            <defs>
              {uniqueColors.map((color) => (
                <marker
                  key={color}
                  id={`arrow-${color.replace('#', '')}`}
                  viewBox="0 0 10 10"
                  refX="8.5"
                  refY="5"
                  markerWidth="6.5"
                  markerHeight="6.5"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 9 5 L 0 9 z" fill={color} />
                </marker>
              ))}
              <marker
                id="arrow-dim"
                viewBox="0 0 10 10"
                refX="8.5"
                refY="5"
                markerWidth="5.5"
                markerHeight="5.5"
                orient="auto-start-reverse"
              >
                <path d="M 0 1 L 9 5 L 0 9 z" fill="#CBD2D9" />
              </marker>
            </defs>

            <g
              transform={`translate(${GRAPH_WIDTH / 2 + pan.x}, ${
                GRAPH_HEIGHT / 2 + pan.y
              }) scale(${zoom}) translate(${-GRAPH_WIDTH / 2}, ${-GRAPH_HEIGHT / 2})`}
            >
              {/* Tier column guides in layered layout */}
              {layoutMode === 'layered' && (
                <g aria-hidden="true">
                  {TIER_HEADERS.map((tier) => (
                    <g key={tier.label}>
                      <line
                        x1={tier.x}
                        y1={36}
                        x2={tier.x}
                        y2={GRAPH_HEIGHT - 16}
                        stroke="#E9EDF1"
                        strokeWidth={1}
                        strokeDasharray="3 4"
                      />
                      <text
                        x={tier.x}
                        y={24}
                        textAnchor="middle"
                        fontSize={11}
                        fontWeight={600}
                        fill="#64748B"
                      >
                        {tier.label}
                      </text>
                    </g>
                  ))}
                </g>
              )}

              {/* Edges layer */}
              <g>
                {edgeGeometries.map((item) => {
                  if (!item) return null;
                  const { edge, path, labelX, labelY } = item;
                  const meta = RELATION_META[edge.type];
                  const isHighlighted = activeFocus.edgeIds.has(edge.id);
                  const isDimmed = activeFocus.hasFocus && !isHighlighted;
                  const isSelected = selectedEdgeId === edge.id;
                  const color =
                    edge.type === 'DEPENDS_ON' && edge.level !== undefined
                      ? getLevelMeta(edge.level).color
                      : meta.color;
                  const strokeWidth = isSelected
                    ? 3.2
                    : edge.type === 'DEPENDS_ON' && edge.level === 3
                      ? 2.4
                      : isHighlighted
                        ? 2.3
                        : 1.45;
                  const showLabel = shouldShowEdgeLabel(edge);
                  const shortText =
                    edge.type === 'DEPENDS_ON' && edge.level !== undefined
                      ? `Lv.${edge.level} 의존`
                      : edge.type;

                  return (
                    <g
                      key={edge.id}
                      data-edge-id={edge.id}
                      className="cursor-pointer"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectEdge(edge.id);
                        onSelectNode(null);
                      }}
                      onMouseEnter={() => setHoveredEdgeId(edge.id)}
                      onMouseLeave={() => setHoveredEdgeId(null)}
                    >
                      {/* Invisible wider hit area for effortless clicking */}
                      <path
                        d={path}
                        fill="none"
                        stroke="transparent"
                        strokeWidth={14}
                      />
                      <path
                        d={path}
                        fill="none"
                        stroke={isDimmed ? '#D5DCE4' : color}
                        strokeWidth={strokeWidth}
                        strokeDasharray={meta.dashed ? '5 4' : undefined}
                        strokeOpacity={isDimmed ? 0.45 : isHighlighted ? 0.96 : 0.72}
                        markerEnd={
                          isDimmed
                            ? 'url(#arrow-dim)'
                            : `url(#arrow-${color.replace('#', '')})`
                        }
                        className="transition-opacity duration-150"
                      />
                      {showLabel && !isDimmed && (
                        <g transform={`translate(${labelX}, ${labelY})`}>
                          <rect
                            x={-shortText.length * 3.4 - 6}
                            y={-9}
                            width={shortText.length * 6.8 + 12}
                            height={18}
                            rx={3}
                            fill="#FFFFFF"
                            stroke={isSelected ? '#1D4ED8' : color}
                            strokeWidth={isSelected ? 1.4 : 0.8}
                            fillOpacity={0.96}
                          />
                          <text
                            textAnchor="middle"
                            dominantBaseline="central"
                            fontSize={9.5}
                            fontFamily="JetBrains Mono, monospace"
                            fontWeight={600}
                            fill={color}
                          >
                            {shortText}
                          </text>
                        </g>
                      )}
                    </g>
                  );
                })}
              </g>

              {/* Nodes layer */}
              <g>
                {visibleNodes.map((node) => {
                  const pos = positions[node.gid];
                  if (!pos) return null;
                  const meta = CLASS_META[node.nodeClass];
                  const isSelected = selectedNodeId === node.gid;
                  const isNeighbor = activeFocus.nodeIds.has(node.gid);
                  const isDimmed = activeFocus.hasFocus && !isNeighbor;
                  const rx = meta.shape === 'pill' ? 18 : meta.shape === 'rounded' ? 10 : 4;

                  return (
                    <g
                      key={node.gid}
                      data-node-id={node.gid}
                      transform={`translate(${pos.x}, ${pos.y})`}
                      role="button"
                      tabIndex={0}
                      aria-label={`${meta.labelKo} ${node.name} (${node.gid})`}
                      className="cursor-pointer focus:outline-none"
                      opacity={isDimmed ? 0.28 : 1}
                      onPointerDown={(e) => handleNodePointerDown(e, node)}
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectNode(node.gid);
                        onSelectEdge(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onSelectNode(node.gid);
                          onSelectEdge(null);
                        }
                      }}
                      onMouseEnter={() => setHoveredNodeId(node.gid)}
                      onMouseLeave={() => setHoveredNodeId(null)}
                    >
                      {/* Outer selection halo */}
                      {isSelected && (
                        <rect
                          x={-NODE_W / 2 - 4}
                          y={-NODE_H / 2 - 4}
                          width={NODE_W + 8}
                          height={NODE_H + 8}
                          rx={rx + 3}
                          fill="none"
                          stroke="#1D4ED8"
                          strokeWidth={2}
                        />
                      )}
                      {/* Card body */}
                      <rect
                        x={-NODE_W / 2}
                        y={-NODE_H / 2}
                        width={NODE_W}
                        height={NODE_H}
                        rx={rx}
                        fill="#FFFFFF"
                        stroke={isSelected ? '#1D4ED8' : isNeighbor && activeFocus.hasFocus ? meta.color : meta.border}
                        strokeWidth={isSelected ? 1.8 : 1.25}
                      />
                      {/* Class shape badge in top-left */}
                      <g transform={`translate(${-NODE_W / 2 + 16}, -11)`}>
                        {meta.shape === 'rect' && (
                          <rect x={-4.5} y={-4.5} width={9} height={9} rx={1} fill={meta.color} />
                        )}
                        {meta.shape === 'diamond' && (
                          <polygon points="0,-5.5 5.5,0 0,5.5 -5.5,0" fill={meta.color} />
                        )}
                        {meta.shape === 'rounded' && (
                          <rect x={-5.5} y={-3.5} width={11} height={7} rx={3} fill={meta.color} />
                        )}
                        {meta.shape === 'circle' && (
                          <circle cx={0} cy={0} r={4.5} fill={meta.color} />
                        )}
                        {meta.shape === 'pill' && (
                          <polygon points="-3,-4.5 3,-4.5 5.5,0 3,4.5 -3,4.5 -5.5,0" fill={meta.color} />
                        )}
                      </g>
                      {/* GID & Class label */}
                      <text
                        x={-NODE_W / 2 + 27}
                        y={-8}
                        fontSize={9.5}
                        fontFamily="JetBrains Mono, monospace"
                        fontWeight={600}
                        fill={meta.color}
                      >
                        {node.gid}
                      </text>
                      <text
                        x={NODE_W / 2 - 11}
                        y={-8}
                        textAnchor="end"
                        fontSize={9.5}
                        fill="#64748B"
                      >
                        {meta.labelKo}
                      </text>
                      {/* Node Name */}
                      <text
                        x={0}
                        y={12}
                        textAnchor="middle"
                        fontSize={12.5}
                        fontWeight={600}
                        fill="#141921"
                      >
                        {node.name}
                      </text>
                    </g>
                  );
                })}
              </g>
            </g>
          </svg>
        )}
      </div>

      {/* Bottom Legend Bar (clean unboxed metadata with typographic separators) */}
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-[#ECEFF2] bg-[#FAFBFD] px-4 py-2.5 text-[11px] text-[#52606D]">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
          {CLASS_ORDER.map((cls) => {
            const meta = CLASS_META[cls];
            return (
              <span key={cls} className="inline-flex items-center gap-1.5 whitespace-nowrap">
                <span
                  aria-hidden="true"
                  className="inline-block h-2.5 w-2.5 shrink-0"
                  style={{
                    backgroundColor: meta.color,
                    borderRadius:
                      meta.shape === 'circle'
                        ? '9999px'
                        : meta.shape === 'rounded'
                          ? '3px'
                          : '1px',
                    transform: meta.shape === 'diamond' ? 'rotate(45deg) scale(0.8)' : undefined,
                  }}
                />
                <span className="font-medium text-[#334155]">{meta.labelKo}</span>
                <span className="font-mono text-[#6B7785]">{meta.prefix}</span>
              </span>
            );
          })}
        </div>
        <div className="flex items-center gap-3 whitespace-nowrap text-[#6B7785]">
          <span>실선: 구조·제공·의존</span>
          <span aria-hidden="true">·</span>
          <span>점선: 대체·보완</span>
        </div>
      </div>
    </div>
  );
}
