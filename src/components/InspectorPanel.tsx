import { ArrowRight, Focus, X } from 'lucide-react';
import type { OntologyEdge, OntologyGraph, OntologyNode } from '../types/ontology';
import { getDependencyEdges, getHubNodes, getNodeRelations } from '../utils/ontologyData';
import { CLASS_META, getLevelMeta, RELATION_META } from '../utils/ontologyMeta';
import { ClassMarker } from './ClassMarker';

interface InspectorPanelProps {
  graph: OntologyGraph;
  selectedNode: OntologyNode | null;
  selectedEdge: OntologyEdge | null;
  focusOneHop: boolean;
  onToggleFocusOneHop: () => void;
  onSelectNode: (gid: string | null) => void;
  onSelectEdge: (edgeId: string | null) => void;
}

export function InspectorPanel({
  graph,
  selectedNode,
  selectedEdge,
  focusOneHop,
  onToggleFocusOneHop,
  onSelectNode,
  onSelectEdge,
}: InspectorPanelProps) {
  if (selectedEdge) {
    const startNode = graph.nodeMap[selectedEdge.startGid];
    const endNode = graph.nodeMap[selectedEdge.endGid];
    const meta = RELATION_META[selectedEdge.type];
    const levelMeta =
      selectedEdge.level !== undefined ? getLevelMeta(selectedEdge.level) : null;

    const propsList: { label: string; value: string }[] = [
      { label: '관계 유형', value: `${selectedEdge.type} (${meta.labelKo})` },
      { label: '근거 (evidence)', value: selectedEdge.evidence || '미입력' },
    ];
    if (selectedEdge.factor) propsList.push({ label: '의존 요인 (factor)', value: selectedEdge.factor });
    if (selectedEdge.role) propsList.push({ label: '역할 (role)', value: selectedEdge.role });
    if (selectedEdge.sets) propsList.push({ label: '통제 항목 (sets)', value: selectedEdge.sets });
    if (selectedEdge.task) propsList.push({ label: '적용 업무 (task)', value: selectedEdge.task });
    if (selectedEdge.forCapability) {
      propsList.push({ label: '연결 기능', value: selectedEdge.forCapability });
    }
    if (selectedEdge.switchCost) {
      propsList.push({ label: '전환 비용 (switch_cost)', value: selectedEdge.switchCost });
    }

    return (
      <aside
        aria-label="선택된 관계 상세 정보"
        className="thin-scroll flex flex-col overflow-y-auto rounded-lg border border-[#E2E6EA] bg-white lg:h-[636px]"
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#ECEFF2] px-5 py-4">
          <div>
            <p className="font-mono text-[11px] font-medium text-[#6B7785]">
              관계 속성 · {meta.group}
            </p>
            <h2 className="mt-1 font-mono text-base font-semibold text-[#141921]">
              {selectedEdge.type}
            </h2>
          </div>
          <button
            type="button"
            aria-label="선택 해제"
            onClick={() => onSelectEdge(null)}
            className="rounded p-1 text-[#6B7785] transition-colors hover:bg-[#F1F5F9] hover:text-[#141921]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-5 p-5">
          {/* Connection flow */}
          <div className="space-y-2 border-b border-[#ECEFF2] pb-5">
            {startNode && (
              <button
                type="button"
                onClick={() => {
                  onSelectEdge(null);
                  onSelectNode(startNode.gid);
                }}
                className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left transition-colors hover:bg-[#F4F6F8]"
              >
                <ClassMarker nodeClass={startNode.nodeClass} size={12} />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold text-[#141921]">{startNode.name}</div>
                  <div className="font-mono text-[11px] text-[#6B7785]">
                    {startNode.gid} · {CLASS_META[startNode.nodeClass].labelKo}
                  </div>
                </div>
              </button>
            )}
            <div className="flex items-center gap-2 pl-4 text-xs font-medium" style={{ color: meta.color }}>
              <ArrowRight className="h-3.5 w-3.5 rotate-90" />
              <span>{meta.labelKo}</span>
            </div>
            {endNode && (
              <button
                type="button"
                onClick={() => {
                  onSelectEdge(null);
                  onSelectNode(endNode.gid);
                }}
                className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left transition-colors hover:bg-[#F4F6F8]"
              >
                <ClassMarker nodeClass={endNode.nodeClass} size={12} />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold text-[#141921]">{endNode.name}</div>
                  <div className="font-mono text-[11px] text-[#6B7785]">
                    {endNode.gid} · {CLASS_META[endNode.nodeClass].labelKo}
                  </div>
                </div>
              </button>
            )}
          </div>

          {levelMeta && (
            <div className="border-b border-[#ECEFF2] pb-5">
              <div className="text-xs text-[#6B7785]">의존도 판정 수준</div>
              <div className="mt-1.5 flex items-baseline gap-2">
                <span
                  className="font-mono text-lg font-semibold tabular-nums"
                  style={{ color: levelMeta.color }}
                >
                  {levelMeta.shortLabel}
                </span>
                <span className="text-sm font-medium text-[#141921]">
                  {levelMeta.label}
                </span>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[#52606D]">
                {levelMeta.criteria}
              </p>
            </div>
          )}

          <dl className="divide-y divide-[#F0F2F5]">
            {propsList.map((item) => (
              <div key={item.label} className="py-2.5 first:pt-0">
                <dt className="text-[11px] font-medium text-[#6B7785]">{item.label}</dt>
                <dd className="mt-0.5 text-sm text-[#141921]">{item.value}</dd>
              </div>
            ))}
          </dl>

          <p className="border-t border-[#ECEFF2] pt-4 text-xs leading-relaxed text-[#6B7785]">
            {meta.description}
          </p>
        </div>
      </aside>
    );
  }

  if (selectedNode) {
    const meta = CLASS_META[selectedNode.nodeClass];
    const { outgoing, incoming } = getNodeRelations(graph, selectedNode.gid);
    const propsList: { label: string; value: string }[] = [];
    if (selectedNode.type) propsList.push({ label: '유형 (type)', value: selectedNode.type });
    if (selectedNode.role) propsList.push({ label: '역할 (role)', value: selectedNode.role });
    if (selectedNode.customers) propsList.push({ label: '고객군 (customers)', value: selectedNode.customers });
    if (selectedNode.access) propsList.push({ label: '접근 방식 (access)', value: selectedNode.access });
    if (selectedNode.source) propsList.push({ label: '출처 (source)', value: selectedNode.source });

    return (
      <aside
        aria-label="선택된 노드 상세 정보"
        className="thin-scroll flex flex-col overflow-y-auto rounded-lg border border-[#E2E6EA] bg-white lg:h-[636px]"
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#ECEFF2] px-5 py-4">
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs text-[#6B7785]">
              <ClassMarker nodeClass={selectedNode.nodeClass} size={11} />
              <span>{meta.labelKo}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">{selectedNode.gid}</span>
            </div>
            <h2 className="mt-1 font-serif text-lg font-semibold text-[#141921]">
              {selectedNode.name}
            </h2>
          </div>
          <button
            type="button"
            aria-label="선택 해제"
            onClick={() => onSelectNode(null)}
            className="rounded p-1 text-[#6B7785] transition-colors hover:bg-[#F1F5F9] hover:text-[#141921]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-5 p-5">
          {selectedNode.desc && (
            <p className="text-sm leading-relaxed text-[#334155]">{selectedNode.desc}</p>
          )}

          <button
            type="button"
            onClick={onToggleFocusOneHop}
            className={`inline-flex w-full items-center justify-center gap-1.5 rounded-md border px-3 py-2 text-xs font-medium transition-colors ${
              focusOneHop
                ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white'
                : 'border-[#CBD2D9] bg-white text-[#141921] hover:bg-[#F4F6F8]'
            }`}
          >
            <Focus className="h-3.5 w-3.5" />
            <span>{focusOneHop ? '1-홉 집중 해제' : '이웃 노드(1-홉)만 집중 보기'}</span>
          </button>

          {propsList.length > 0 && (
            <dl className="divide-y divide-[#F0F2F5] border-t border-[#ECEFF2] pt-2">
              {propsList.map((item) => (
                <div key={item.label} className="py-2">
                  <dt className="text-[11px] font-medium text-[#6B7785]">{item.label}</dt>
                  <dd className="mt-0.5 text-sm text-[#141921]">{item.value}</dd>
                </div>
              ))}
            </dl>
          )}

          {/* Outgoing relations */}
          <div className="border-t border-[#ECEFF2] pt-4">
            <h3 className="text-xs font-semibold text-[#141921] tabular-nums">
              나가는 관계 ({outgoing.length})
            </h3>
            {outgoing.length === 0 ? (
              <p className="mt-2 text-xs text-[#6B7785]">연결된 나가는 관계가 없습니다.</p>
            ) : (
              <ul className="mt-2 space-y-1.5">
                {outgoing.map((edge) => {
                  const target = graph.nodeMap[edge.endGid];
                  return (
                    <li key={edge.id}>
                      <button
                        type="button"
                        onClick={() => {
                          onSelectNode(null);
                          onSelectEdge(edge.id);
                        }}
                        className="w-full rounded-md border border-[#ECEFF2] px-3 py-2 text-left transition-colors hover:border-[#B8C7DC] hover:bg-[#F8FAFC]"
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span
                            className="font-mono font-semibold"
                            style={{ color: RELATION_META[edge.type].color }}
                          >
                            {edge.type}
                          </span>
                          {edge.level !== undefined && (
                            <span
                              className="font-mono font-medium tabular-nums"
                              style={{ color: getLevelMeta(edge.level).color }}
                            >
                              Lv.{edge.level}
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 text-xs font-medium text-[#141921]">
                          → {target?.name ?? edge.endGid}{' '}
                          <span className="font-mono font-normal text-[#6B7785]">
                            ({edge.endGid})
                          </span>
                        </div>
                        {(edge.task || edge.factor || edge.switchCost) && (
                          <div className="mt-0.5 text-[11px] text-[#52606D]">
                            {edge.factor || edge.task || `전환 비용: ${edge.switchCost}`}
                          </div>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Incoming relations */}
          <div className="border-t border-[#ECEFF2] pt-4">
            <h3 className="text-xs font-semibold text-[#141921] tabular-nums">
              들어오는 관계 ({incoming.length})
            </h3>
            {incoming.length === 0 ? (
              <p className="mt-2 text-xs text-[#6B7785]">연결된 들어오는 관계가 없습니다.</p>
            ) : (
              <ul className="mt-2 space-y-1.5">
                {incoming.map((edge) => {
                  const source = graph.nodeMap[edge.startGid];
                  return (
                    <li key={edge.id}>
                      <button
                        type="button"
                        onClick={() => {
                          onSelectNode(null);
                          onSelectEdge(edge.id);
                        }}
                        className="w-full rounded-md border border-[#ECEFF2] px-3 py-2 text-left transition-colors hover:border-[#B8C7DC] hover:bg-[#F8FAFC]"
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span
                            className="font-mono font-semibold"
                            style={{ color: RELATION_META[edge.type].color }}
                          >
                            {edge.type}
                          </span>
                          {edge.level !== undefined && (
                            <span
                              className="font-mono font-medium tabular-nums"
                              style={{ color: getLevelMeta(edge.level).color }}
                            >
                              Lv.{edge.level}
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 text-xs font-medium text-[#141921]">
                          ← {source?.name ?? edge.startGid}{' '}
                          <span className="font-mono font-normal text-[#6B7785]">
                            ({edge.startGid})
                          </span>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </aside>
    );
  }

  // Default overview state (computed dynamically from the ontology graph)
  const hubs = getHubNodes(graph, 4);
  const criticalDeps = getDependencyEdges(graph).filter((e) => (e.level ?? 0) >= 3);

  return (
    <aside
      aria-label="생태계 구조 요약"
      className="thin-scroll flex flex-col overflow-y-auto rounded-lg border border-[#E2E6EA] bg-white lg:h-[636px]"
    >
      <div className="border-b border-[#ECEFF2] px-5 py-4">
        <p className="text-[11px] font-medium text-[#6B7785]">인스펙터</p>
        <h2 className="mt-0.5 font-serif text-base font-semibold text-[#141921]">
          핵심 구조 요약
        </h2>
      </div>

      <div className="flex-1 space-y-6 p-5">
        <p className="text-xs leading-relaxed text-[#52606D]">
          그래프의 노드나 화살표를 클릭하면 속성, 근거(evidence), 의존 사슬을 이곳에서 바로 확인할 수 있습니다.
        </p>

        {/* Hub nodes */}
        <div>
          <h3 className="text-xs font-semibold text-[#141921]">연결 집중 허브</h3>
          <ul className="mt-2.5 divide-y divide-[#F0F2F5]">
            {hubs.map(({ node, degree }) => (
              <li key={node.gid}>
                <button
                  type="button"
                  onClick={() => onSelectNode(node.gid)}
                  className="flex w-full items-center justify-between gap-2 py-2.5 text-left transition-colors hover:text-[#1D4ED8]"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <ClassMarker nodeClass={node.nodeClass} size={11} />
                    <div className="min-w-0">
                      <div className="truncate text-sm font-medium text-[#141921]">
                        {node.name}
                      </div>
                      <div className="font-mono text-[10px] text-[#6B7785]">
                        {node.gid} · {CLASS_META[node.nodeClass].labelKo}
                      </div>
                    </div>
                  </div>
                  <span className="shrink-0 font-mono text-xs text-[#334155] tabular-nums">
                    {degree.total}건
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>

        {/* Critical dependencies */}
        <div className="border-t border-[#ECEFF2] pt-5">
          <h3 className="text-xs font-semibold text-[#141921]">
            고위험 의존 관계 (Lv.3)
          </h3>
          <ul className="mt-2.5 space-y-2">
            {criticalDeps.map((edge) => {
              const from = graph.nodeMap[edge.startGid]?.name ?? edge.startGid;
              const to = graph.nodeMap[edge.endGid]?.name ?? edge.endGid;
              return (
                <li key={edge.id}>
                  <button
                    type="button"
                    onClick={() => onSelectEdge(edge.id)}
                    className="w-full rounded-md border border-[#ECEFF2] px-3 py-2 text-left transition-colors hover:border-[#FCA5A5] hover:bg-[#FEF2F2]/60"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs font-medium text-[#141921]">
                      <span>
                        {from} → {to}
                      </span>
                      <span className="font-mono text-[11px] text-[#B91C1C] tabular-nums">
                        Lv.{edge.level}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#52606D]">
                      {edge.factor}
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Target progress */}
        <div className="border-t border-[#ECEFF2] pt-5">
          <div className="flex items-baseline justify-between text-xs">
            <span className="font-medium text-[#141921]">파일럿 확장 목표</span>
            <span className="font-mono text-[#52606D] tabular-nums">
              {graph.nodes.length} / 40–55 노드
            </span>
          </div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#ECEFF2]">
            <div
              className="h-full bg-[#1D3557]"
              style={{ width: `${Math.min(100, (graph.nodes.length / 40) * 100)}%` }}
            />
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-[#6B7785]">
            현재는 구조 검증용 가상 예시 18개 노드(관계 37개)가 적재되어 있습니다.
          </p>
        </div>
      </div>
    </aside>
  );
}
