import type { OntologyGraph } from '../types/ontology';
import {
  CLASS_META,
  CLASS_ORDER,
  DEPENDENCY_FACTORS,
  DEPENDENCY_LEVELS,
  RELATION_META,
  RELATION_ORDER,
  SCHEMA_OVERVIEW,
} from '../utils/ontologyMeta';
import { ClassMarker } from './ClassMarker';

interface SchemaGuideViewProps {
  graph: OntologyGraph;
  onJumpToClass: (nodeClass: string) => void;
}

export function SchemaGuideView({ graph, onJumpToClass }: SchemaGuideViewProps) {
  return (
    <div className="mx-auto max-w-5xl space-y-12 py-4">
      {/* Editorial Intro */}
      <header className="border-b border-[#E2E6EA] pb-8">
        <p className="text-xs font-medium text-[#52606D]">
          기준 시점: {SCHEMA_OVERVIEW.baseline} · 파일럿 스키마 명세 · 목표 분량 {SCHEMA_OVERVIEW.targetRange}
        </p>
        <h1 className="mt-3 font-serif text-3xl font-semibold tracking-tight text-[#141921] sm:text-4xl [text-wrap:balance]">
          {SCHEMA_OVERVIEW.title}
        </h1>
        <p className="mt-4 max-w-3xl text-sm leading-relaxed text-[#334155]">
          {SCHEMA_OVERVIEW.disclaimer}
        </p>
      </header>

      {/* 1. Pilot 5 Classes */}
      <section>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-serif text-xl font-semibold text-[#141921]">
            01. 시트 구성 (파일럿 5개 클래스 + edge_all)
          </h2>
          <span className="font-mono text-xs text-[#52606D] tabular-nums">
            현재 적재: 노드 {graph.nodes.length}개 / 관계 {graph.edges.length}개
          </span>
        </div>

        <div className="mt-5 overflow-x-auto rounded-lg border border-[#E2E6EA] bg-white">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2E6EA] bg-[#FAFBFD] text-xs font-medium text-[#52606D]">
                <th className="px-4 py-3">클래스</th>
                <th className="px-3 py-3">ID 접두</th>
                <th className="px-4 py-3">설명</th>
                <th className="px-4 py-3 text-right">예시 노드 수</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECEFF2]">
              {CLASS_ORDER.map((cls) => {
                const meta = CLASS_META[cls];
                const count = graph.classCounts[cls];
                return (
                  <tr
                    key={cls}
                    className="cursor-pointer transition-colors hover:bg-[#F8FAFC]"
                    onClick={() => onJumpToClass(cls)}
                  >
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <ClassMarker nodeClass={cls} size={12} />
                        <span className="font-mono text-xs font-semibold text-[#141921]">
                          {cls}
                        </span>
                        <span className="text-xs text-[#6B7785]">{meta.labelKo}</span>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3.5 font-mono text-xs text-[#52606D]">
                      {meta.prefix}
                    </td>
                    <td className="px-4 py-3.5 text-sm text-[#334155]">
                      {meta.schemaNote}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right font-mono text-xs font-semibold text-[#141921] tabular-nums">
                      {count}개
                    </td>
                  </tr>
                );
              })}
              <tr className="bg-[#FAFBFD]/60">
                <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs font-semibold text-[#141921]">
                  edge_all
                </td>
                <td className="whitespace-nowrap px-3 py-3.5 font-mono text-xs text-[#6B7785]">
                  -
                </td>
                <td className="px-4 py-3.5 text-sm text-[#334155]">
                  모든 관계. A·D·E·H·I열만 입력하면 회색 칸과 cypher는 자동 생성되며, 근거는 관계 속성 evidence로 함께 적재됩니다.
                </td>
                <td className="whitespace-nowrap px-4 py-3.5 text-right font-mono text-xs font-semibold text-[#141921] tabular-nums">
                  {graph.edges.length}개
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* 2. 11 Relation Types */}
      <section>
        <h2 className="font-serif text-xl font-semibold text-[#141921]">
          02. 관계 유형 정의 (11종)
        </h2>
        <div className="mt-5 overflow-x-auto rounded-lg border border-[#E2E6EA] bg-white">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2E6EA] bg-[#FAFBFD] text-xs font-medium text-[#52606D]">
                <th className="px-4 py-3">관계 유형</th>
                <th className="px-3 py-3">방향</th>
                <th className="px-3 py-3">주요 속성</th>
                <th className="px-4 py-3">의미</th>
                <th className="px-3 py-3 text-right">건수</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECEFF2]">
              {RELATION_ORDER.map((relId) => {
                const meta = RELATION_META[relId];
                return (
                  <tr key={relId} className="hover:bg-[#F8FAFC]">
                    <td className="whitespace-nowrap px-4 py-3">
                      <span
                        className="font-mono text-xs font-semibold"
                        style={{ color: meta.color }}
                      >
                        {relId}
                      </span>
                      <div className="mt-0.5 text-[11px] text-[#6B7785]">{meta.labelKo}</div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 font-mono text-xs text-[#334155]">
                      {meta.direction}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 font-mono text-[11px] text-[#52606D]">
                      {meta.attributes}
                    </td>
                    <td className="px-4 py-3 text-xs leading-relaxed text-[#334155]">
                      {meta.description}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-right font-mono text-xs text-[#141921] tabular-nums">
                      {graph.relationCounts[relId]}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* 3. Dependency Levels & Factors */}
      <section className="grid gap-10 border-t border-[#E2E6EA] pt-10 md:grid-cols-2">
        <div>
          <h2 className="font-serif text-xl font-semibold text-[#141921]">
            03. 의존도 Level 판정 기준
          </h2>
          <p className="mt-1.5 text-xs text-[#52606D]">
            근거가 부족하면 level을 비우고 근거 열에 ‘미확인’으로 표기합니다.
          </p>
          <dl className="mt-4 divide-y divide-[#ECEFF2] rounded-lg border border-[#E2E6EA] bg-white">
            {DEPENDENCY_LEVELS.map((lv) => (
              <div key={lv.level} className="flex items-start gap-4 px-4 py-3.5">
                <dt
                  className="shrink-0 font-mono text-sm font-semibold tabular-nums"
                  style={{ color: lv.color }}
                >
                  {lv.shortLabel}
                </dt>
                <dd>
                  <div className="text-sm font-semibold text-[#141921]">{lv.label}</div>
                  <div className="mt-0.5 text-xs leading-relaxed text-[#52606D]">
                    {lv.criteria}
                  </div>
                </dd>
              </div>
            ))}
          </dl>
        </div>

        <div>
          <h2 className="font-serif text-xl font-semibold text-[#141921]">
            04. DEPENDS_ON 4대 요인
          </h2>
          <p className="mt-1.5 text-xs text-[#52606D]">
            기업 간 의존 관계를 판별할 때 factor 속성에 기록하는 기준 분류입니다.
          </p>
          <dl className="mt-4 divide-y divide-[#ECEFF2] rounded-lg border border-[#E2E6EA] bg-white">
            {DEPENDENCY_FACTORS.map((f) => (
              <div key={f.name} className="px-4 py-3.5">
                <dt className="text-sm font-semibold text-[#141921]">{f.name}</dt>
                <dd className="mt-0.5 text-xs leading-relaxed text-[#52606D]">{f.desc}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* 4. Input Rules & Load Sequence */}
      <section className="grid gap-10 border-t border-[#E2E6EA] pt-10 md:grid-cols-2">
        <div>
          <h2 className="font-serif text-xl font-semibold text-[#141921]">
            05. Neo4j 적재 순서
          </h2>
          <ol className="mt-4 space-y-3">
            {SCHEMA_OVERVIEW.loadSteps.map((s) => (
              <li
                key={s.step}
                className="rounded-lg border border-[#E2E6EA] bg-white p-4"
              >
                <div className="flex items-baseline gap-2.5">
                  <span className="font-mono text-xs font-semibold text-[#1D4ED8] tabular-nums">
                    {s.step}
                  </span>
                  <h3 className="text-sm font-semibold text-[#141921]">{s.title}</h3>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[#52606D]">
                  {s.detail}
                </p>
              </li>
            ))}
          </ol>
        </div>

        <div>
          <h2 className="font-serif text-xl font-semibold text-[#141921]">
            06. 입력 규칙 및 주의사항
          </h2>
          <ul className="mt-4 divide-y divide-[#ECEFF2] rounded-lg border border-[#E2E6EA] bg-white">
            {SCHEMA_OVERVIEW.inputRules.map((rule, i) => (
              <li
                key={i}
                className="flex items-start gap-3 px-4 py-3.5 text-xs leading-relaxed text-[#334155]"
              >
                <span className="font-mono text-[11px] text-[#6B7785] tabular-nums">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <span>{rule}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
