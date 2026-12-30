import { useEffect, useMemo, useState } from 'react';
import { RotateCcw, Search } from 'lucide-react';
import rawEcosystemData from './data/llmEcosystem.json';
import type {
  AppView,
  EdgeGroup,
  LayoutMode,
  Neo4jRawRecord,
  NodeClass,
  NodePosition,
} from './types/ontology';
import { computeLayout } from './utils/graphLayout';
import { filterGraph, parseNeo4jPaths } from './utils/ontologyData';
import {
  CLASS_META,
  CLASS_ORDER,
  EDGE_GROUP_OPTIONS,
  SCHEMA_OVERVIEW,
} from './utils/ontologyMeta';
import { CypherLabView } from './components/CypherLabView';
import { DataDirectoryView } from './components/DataDirectoryView';
import { ExplorerInsights } from './components/ExplorerInsights';
import { Header } from './components/Header';
import { InspectorPanel } from './components/InspectorPanel';
import { OntologyGraphCanvas } from './components/OntologyGraphCanvas';
import { SchemaGuideView } from './components/SchemaGuideView';

export default function App() {
  const graph = useMemo(
    () => parseNeo4jPaths(rawEcosystemData as Neo4jRawRecord[]),
    [],
  );

  const [activeView, setActiveView] = useState<AppView>('graph');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeClasses, setActiveClasses] = useState<NodeClass[]>([...CLASS_ORDER]);
  const [edgeGroup, setEdgeGroup] = useState<EdgeGroup>('all');
  const [layoutMode, setLayoutMode] = useState<LayoutMode>('layered');
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const [focusOneHop, setFocusOneHop] = useState(false);

  const [positions, setPositions] = useState<Record<string, NodePosition>>(() =>
    computeLayout(graph, 'layered'),
  );

  // Escape key clears selection
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedNodeId(null);
        setSelectedEdgeId(null);
        setFocusOneHop(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const { visibleNodes, visibleEdges } = useMemo(
    () =>
      filterGraph(graph, {
        query: searchQuery,
        activeClasses,
        edgeGroup,
        focusNodeId: selectedNodeId,
        focusOneHop,
      }),
    [graph, searchQuery, activeClasses, edgeGroup, selectedNodeId, focusOneHop],
  );

  const handleToggleClass = (cls: NodeClass) => {
    setActiveClasses((prev) => {
      if (prev.length === CLASS_ORDER.length) {
        return [cls];
      }
      if (prev.includes(cls)) {
        const next = prev.filter((c) => c !== cls);
        return next.length === 0 ? [...CLASS_ORDER] : next;
      }
      return [...prev, cls];
    });
  };

  const handleLayoutChange = (mode: LayoutMode) => {
    setLayoutMode(mode);
    setPositions(computeLayout(graph, mode, selectedNodeId));
  };

  const handleResetLayout = () => {
    setPositions(computeLayout(graph, layoutMode, selectedNodeId));
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setActiveClasses([...CLASS_ORDER]);
    setEdgeGroup('all');
    setFocusOneHop(false);
    setSelectedNodeId(null);
    setSelectedEdgeId(null);
  };

  const handleSelectNode = (gid: string | null) => {
    setSelectedNodeId(gid);
    if (gid) setSelectedEdgeId(null);
    if (!gid) setFocusOneHop(false);
  };

  const handleSelectEdge = (edgeId: string | null) => {
    setSelectedEdgeId(edgeId);
    if (edgeId) {
      setSelectedNodeId(null);
      setFocusOneHop(false);
    }
  };

  const handleMoveNode = (gid: string, pos: NodePosition) => {
    setPositions((prev) => ({ ...prev, [gid]: pos }));
  };

  const handleHighlightFromBelow = (kind: 'node' | 'edge', id: string) => {
    setActiveView('graph');
    setSearchQuery('');
    setActiveClasses([...CLASS_ORDER]);
    setEdgeGroup('all');
    setFocusOneHop(false);
    if (kind === 'node') {
      setSelectedNodeId(id);
      setSelectedEdgeId(null);
    } else {
      setSelectedEdgeId(id);
      setSelectedNodeId(null);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleJumpToClass = (cls: string) => {
    setActiveView('graph');
    setActiveClasses([cls as NodeClass]);
    setSearchQuery('');
    setEdgeGroup('all');
    setFocusOneHop(false);
    setSelectedNodeId(null);
    setSelectedEdgeId(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleExportJson = () => {
    const payload = {
      meta: {
        title: SCHEMA_OVERVIEW.title,
        baseline: SCHEMA_OVERVIEW.baseline,
        disclaimer: SCHEMA_OVERVIEW.disclaimer,
        nodeCount: graph.nodes.length,
        edgeCount: graph.edges.length,
      },
      nodes: graph.nodes.map(({ rawProperties }) => rawProperties),
      edges: graph.edges.map((e) => ({
        start: e.startGid,
        end: e.endGid,
        type: e.type,
        properties: e.rawProperties,
      })),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'llm_ecosystem_ontology.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const selectedNode = selectedNodeId ? graph.nodeMap[selectedNodeId] ?? null : null;
  const selectedEdge = selectedEdgeId ? graph.edgeMap[selectedEdgeId] ?? null : null;

  const hasActiveFilter =
    searchQuery.trim().length > 0 ||
    activeClasses.length < CLASS_ORDER.length ||
    edgeGroup !== 'all' ||
    focusOneHop;

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F8FA] text-[#141921]">
      <Header
        activeView={activeView}
        onSelectView={setActiveView}
        onExportJson={handleExportJson}
      />

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 pb-16 pt-4 sm:px-6 sm:pt-6">
        {activeView === 'graph' && (
          <div>
            {/* Editorial compact intro */}
            <section className="mb-4 flex flex-col justify-between gap-3 border-b border-[#E2E6EA] pb-4 lg:flex-row lg:items-end">
              <div className="max-w-3xl">
                <p className="text-xs text-[#52606D] tabular-nums">
                  가상 예시 데이터 · 기준 시점: {SCHEMA_OVERVIEW.baseline} · 노드 {graph.nodes.length}개 (목표 {SCHEMA_OVERVIEW.targetRange}) · 관계 {graph.edges.length}개
                </p>
                <h1 className="mt-1 font-serif text-2xl font-semibold tracking-tight text-[#141921] sm:text-[28px] [text-wrap:balance]">
                  범용 LLM 생태계 온톨로지 탐색기
                </h1>
                <p className="mt-1 text-sm leading-relaxed text-[#52606D]">
                  기업·자원·제품·기능·고객 문제 5개 클래스와 11개 관계 유형으로 구성한 Neo4j 파일럿 그래프입니다.
                  현재 포함된 기업·제품·자원은 구조 검증을 위한 가상 예시입니다.
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-4 text-xs text-[#52606D]">
                <button
                  type="button"
                  onClick={() => setActiveView('schema')}
                  className="font-medium text-[#1D4ED8] hover:underline"
                >
                  스키마·판정 기준 보기
                </button>
                <span aria-hidden="true" className="text-[#CBD2D9]">|</span>
                <button
                  type="button"
                  onClick={() => setActiveView('cypher')}
                  className="font-medium text-[#141921] hover:text-[#1D4ED8]"
                >
                  Cypher 질의 미리보기
                </button>
              </div>
            </section>

            {/* Interactive Graph Filter & Layout Toolbar */}
            <section
              aria-label="그래프 필터 및 보기 설정"
              className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between"
            >
              {/* Search + Class filters */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative w-full sm:w-56">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6B7785]"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="노드·ID 검색 (예: 알파, CO1)"
                    aria-label="노드 및 ID 검색"
                    className="w-full rounded-md border border-[#CBD2D9] bg-white py-1.5 pl-8 pr-3 text-xs text-[#141921] placeholder:text-[#6B7785] focus:border-[#1D4ED8] focus:outline-none focus:ring-1 focus:ring-[#1D4ED8]"
                  />
                </div>

                <div
                  role="group"
                  aria-label="클래스 필터"
                  className="thin-scroll flex max-w-full items-center gap-0.5 overflow-x-auto rounded-md border border-[#E2E6EA] bg-[#EEF1F5] p-0.5"
                >
                  <button
                    type="button"
                    aria-pressed={activeClasses.length === CLASS_ORDER.length}
                    onClick={() => setActiveClasses([...CLASS_ORDER])}
                    className={`shrink-0 whitespace-nowrap rounded px-2 py-1 text-[11px] font-medium transition-colors tabular-nums sm:px-2.5 sm:text-xs ${
                      activeClasses.length === CLASS_ORDER.length
                        ? 'bg-white text-[#141921] shadow-xs'
                        : 'text-[#52606D] hover:text-[#141921]'
                    }`}
                  >
                    전체 {graph.nodes.length}
                  </button>
                  {CLASS_ORDER.map((cls) => {
                    const meta = CLASS_META[cls];
                    const isActive =
                      activeClasses.length < CLASS_ORDER.length && activeClasses.includes(cls);
                    return (
                      <button
                        key={cls}
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => handleToggleClass(cls)}
                        className={`shrink-0 whitespace-nowrap rounded px-2 py-1 text-[11px] font-medium transition-colors tabular-nums sm:px-2.5 sm:text-xs ${
                          isActive
                            ? 'bg-white text-[#141921] shadow-xs'
                            : 'text-[#52606D] hover:text-[#141921]'
                        }`}
                      >
                        {meta.labelKo} {graph.classCounts[cls]}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Relationship group + layout mode + reset */}
              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label="관계 그룹 필터"
                  value={edgeGroup}
                  onChange={(e) => setEdgeGroup(e.target.value as EdgeGroup)}
                  className="rounded-md border border-[#CBD2D9] bg-white px-2.5 py-1.5 text-xs text-[#141921] focus:border-[#1D4ED8] focus:outline-none focus:ring-1 focus:ring-[#1D4ED8]"
                >
                  {EDGE_GROUP_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.label}
                    </option>
                  ))}
                </select>

                <div
                  role="group"
                  aria-label="레이아웃 방식"
                  className="inline-flex rounded-md border border-[#E2E6EA] bg-[#EEF1F5] p-0.5"
                >
                  <button
                    type="button"
                    aria-pressed={layoutMode === 'layered'}
                    onClick={() => handleLayoutChange('layered')}
                    className={`whitespace-nowrap rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                      layoutMode === 'layered'
                        ? 'bg-white text-[#141921] shadow-xs'
                        : 'text-[#52606D] hover:text-[#141921]'
                    }`}
                  >
                    계층 구조
                  </button>
                  <button
                    type="button"
                    aria-pressed={layoutMode === 'radial'}
                    onClick={() => handleLayoutChange('radial')}
                    className={`whitespace-nowrap rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                      layoutMode === 'radial'
                        ? 'bg-white text-[#141921] shadow-xs'
                        : 'text-[#52606D] hover:text-[#141921]'
                    }`}
                  >
                    방사형
                  </button>
                </div>

                {hasActiveFilter && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="inline-flex items-center gap-1 whitespace-nowrap rounded-md border border-[#CBD2D9] bg-white px-2.5 py-1.5 text-xs font-medium text-[#334155] transition-colors hover:bg-[#F1F5F9]"
                  >
                    <RotateCcw className="h-3 w-3" aria-hidden="true" />
                    <span>초기화</span>
                  </button>
                )}
              </div>
            </section>

            {/* Primary Graph + Inspector Split */}
            <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
              <OntologyGraphCanvas
                graph={graph}
                visibleNodes={visibleNodes}
                visibleEdges={visibleEdges}
                positions={positions}
                layoutMode={layoutMode}
                edgeGroup={edgeGroup}
                selectedNodeId={selectedNodeId}
                selectedEdgeId={selectedEdgeId}
                onSelectNode={handleSelectNode}
                onSelectEdge={handleSelectEdge}
                onMoveNode={handleMoveNode}
                onResetLayout={handleResetLayout}
                onResetFilters={handleResetFilters}
              />

              <InspectorPanel
                graph={graph}
                selectedNode={selectedNode}
                selectedEdge={selectedEdge}
                focusOneHop={focusOneHop}
                onToggleFocusOneHop={() => setFocusOneHop((v) => !v)}
                onSelectNode={handleSelectNode}
                onSelectEdge={handleSelectEdge}
              />
            </div>

            {/* Analytical Tables & Dependency Chain below fold */}
            <ExplorerInsights
              graph={graph}
              onHighlightNode={(gid) => handleHighlightFromBelow('node', gid)}
              onHighlightEdge={(edgeId) => handleHighlightFromBelow('edge', edgeId)}
            />
          </div>
        )}

        {activeView === 'schema' && (
          <SchemaGuideView graph={graph} onJumpToClass={handleJumpToClass} />
        )}

        {activeView === 'directory' && (
          <DataDirectoryView
            graph={graph}
            onSelectNodeInGraph={(gid) => handleHighlightFromBelow('node', gid)}
            onSelectEdgeInGraph={(edgeId) => handleHighlightFromBelow('edge', edgeId)}
          />
        )}

        {activeView === 'cypher' && <CypherLabView graph={graph} />}
      </main>

      <footer className="border-t border-[#E2E6EA] bg-white">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 px-4 py-5 text-xs text-[#6B7785] sm:px-6">
          <span>
            범용 LLM 생태계 온톨로지 · 기준 시점 {SCHEMA_OVERVIEW.baseline} · 가상 예시 데이터
          </span>
          <span>
            실제 기업 적용 시 공식 문서·요금표·이용약관·공시 및 확인일 기록 필수
          </span>
        </div>
      </footer>
    </div>
  );
}
