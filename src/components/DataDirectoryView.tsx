import { useMemo, useState } from 'react';
import { ArrowUpDown, Download, Search } from 'lucide-react';
import type { NodeClass, OntologyGraph, RelationType } from '../types/ontology';
import { edgesToCsv, nodesToCsv } from '../utils/cypher';
import {
  CLASS_META,
  CLASS_ORDER,
  getLevelMeta,
  RELATION_META,
  RELATION_ORDER,
} from '../utils/ontologyMeta';
import { ClassMarker } from './ClassMarker';

interface DataDirectoryViewProps {
  graph: OntologyGraph;
  onSelectNodeInGraph: (gid: string) => void;
  onSelectEdgeInGraph: (edgeId: string) => void;
}

type DirectoryTab = 'nodes' | 'edges';
type NodeSortKey = 'gid' | 'name' | 'class' | 'degree';

function downloadText(filename: string, content: string, mime = 'text/csv;charset=utf-8;') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function DataDirectoryView({
  graph,
  onSelectNodeInGraph,
  onSelectEdgeInGraph,
}: DataDirectoryViewProps) {
  const [tab, setTab] = useState<DirectoryTab>('nodes');
  const [query, setQuery] = useState('');
  const [classFilter, setClassFilter] = useState<NodeClass | 'all'>('all');
  const [relFilter, setRelFilter] = useState<RelationType | 'all'>('all');
  const [sortKey, setSortKey] = useState<NodeSortKey>('gid');
  const [sortAsc, setSortAsc] = useState(true);

  const filteredNodes = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = graph.nodes.filter((n) => {
      if (classFilter !== 'all' && n.nodeClass !== classFilter) return false;
      if (!q) return true;
      return [n.gid, n.name, n.desc, n.role ?? '', n.type ?? '', n.customers ?? '', n.access ?? '']
        .join(' ')
        .toLowerCase()
        .includes(q);
    });

    return [...list].sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'name') cmp = a.name.localeCompare(b.name, 'ko');
      else if (sortKey === 'class') cmp = a.nodeClass.localeCompare(b.nodeClass);
      else if (sortKey === 'degree') {
        cmp = (graph.degreeMap[a.gid]?.total ?? 0) - (graph.degreeMap[b.gid]?.total ?? 0);
      } else {
        cmp = a.gid.localeCompare(b.gid, undefined, { numeric: true });
      }
      return sortAsc ? cmp : -cmp;
    });
  }, [graph, query, classFilter, sortKey, sortAsc]);

  const filteredEdges = useMemo(() => {
    const q = query.trim().toLowerCase();
    return graph.edges.filter((e) => {
      if (relFilter !== 'all' && e.type !== relFilter) return false;
      if (!q) return true;
      const startName = graph.nodeMap[e.startGid]?.name ?? '';
      const endName = graph.nodeMap[e.endGid]?.name ?? '';
      return [
        e.startGid,
        startName,
        e.endGid,
        endName,
        e.type,
        e.evidence,
        e.factor ?? '',
        e.task ?? '',
        e.role ?? '',
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [graph, query, relFilter]);

  const toggleSort = (key: NodeSortKey) => {
    if (sortKey === key) setSortAsc((v) => !v);
    else {
      setSortKey(key);
      setSortAsc(key !== 'degree');
    }
  };

  const handleDownloadCsv = () => {
    if (tab === 'nodes') {
      downloadText('llm_ontology_nodes.csv', nodesToCsv(filteredNodes, graph.degreeMap));
    } else {
      downloadText('llm_ontology_edges.csv', edgesToCsv(filteredEdges, graph.nodeMap));
    }
  };

  return (
    <div className="space-y-6 py-4">
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E2E6EA] pb-6">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-[#141921] sm:text-3xl">
            데이터 디렉토리
          </h1>
          <p className="mt-1.5 text-sm text-[#52606D]">
            적재된 노드 {graph.nodes.length}개와 관계 {graph.edges.length}개를 검색·정렬하고 항목을 클릭해 그래프 위치로 이동할 수 있습니다.
          </p>
        </div>
        <button
          type="button"
          onClick={handleDownloadCsv}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-[#CBD2D9] bg-white px-3.5 py-2 text-xs font-medium text-[#141921] transition-colors hover:bg-[#F4F6F8]"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{tab === 'nodes' ? '노드 CSV 다운로드' : '관계 CSV 다운로드'}</span>
        </button>
      </header>

      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="데이터 종류"
          className="inline-flex items-center rounded-md border border-[#E2E6EA] bg-[#F1F5F9] p-0.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'nodes'}
            onClick={() => setTab('nodes')}
            className={`whitespace-nowrap rounded px-3.5 py-1.5 text-xs font-medium transition-colors tabular-nums ${
              tab === 'nodes'
                ? 'bg-white text-[#141921] shadow-xs'
                : 'text-[#52606D] hover:text-[#141921]'
            }`}
          >
            노드 목록 ({graph.nodes.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'edges'}
            onClick={() => setTab('edges')}
            className={`whitespace-nowrap rounded px-3.5 py-1.5 text-xs font-medium transition-colors tabular-nums ${
              tab === 'edges'
                ? 'bg-white text-[#141921] shadow-xs'
                : 'text-[#52606D] hover:text-[#141921]'
            }`}
          >
            관계 목록 ({graph.edges.length})
          </button>
        </div>

        <div className="flex flex-1 flex-wrap items-center justify-end gap-2">
          <div className="relative min-w-[200px] flex-1 sm:max-w-[280px]">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#6B7785]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={tab === 'nodes' ? 'ID, 이름, 설명 검색...' : '노드, 관계, 근거 검색...'}
              aria-label="데이터 검색"
              className="w-full rounded-md border border-[#CBD2D9] bg-white py-1.5 pl-8 pr-3 text-xs text-[#141921] placeholder:text-[#6B7785] focus:border-[#1D4ED8] focus:outline-none focus:ring-1 focus:ring-[#1D4ED8]"
            />
          </div>

          {tab === 'nodes' ? (
            <select
              aria-label="클래스 필터"
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value as NodeClass | 'all')}
              className="rounded-md border border-[#CBD2D9] bg-white px-3 py-1.5 text-xs text-[#141921] focus:border-[#1D4ED8] focus:outline-none focus:ring-1 focus:ring-[#1D4ED8]"
            >
              <option value="all">전체 클래스</option>
              {CLASS_ORDER.map((c) => (
                <option key={c} value={c}>
                  {CLASS_META[c].labelKo} ({graph.classCounts[c]})
                </option>
              ))}
            </select>
          ) : (
            <select
              aria-label="관계 유형 필터"
              value={relFilter}
              onChange={(e) => setRelFilter(e.target.value as RelationType | 'all')}
              className="rounded-md border border-[#CBD2D9] bg-white px-3 py-1.5 text-xs text-[#141921] focus:border-[#1D4ED8] focus:outline-none focus:ring-1 focus:ring-[#1D4ED8]"
            >
              <option value="all">전체 관계 유형</option>
              {RELATION_ORDER.map((r) => (
                <option key={r} value={r}>
                  {r} ({graph.relationCounts[r]})
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-lg border border-[#E2E6EA] bg-white">
        {tab === 'nodes' ? (
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2E6EA] bg-[#FAFBFD] text-xs font-medium text-[#52606D]">
                <th className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => toggleSort('gid')}
                    className="inline-flex items-center gap-1 hover:text-[#141921]"
                  >
                    ID <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-4 py-3">
                  <button
                    type="button"
                    onClick={() => toggleSort('name')}
                    className="inline-flex items-center gap-1 hover:text-[#141921]"
                  >
                    이름 <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-3 py-3">
                  <button
                    type="button"
                    onClick={() => toggleSort('class')}
                    className="inline-flex items-center gap-1 hover:text-[#141921]"
                  >
                    클래스 <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-3 py-3">세부 속성</th>
                <th className="px-4 py-3">설명</th>
                <th className="px-4 py-3 text-right">
                  <button
                    type="button"
                    onClick={() => toggleSort('degree')}
                    className="inline-flex items-center gap-1 hover:text-[#141921]"
                  >
                    연결 수 <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECEFF2]">
              {filteredNodes.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-sm text-[#6B7785]">
                    일치하는 노드가 없습니다.
                  </td>
                </tr>
              ) : (
                filteredNodes.map((n) => {
                  const meta = CLASS_META[n.nodeClass];
                  const deg = graph.degreeMap[n.gid]?.total ?? 0;
                  const subAttr = n.role || n.type || n.customers || n.access || '-';
                  return (
                    <tr
                      key={n.gid}
                      onClick={() => onSelectNodeInGraph(n.gid)}
                      className="cursor-pointer transition-colors hover:bg-[#F8FAFC]"
                    >
                      <td className="whitespace-nowrap px-4 py-3 font-mono text-xs font-semibold text-[#141921]">
                        {n.gid}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectNodeInGraph(n.gid);
                          }}
                          className="font-medium text-[#141921] hover:text-[#1D4ED8]"
                        >
                          {n.name}
                        </button>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3">
                        <span className="inline-flex items-center gap-1.5 text-xs text-[#334155]">
                          <ClassMarker nodeClass={n.nodeClass} size={10} />
                          {meta.labelKo}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 text-xs text-[#52606D]">
                        {subAttr}
                      </td>
                      <td className="max-w-md px-4 py-3 text-xs leading-relaxed text-[#52606D]">
                        {n.desc || '-'}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-mono text-xs text-[#141921] tabular-nums">
                        {deg}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        ) : (
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#E2E6EA] bg-[#FAFBFD] text-xs font-medium text-[#52606D]">
                <th className="px-4 py-3">출발</th>
                <th className="px-3 py-3">관계 유형</th>
                <th className="px-4 py-3">도착</th>
                <th className="px-3 py-3">주요 속성</th>
                <th className="px-4 py-3">근거 (evidence)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECEFF2]">
              {filteredEdges.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-sm text-[#6B7785]">
                    일치하는 관계가 없습니다.
                  </td>
                </tr>
              ) : (
                filteredEdges.map((e) => {
                  const startNode = graph.nodeMap[e.startGid];
                  const endNode = graph.nodeMap[e.endGid];
                  const meta = RELATION_META[e.type];
                  const details = [
                    e.level !== undefined ? `Lv.${e.level} (${getLevelMeta(e.level).label})` : '',
                    e.factor ?? '',
                    e.role ? `역할: ${e.role}` : '',
                    e.sets ? `통제: ${e.sets}` : '',
                    e.task ? `업무: ${e.task}` : '',
                    e.forCapability ? `기능: ${e.forCapability}` : '',
                    e.switchCost ? `전환비용: ${e.switchCost}` : '',
                  ]
                    .filter(Boolean)
                    .join(' · ');

                  return (
                    <tr
                      key={e.id}
                      onClick={() => onSelectEdgeInGraph(e.id)}
                      className="cursor-pointer transition-colors hover:bg-[#F8FAFC]"
                    >
                      <td className="whitespace-nowrap px-4 py-3">
                        <span className="font-mono text-[11px] text-[#6B7785]">{e.startGid}</span>{' '}
                        <span className="font-medium text-[#141921]">
                          {startNode?.name ?? e.startGid}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3">
                        <span
                          className="font-mono text-xs font-semibold"
                          style={{ color: meta.color }}
                        >
                          {e.type}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <span className="font-mono text-[11px] text-[#6B7785]">{e.endGid}</span>{' '}
                        <span className="font-medium text-[#141921]">
                          {endNode?.name ?? e.endGid}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-xs text-[#334155]">{details || '-'}</td>
                      <td className="px-4 py-3 text-xs text-[#52606D]">{e.evidence || '-'}</td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        )}
      </div>

      <p className="text-right font-mono text-[11px] text-[#6B7785] tabular-nums">
        표시 중: {tab === 'nodes' ? `${filteredNodes.length}개 노드` : `${filteredEdges.length}개 관계`}
      </p>
    </div>
  );
}
