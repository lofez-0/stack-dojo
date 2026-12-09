/**
 * 메인 메뉴 구성: 카테고리 몇 개 → 그 안의 훈련 항목.
 * 그림(art)은 10칸 너비 문자 격자, 위쪽 줄이 먼저.
 * 대문자 I O T S Z J L X = 블록, 소문자 = 목표 자리(테두리), '.' = 빈칸.
 */
import { OPENER_GROUPS, OPENERS } from './data/openers';

export interface Art {
  rows: string[];
  /** 그림 왼쪽 위에 쓰는 짧은 글 (예: 파이네스 입력) */
  caption?: string;
}

export interface MenuItem {
  id: string;
  name: string;
  desc: string;
  /** 레벨 수 또는 레벨 범위 */
  levels: string;
  /** 열린 항목이면 화면 id, 아니면 null */
  screen: 'free' | 'finesse' | 'opener' | 'tspin' | null;
  /** 화면 id 대신 이 주소(#)로 간다 (예: 오프너 하나) */
  href?: string;
  /** 몇 단계에서 열리는지 */
  stage: number;
  art: Art;
  /** 이름 아래 작게 쓰는 다른 이름 (예: 한국어 이름) */
  sub?: string;
  /** 카테고리 안의 묶음 id (Category.groups 중 하나) */
  group?: string;
  /** 난이도 1~5 (있으면 카드에 별로 표시) */
  difficulty?: number;
}

export interface Category {
  id: string;
  name: string;
  en: string;
  desc: string;
  color: string;
  art: Art;
  items: MenuItem[];
  /** 항목이 많을 때 나눠 보는 묶음 */
  groups?: { id: string; name: string }[];
}

const ART = {
  free: {
    rows: ['....TTT...', '.....T....', '..........', 'J........O', 'JJJ.SS..OO', 'IIIISSZZOO', 'LLL.TZZJJJ', 'LTTTZZJ.JJ'],
  },
  speed: {
    rows: ['.........i', '.........i', 'OOJJJLLLSi', 'OOJTTTLSSi', 'ZZJJTSSLLL', 'IZZIIIIOOL', 'IIIIJJJOO.'],
    caption: '40 LINES',
  },
  finesse: {
    rows: ['...TTT....', '....T.....', '..........', '..........', 't.........', 'tt........', 't.........'],
    caption: '↻  ⇤',
  },
  tspin: {
    rows: ['..........', 'ZZZZ......', 'LLLtttJJJJ', 'OOOOtSSSSS', 'IIIIOOIIII'],
  },
  allspin: {
    rows: ['..........', 'ZZZ.......', 'TTTTssJJJJ', 'IIIssOOLLL', 'JJJLLLIIII'],
  },
  pc: {
    rows: ['LLLiiii.SS', 'LOO....SST', 'JOO...ZZTT', 'JJJ....ZZT'],
  },
  downstack: {
    rows: ['....LLL...', '....L.....', 'XXXX.XXXXX', 'XXXXXXX.XX', 'X.XXXXXXXX', 'XXXXX.XXXX', 'XX.XXXXXXX'],
  },
  tki: { rows: ['L..ZZ.S...', 'L...ZZSSOO', 'LL.IIIISOO'] },
} satisfies Record<string, Art>;

export const CATEGORIES: Category[] = [
  {
    id: 'play',
    name: '플레이',
    en: 'PLAY',
    desc: '되돌리기가 있는 자유 연습과 속도 도전',
    color: '#35bdd3',
    art: ART.free,
    items: [
      { id: 'free', name: '자유 연습', desc: '되돌리기·실시간 통계로 마음껏 쌓기', levels: '무제한', screen: 'free', stage: 2, art: ART.free },
      { id: 'speed', name: '속도', desc: '40줄 스프린트와 일정한 페이스 연습', levels: '10레벨', screen: null, stage: 8, art: ART.speed },
    ],
  },
  {
    id: 'training',
    name: '수련',
    en: 'TRAINING',
    desc: '기술 하나씩 레벨을 올리며 집중 훈련',
    color: '#9c4fd0',
    art: ART.tspin,
    items: [
      { id: 'finesse', name: '파이네스', desc: '최소 입력으로 놓는 손버릇 만들기', levels: '12레벨 + 마스터', screen: 'finesse', stage: 3, art: ART.finesse },
      { id: 'openers', name: '오프너', desc: 'TKI부터 DT 캐논까지 보기 → 흐리게 → 숨김', levels: '12레벨 × 3단계', screen: 'opener', href: '#openers', stage: 4, art: ART.tki },
      { id: 'tspin', name: 'T-스핀', desc: 'TSD 슬롯부터 TST·DT 연속까지', levels: '14레벨 + 마스터', screen: 'tspin', href: '#tspin', stage: 5, art: ART.tspin },
      { id: 'allspin', name: '올 스핀', desc: 'S·Z·L·J·I 스핀 모양 익히기', levels: '12레벨', screen: null, stage: 6, art: ART.allspin },
      { id: 'pc', name: '퍼펙트 클리어', desc: '판을 모두 비우는 마무리 판단', levels: '10레벨', screen: null, stage: 7, art: ART.pc },
      { id: 'downstack', name: '다운스택', desc: '쓰레기 줄을 빠르고 깔끔하게 정리', levels: '10레벨', screen: null, stage: 8, art: ART.downstack },
    ],
  },
  {
    id: 'builds',
    name: '빌드',
    en: 'BUILDS',
    desc: '오프너 모양을 보기 → 흐리게 → 숨김으로 외우기',
    color: '#e07c2b',
    art: ART.tki,
    groups: OPENER_GROUPS,
    items: OPENERS.map((o) => ({
      id: o.id,
      name: o.name,
      sub: o.ko,
      desc: o.desc,
      levels: '보기·흐리게·숨김',
      screen: 'opener' as const,
      href: `#opener/${o.id}`,
      stage: 4,
      art: { rows: o.rows },
      group: o.group,
      difficulty: o.difficulty,
    })),
  },
];
