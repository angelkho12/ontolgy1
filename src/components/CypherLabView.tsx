import { useMemo, useState } from 'react';
import { Check, Copy, Play } from 'lucide-react';
import type { OntologyGraph, QueryPreviewResult } from '../types/ontology';
import {
  CYPHER_QUERY_TEMPLATES,
  generateEdgeCypher,
  generateNodeCypher,
  runQueryPreview,
} from '../utils/cypher';

interface CypherLabViewProps {
  graph: OntologyGraph;
}

export function CypherLabView({ graph }: CypherLabViewProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [previewMap, setPreviewMap] = useState<Record<string, QueryPreviewResult>>({
    'high-risk-deps': runQueryPreview(graph, 'high-risk-deps'),
  });
  const [scriptTab, setScriptTab] = useState<'nodes' | 'edges'>('nodes');

  const nodeScript = useMemo(
    () => graph.nodes.map((n) => generateNodeCypher(n)).join('\n'),
    [graph.nodes],
  );
  const edgeScript = useMemo(
    () => graph.edges.map((e) => generateEdgeCypher(e)).join('\n'),
    [graph.edges],
  );

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Fallback for restricted clipboard contexts
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopiedId(id);
    window.setTimeout(() => {
      setCopiedId((current) => (current === id ? null : current));
    }, 1800);
  };

  const handlePreview = (queryId: string) => {
    setPreviewMap((prev) => ({
      ...prev,
      [queryId]: runQueryPreview(graph, queryId),
    }));
  };

  return (
    <div className="mx-auto max-w-5xl space-y-12 py-4">
      <header className="border-b border-[#E2E6EA] pb-6">
        <h1 className="font-serif text-2xl font-semibold text-[#141921] sm:text-3xl">
          Cypher 질의 및 Neo4j 적재 스크립트
        </h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#52606D]">
          첨부된 JSON 그래프에서 자동 생성한 Neo4j 적재 구문과 분석 질의 템플릿입니다.
          각 질의의 ‘결과 미리보기’를 누르면 현재 웹페이지의 그래프 데이터에서 즉시 결과를 계산해 보여줍니다.
        </p>
      </header>

      {/* Analytical query templates */}
      <section className="space-y-6">
        <h2 className="font-serif text-xl font-semibold text-[#141921]">
          01. 분석용 Cypher 질의 템플릿 (5종)
        </h2>

        <div className="space-y-6">
          {CYPHER_QUERY_TEMPLATES.map((tpl) => {
            const preview = previewMap[tpl.id];
            const isCopied = copiedId === tpl.id;
            return (
              <article
                key={tpl.id}
                className="overflow-hidden rounded-lg border border-[#E2E6EA] bg-white"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#ECEFF2] px-5 py-4">
                  <div className="min-w-0">
                    <p className="text-[11px] font-medium text-[#6B7785]">{tpl.category}</p>
                    <h3 className="mt-0.5 text-base font-semibold text-[#141921]">
                      {tpl.title}
                    </h3>
                    <p className="mt-1 text-xs text-[#52606D]">{tpl.description}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handlePreview(tpl.id)}
                      className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md bg-[#1D4ED8] px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#1E40AF]"
                    >
                      <Play className="h-3 w-3" aria-hidden="true" />
                      <span>결과 미리보기</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopy(tpl.id, tpl.cypher)}
                      className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-[#CBD2D9] bg-white px-3 py-1.5 text-xs font-medium text-[#141921] transition-colors hover:bg-[#F4F6F8]"
                    >
                      {isCopied ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-[#15803D]" aria-hidden="true" />
                          <span>복사됨</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>복사</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <pre className="thin-scroll overflow-x-auto bg-[#F8FAFC] px-5 py-3.5 font-mono text-xs leading-relaxed text-[#1E293B]">
                  <code>{tpl.cypher}</code>
                </pre>

                {preview && (
                  <div className="border-t border-[#ECEFF2] bg-white px-5 py-4">
                    <p className="mb-2.5 text-xs font-medium text-[#334155]">
                      미리보기 결과 · {preview.summary}
                    </p>
                    <div className="overflow-x-auto rounded border border-[#ECEFF2]">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-[#ECEFF2] bg-[#FAFBFD] font-medium text-[#52606D]">
                            {preview.columns.map((col) => (
                              <th key={col} className="whitespace-nowrap px-3 py-2">
                                {col}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#F1F5F9]">
                          {preview.rows.map((row, rIdx) => (
                            <tr key={rIdx}>
                              {row.map((cell, cIdx) => (
                                <td
                                  key={cIdx}
                                  className="px-3 py-2 text-[#141921] tabular-nums"
                                >
                                  {cell}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </section>

      {/* Full Neo4j Load Scripts */}
      <section className="space-y-4 border-t border-[#E2E6EA] pt-10">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-xl font-semibold text-[#141921]">
              02. Neo4j 적재용 Cypher 전체 스크립트
            </h2>
            <p className="mt-1 text-xs text-[#52606D]">
              적재 순서: ① 노드 구문({graph.nodes.length}줄) 실행 → ② 관계 구문({graph.edges.length}줄) 실행
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-md border border-[#E2E6EA] bg-[#F1F5F9] p-0.5">
              <button
                type="button"
                onClick={() => setScriptTab('nodes')}
                className={`whitespace-nowrap rounded px-3 py-1.5 text-xs font-medium tabular-nums ${
                  scriptTab === 'nodes' ? 'bg-white text-[#141921] shadow-xs' : 'text-[#52606D]'
                }`}
              >
                노드 ({graph.nodes.length})
              </button>
              <button
                type="button"
                onClick={() => setScriptTab('edges')}
                className={`whitespace-nowrap rounded px-3 py-1.5 text-xs font-medium tabular-nums ${
                  scriptTab === 'edges' ? 'bg-white text-[#141921] shadow-xs' : 'text-[#52606D]'
                }`}
              >
                관계 ({graph.edges.length})
              </button>
            </div>
            <button
              type="button"
              onClick={() =>
                handleCopy(
                  `script-${scriptTab}`,
                  scriptTab === 'nodes' ? nodeScript : edgeScript,
                )
              }
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border border-[#CBD2D9] bg-white px-3 py-1.5 text-xs font-medium text-[#141921] hover:bg-[#F4F6F8]"
            >
              {copiedId === `script-${scriptTab}` ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#15803D]" />
                  <span>복사됨</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>전체 복사</span>
                </>
              )}
            </button>
          </div>
        </div>

        <pre className="thin-scroll max-h-[380px] overflow-auto rounded-lg border border-[#E2E6EA] bg-[#141921] p-5 font-mono text-[11.5px] leading-relaxed text-[#E2E8F0]">
          <code>{scriptTab === 'nodes' ? nodeScript : edgeScript}</code>
        </pre>
      </section>
    </div>
  );
}
