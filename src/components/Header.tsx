import { Download } from 'lucide-react';
import type { AppView } from '../types/ontology';

interface HeaderProps {
  activeView: AppView;
  onSelectView: (view: AppView) => void;
  onExportJson: () => void;
}

const NAV_ITEMS: { id: AppView; label: string }[] = [
  { id: 'graph', label: '그래프 탐색' },
  { id: 'schema', label: '스키마 안내' },
  { id: 'directory', label: '데이터 디렉토리' },
  { id: 'cypher', label: 'Cypher 질의' },
];

export function Header({ activeView, onSelectView, onExportJson }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-[#E2E6EA] bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-4 px-4 sm:h-16 sm:gap-8 sm:px-6">
        {/* Zone 1: Single-line Wordmark */}
        <button
          type="button"
          onClick={() => onSelectView('graph')}
          className="shrink-0 whitespace-nowrap text-left font-serif text-base font-semibold tracking-tight text-[#141921] transition-colors hover:text-[#1D4ED8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2 sm:text-lg"
        >
          LLM 생태계 온톨로지
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav
          aria-label="주요 메뉴"
          className="hidden items-center gap-6 md:flex lg:gap-8"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onSelectView(item.id)}
                className={`relative shrink-0 whitespace-nowrap py-5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2 ${
                  isActive
                    ? 'text-[#141921]'
                    : 'text-[#52606D] hover:text-[#141921]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-[2px] bg-[#1D4ED8]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <button
          type="button"
          onClick={onExportJson}
          className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md bg-[#141921] px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-[#1D4ED8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2 sm:px-4"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          <span>JSON 내보내기</span>
        </button>
      </div>

      {/* Compact mobile navigation row */}
      <nav
        aria-label="모바일 메뉴"
        className="thin-scroll flex items-center gap-1 overflow-x-auto border-t border-[#ECEFF2] px-3 md:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-current={isActive ? 'page' : undefined}
              onClick={() => onSelectView(item.id)}
              className={`relative shrink-0 whitespace-nowrap px-3 py-2.5 text-xs font-medium transition-colors ${
                isActive ? 'text-[#1D4ED8]' : 'text-[#52606D]'
              }`}
            >
              {item.label}
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-2 bottom-0 h-[2px] bg-[#1D4ED8]"
                />
              )}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
