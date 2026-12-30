import { ArrowRight } from 'lucide-react';
import type { OntologyGraph } from '../types/ontology';
import {
  getCompetitionEdges,
  getDependencyEdges,
  getInfrastructureChain,
} from '../utils/ontologyData';
import { CLASS_META, getLevelMeta, RELATION_META } from '../utils/ontologyMeta';
import { ClassMarker } from './ClassMarker';

interface ExplorerInsightsProps {
  graph: OntologyGraph;
  onHighlightNode: (gid: string) => void;
  onHighlightEdge: (edgeId: string) => void;
}

export function ExplorerInsights({
  graph,
  onHighlightNode,
  onHighlightEdge,
}: ExplorerInsightsProps) {
  const deps = getDependencyEdges(graph);
  const compEdges = getCompetitionEdges(graph);
  const infraChain = getInfrastructureChain(graph, 'PR2');
  const openSubstitute = graph.edges.find(
    (e) => e.type === 'SUBSTITUTES' && e.startGid === 'R5',
  );

  return (
    <section
      aria-label="구조 분석 요약"
      className="mt-10 space-y-10 border-t border-[#E2E6EA] pt-10"
    >
      {/* 1. Infrastructure dependency chain */}
      <div>
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="font-serif text-lg font-semibold text-[#141921]">
              01. 단일 공급사 의존 사슬 (감마 코드 → 하드웨어)
            </h2>
            <p className="mt-1 text-sm text-[#52606D]">
              외부 API 호출 제품이 모델·연산 인프라·AI 가속기 하드웨어까지 이어지는 실행 경로입니다.
            </p>
          </div>
          {openSubstitute && (
            <button
              type="button"
              onClick={() => onHighlightEdge(openSubstitute.id)}
              className="text-xs font-medium text-[#1D4ED8] hover:underline"
            >
              대체 경로(오메가 공개 모델) 보기 →
            </button>
          )}
        </div>

        <div className="overflow-x-auto pb-2">
          <ol className="flex min-w-[780px] items-stretch gap-2">
            {infraChain.map((step, idx) => {
              const cls = CLASS_META[step.nodeClass];
              return (
                <li key={step.gid} className="flex flex-1 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onHighlightNode(step.gid)}
                    className="flex h-full w-full flex-col justify-between rounded-md border border-[#E2E6EA] bg-white p-3.5 text-left transition-colors hover:border-[#1D4ED8]"
                  >
                    <div className="flex items-center gap-1.5 text-[11px] text-[#6B7785]">
                      <ClassMarker nodeClass={step.nodeClass} size={10} />
                      <span className="font-mono">{step.gid}</span>
                      <span aria-hidden="true">·</span>
                      <span>{cls.labelKo}</span>
                    </div>
                    <div className="mt-2 text-sm font-semibold text-[#141921]">
                      {step.name}
                    </div>
                    <div className="mt-1 text-xs text-[#52606D]">{step.subLabel}</div>
                  </button>
                  {idx < infraChain.length - 1 && (
                    <div className="flex shrink-0 flex-col items-center px-1 text-[#6B7785]">
                      <ArrowRight className="h-4 w-4 text-[#9A5B13]" aria-hidden="true" />
                      <span className="mt-1 font-mono text-[9px] text-[#6B7785]">
                        {step.edgeTypeToNext}
                      </span>
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
        </div>
      </div>

      {/* 2. Two-column matrix: Company Dependencies & Substitutes/Complements */}
      <div className="grid gap-10 border-t border-[#E2E6EA] pt-10 lg:grid-cols-2">
        {/* Company DEPENDS_ON Matrix */}
        <div>
          <h2 className="font-serif text-lg font-semibold text-[#141921]">
            02. 기업 간 의존도 매트릭스 (DEPENDS_ON)
          </h2>
          <p className="mt-1 text-sm text-[#52606D]">
            행을 클릭하면 그래프에서 해당 기업 간 관계와 근거가 강조됩니다.
          </p>
          <div className="mt-4 overflow-x-auto rounded-lg border border-[#E2E6EA] bg-white">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#E2E6EA] bg-[#FAFBFD] text-xs font-medium text-[#52606D]">
                  <th className="px-4 py-2.5">출발 → 대상</th>
                  <th className="px-3 py-2.5">요인</th>
                  <th className="px-3 py-2.5 text-right">수준</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEFF2]">
                {deps.map((edge) => {
                  const from = graph.nodeMap[edge.startGid]?.name ?? edge.startGid;
                  const to = graph.nodeMap[edge.endGid]?.name ?? edge.endGid;
                  const lv = getLevelMeta(edge.level);
                  return (
                    <tr
                      key={edge.id}
                      className="cursor-pointer transition-colors hover:bg-[#F8FAFC]"
                      onClick={() => onHighlightEdge(edge.id)}
                    >
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          className="text-left font-medium text-[#141921] hover:text-[#1D4ED8]"
                          onClick={(e) => {
                            e.stopPropagation();
                            onHighlightEdge(edge.id);
                          }}
                        >
                          {from} → {to}
                        </button>
                        {edge.evidence && (
                          <div className="mt-0.5 text-xs text-[#6B7785]">
                            {edge.evidence}
                          </div>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-xs text-[#52606D]">
                        {edge.factor || '-'}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-right">
                        <span
                          className="font-mono text-xs font-semibold tabular-nums"
                          style={{ color: lv.color }}
                        >
                          {lv.shortLabel}
                        </span>
                        <div className="text-[10px] text-[#6B7785]">{lv.label}</div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Substitutes & Complements */}
        <div>
          <h2 className="font-serif text-lg font-semibold text-[#141921]">
            03. 대체·보완 관계 (SUBSTITUTES · COMPLEMENTS)
          </h2>
          <p className="mt-1 text-sm text-[#52606D]">
            동일 업무에서 경쟁하거나 함께 쓰이는 제품 및 교체 가능 자원을 정리했습니다.
          </p>
          <div className="mt-4 overflow-x-auto rounded-lg border border-[#E2E6EA] bg-white">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#E2E6EA] bg-[#FAFBFD] text-xs font-medium text-[#52606D]">
                  <th className="px-4 py-2.5">연결 쌍</th>
                  <th className="px-3 py-2.5">구분</th>
                  <th className="px-3 py-2.5 text-right">업무 / 전환 비용</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECEFF2]">
                {compEdges.map((edge) => {
                  const from = graph.nodeMap[edge.startGid]?.name ?? edge.startGid;
                  const to = graph.nodeMap[edge.endGid]?.name ?? edge.endGid;
                  const meta = RELATION_META[edge.type];
                  return (
                    <tr
                      key={edge.id}
                      className="cursor-pointer transition-colors hover:bg-[#F8FAFC]"
                      onClick={() => onHighlightEdge(edge.id)}
                    >
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          className="text-left font-medium text-[#141921] hover:text-[#1D4ED8]"
                          onClick={(e) => {
                            e.stopPropagation();
                            onHighlightEdge(edge.id);
                          }}
                        >
                          {from} ↔ {to}
                        </button>
                        {edge.evidence && (
                          <div className="mt-0.5 text-xs text-[#6B7785]">
                            {edge.evidence}
                          </div>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-xs font-medium" style={{ color: meta.color }}>
                        {meta.labelKo}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-right text-xs text-[#334155]">
                        {edge.task ?? (edge.switchCost ? `전환 비용: ${edge.switchCost}` : '-')}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}
