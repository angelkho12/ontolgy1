import type { EdgeGroup, NodeClass, RelationType } from '../types/ontology';

export interface ClassMeta {
  id: NodeClass;
  labelKo: string;
  prefix: string;
  shortDesc: string;
  schemaNote: string;
  color: string;
  softBg: string;
  border: string;
  shape: 'rect' | 'rounded' | 'diamond' | 'circle' | 'pill';
  tier: number;
}

export const CLASS_ORDER: NodeClass[] = [
  'Company',
  'Resource',
  'Product',
  'Capability',
  'CustomerProblem',
];

export const CLASS_META: Record<NodeClass, ClassMeta> = {
  Company: {
    id: 'Company',
    labelKo: '기업',
    prefix: 'CO',
    shortDesc: '생태계 참여 주체',
    schemaNote:
      '한 번만 등록하고 모델 공급사·제품 운영사 같은 역할은 관계의 role 속성으로 구분',
    color: '#1D3557',
    softBg: '#EEF2F7',
    border: '#B8C7DC',
    shape: 'rect',
    tier: 0,
  },
  Resource: {
    id: 'Resource',
    labelKo: '자원',
    prefix: 'R',
    shortDesc: '모델·API·인프라·하드웨어',
    schemaNote:
      '자원(모델·API·연산 인프라·하드웨어). 모델은 자원의 하위 유형으로 관리',
    color: '#9A5B13',
    softBg: '#FAF3E8',
    border: '#DFC5A0',
    shape: 'diamond',
    tier: 1,
  },
  Product: {
    id: 'Product',
    labelKo: '제품',
    prefix: 'PR',
    shortDesc: '대화형 비서·코딩 도구 등',
    schemaNote: '최종 사용자가 직접 접하는 제품(대화형 비서, 코딩 도구 등)',
    color: '#0F766E',
    softBg: '#ECF7F6',
    border: '#A7D7D2',
    shape: 'rounded',
    tier: 2,
  },
  Capability: {
    id: 'Capability',
    labelKo: '기능',
    prefix: 'CA',
    shortDesc: '코드 생성·문서 검색 등',
    schemaNote: '제품과 자원이 제공하는 구체적 기능 단위(코드 생성, 문서 검색 등)',
    color: '#4338CA',
    softBg: '#EEF0FB',
    border: '#BFC5ED',
    shape: 'circle',
    tier: 3,
  },
  CustomerProblem: {
    id: 'CustomerProblem',
    labelKo: '고객 문제',
    prefix: 'CP',
    shortDesc: '해결 대상 업무 과제',
    schemaNote:
      '고객 문제. 고객군은 속성(customers)으로 두고, 이해관계자·시장 클래스는 다음 단계로 미룸',
    color: '#881337',
    softBg: '#F9EEF2',
    border: '#DFB6C4',
    shape: 'pill',
    tier: 4,
  },
};

export interface RelationMeta {
  id: RelationType;
  labelKo: string;
  direction: string;
  group: Exclude<EdgeGroup, 'all'>;
  attributes: string;
  description: string;
  color: string;
  dashed?: boolean;
}

export const RELATION_ORDER: RelationType[] = [
  'OFFERS',
  'CONTROLS',
  'USES_RESOURCE',
  'ENABLES',
  'GIVES_ACCESS_TO',
  'RUNS_ON',
  'PROVIDES',
  'SOLVES',
  'SUBSTITUTES',
  'COMPLEMENTS',
  'DEPENDS_ON',
];

export const RELATION_META: Record<RelationType, RelationMeta> = {
  OFFERS: {
    id: 'OFFERS',
    labelKo: '제품 제공',
    direction: 'Company → Product',
    group: 'value',
    attributes: 'role, evidence',
    description: '기업이 최종 사용자 제품을 운영·제공하는 관계',
    color: '#0F766E',
  },
  CONTROLS: {
    id: 'CONTROLS',
    labelKo: '자원 통제',
    direction: 'Company → Resource',
    group: 'control',
    attributes: 'role, sets, evidence',
    description: '기업이 모델·API·인프라·하드웨어와 가격·접근 조건을 통제하는 관계',
    color: '#9A5B13',
  },
  USES_RESOURCE: {
    id: 'USES_RESOURCE',
    labelKo: '자원 활용',
    direction: 'Product → Resource',
    group: 'control',
    attributes: 'for_capability, evidence',
    description: '제품이 특정 기능 구현을 위해 API나 모델 자원을 호출·사용하는 관계',
    color: '#B45309',
  },
  ENABLES: {
    id: 'ENABLES',
    labelKo: '기능 가능화',
    direction: 'Resource → Capability',
    group: 'control',
    attributes: 'evidence',
    description: '자원이 기술적으로 가능하게 만드는 기능 단위',
    color: '#6366F1',
  },
  GIVES_ACCESS_TO: {
    id: 'GIVES_ACCESS_TO',
    labelKo: '모델 접근 경로',
    direction: 'API → 모델',
    group: 'dependency',
    attributes: 'evidence',
    description: 'API가 비공개 모델에 접근하는 통로 역할을 하는 의존 사슬',
    color: '#C2410C',
  },
  RUNS_ON: {
    id: 'RUNS_ON',
    labelKo: '기반 실행',
    direction: '모델 → 연산 → 하드웨어',
    group: 'dependency',
    attributes: 'evidence',
    description: '모델이 연산 인프라 위에서, 연산 인프라가 하드웨어 위에서 구동되는 사슬',
    color: '#EA580C',
  },
  PROVIDES: {
    id: 'PROVIDES',
    labelKo: '기능 제공',
    direction: 'Product → Capability',
    group: 'value',
    attributes: 'evidence',
    description: '제품이 사용자에게 직접 제공하는 기능',
    color: '#4338CA',
  },
  SOLVES: {
    id: 'SOLVES',
    labelKo: '문제 해결',
    direction: 'Capability → CustomerProblem',
    group: 'value',
    attributes: 'evidence',
    description: '기능이 고객의 구체적 업무 문제를 해결하는 연결',
    color: '#881337',
  },
  SUBSTITUTES: {
    id: 'SUBSTITUTES',
    labelKo: '대체 관계',
    direction: 'Product ↔ Product / Resource → Resource',
    group: 'competition',
    attributes: 'task, switch_cost, evidence',
    description: '동일 업무에서 대체 가능(제품)하거나 교체 비용(switch_cost)이 수반되는 대체 자원',
    color: '#BE123C',
    dashed: true,
  },
  COMPLEMENTS: {
    id: 'COMPLEMENTS',
    labelKo: '보완 관계',
    direction: 'Product ↔ Product',
    group: 'competition',
    attributes: 'task, evidence',
    description: '동일 업무 흐름에서 함께 쓰일 때 효용이 커지는 보완 관계',
    color: '#0369A1',
    dashed: true,
  },
  DEPENDS_ON: {
    id: 'DEPENDS_ON',
    labelKo: '기업 의존',
    direction: 'Company → Company',
    group: 'dependency',
    attributes: 'factor, level (0~3), evidence',
    description: '인프라·기술, 데이터·표준, 유통·생태계, 전환 비용 관점의 기업 간 의존도',
    color: '#B91C1C',
  },
};

export const EDGE_GROUP_OPTIONS: { id: EdgeGroup; label: string; desc: string }[] = [
  { id: 'all', label: '전체 관계', desc: '11개 관계 유형 모두 표시' },
  {
    id: 'dependency',
    label: '의존 사슬',
    desc: 'DEPENDS_ON · RUNS_ON · GIVES_ACCESS_TO',
  },
  {
    id: 'value',
    label: '가치 전달',
    desc: 'OFFERS · PROVIDES · SOLVES',
  },
  {
    id: 'control',
    label: '통제·활용',
    desc: 'CONTROLS · USES_RESOURCE · ENABLES',
  },
  {
    id: 'competition',
    label: '대체·보완',
    desc: 'SUBSTITUTES · COMPLEMENTS',
  },
];

export const DEPENDENCY_LEVELS = [
  {
    level: 0,
    label: '의존 없음',
    shortLabel: 'Lv.0',
    color: '#64748B',
    bg: '#F1F5F9',
    criteria: '상대방의 중단이나 조건 변경이 핵심 업무에 영향을 주지 않음',
  },
  {
    level: 1,
    label: '쉽게 대체',
    shortLabel: 'Lv.1',
    color: '#334155',
    bg: '#E2E8F0',
    criteria: '다른 공급사·고객으로 쉽게 대체 가능',
  },
  {
    level: 2,
    label: '대체 비용 큼',
    shortLabel: 'Lv.2',
    color: '#B45309',
    bg: '#FEF3C7',
    criteria: '대체 가능하나 개발·평가 비용이 큼',
  },
  {
    level: 3,
    label: '핵심 기능 정지',
    shortLabel: 'Lv.3',
    color: '#B91C1C',
    bg: '#FEE2E2',
    criteria: '중단되면 핵심 기능이 멈추고 대체에 수개월 이상 소요',
  },
];

export const DEPENDENCY_FACTORS = [
  { name: '인프라와 기술', desc: '모델 API, GPU 클러스터, 가속기 하드웨어 등 기술 공급망' },
  { name: '데이터와 표준', desc: '학습 데이터, 포맷, 프로토콜, 인터페이스 호환성' },
  { name: '유통과 생태계', desc: '고객 채널, API 호출 기업, 개발자 생태계 의존' },
  { name: '전환 비용', desc: '프롬프트·평가 파이프라인 재구축 및 계약 해지 부담' },
];

export const SCHEMA_OVERVIEW = {
  title: '범용 LLM 생태계 온톨로지 — Neo4j 적재용 시트',
  baseline: '2026년 12월',
  targetRange: '40~55개',
  disclaimer:
    '현재 들어 있는 기업·제품·자원은 모두 가상 예시입니다. 실제 기업으로 바꿀 때는 기업 공식 문서, API 요금·이용약관 페이지, 공시·보도자료 등을 근거 열에 적고 확인일도 함께 기록하세요. ChatGPT 등 AI 답변은 출처가 될 수 없습니다.',
  inputRules: [
    'ID는 CO(기업) · PR(제품) · R(자원) · CA(기능) · CP(고객 문제) + 숫자 형식을 사용하며 중복을 금지합니다.',
    '작은따옴표(\')는 속성 열 밖에서는 쓰지 않습니다. Cypher 생성 시 내부 따옴표는 이스케이프 처리됩니다.',
    'edge_all 시트에서 A·D·E·H·I열만 입력하면 회색 칸과 cypher가 자동 생성되며, 근거는 evidence 속성으로 함께 적재됩니다.',
    '의존도 level 근거가 부족하면 level을 비우고 근거 열에 ‘미확인’으로 기록합니다.',
    '이해관계자·시장 클래스는 다음 단계로 미루고, 파일럿에서는 고객군을 속성(customers)으로 관리합니다.',
  ],
  loadSteps: [
    {
      step: '01',
      title: '노드 시트 5개 적재',
      detail: 'Company · Product · Resource · Capability · CustomerProblem의 cypher 열을 복사해 Neo4j Browser에서 실행합니다.',
    },
    {
      step: '02',
      title: 'edge_all 관계 적재',
      detail: '모든 노드 생성이 끝난 뒤 edge_all 시트의 cypher 열을 복사해 실행하여 11개 유형의 관계와 근거를 연결합니다.',
    },
    {
      step: '03',
      title: 'Cypher_질의 실행',
      detail: '의존 사슬, 경쟁·대체 쌍, 병목 자원 분석용 Cypher 질의를 실행해 그래프 구조를 검증합니다.',
    },
  ],
};

export function getLevelMeta(level?: number) {
  if (level === undefined || level === null) {
    return {
      level: -1,
      label: '미확인',
      shortLabel: '미확인',
      color: '#64748B',
      bg: '#F1F5F9',
      criteria: '근거가 부족하여 level 미지정',
    };
  }
  return DEPENDENCY_LEVELS.find((d) => d.level === level) ?? DEPENDENCY_LEVELS[0];
}
