/**
 * 메인 메뉴 구성: 카테고리 몇 개 → 그 안의 훈련 항목.
 * 그림(art)은 10칸 너비 문자 격자, 위쪽 줄이 먼저.
 * 대문자 I O T S Z J L X = 블록, 소문자 = 목표 자리(테두리), '.' = 빈칸.
 */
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
  screen: 'free' | null;
  /** 몇 단계에서 열리는지 */
  stage: number;
  art: Art;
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
  mountain: { rows: ['LS........', 'LSS....T..', 'LLS.ZZTTOO', 'IIII.ZZTOO'] },
  mko: { rows: ['S.....Z..I', 'SS...ZZ..I', 'JS...ZLOOI', 'JJJ.LLLOOI'] },
  pco: { rows: ['LLL.....SS', 'LOO....SST', 'JOO...ZZTT', 'JJJ....ZZT'] },
  dt: { rows: ['....T.....', '...TTTI...', '....SSIZZ.', 'OO.SSLIJZZ', 'OO.LLLIJJJ'] },
  albatross: { rows: ['...ZZ....I', 'S...ZZJJJI', 'SS.OOLLLJI', '.S.OOL...I'] },
  stray: { rows: ['I.........', 'ILS.T..J..', 'ILSSTT.JOO', 'ILLST.JJOO'] },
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
      { id: 'finesse', name: '파이네스', desc: '최소 입력으로 놓는 손버릇 만들기', levels: '12레벨', screen: null, stage: 3, art: ART.finesse },
      { id: 'tspin', name: 'T-스핀', desc: 'TSD 슬롯부터 TST·DT 연속까지', levels: '14레벨', screen: null, stage: 5, art: ART.tspin },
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
    items: [
      { id: 'tki', name: 'TKI-3', desc: '가장 기본인 TSD 오프너와 후속 모양', levels: '레벨 1~4', screen: null, stage: 4, art: ART.tki },
      { id: 'mountain', name: '산악 쌓기', desc: '양쪽에 TSD 자리를 만드는 쌓기', levels: '레벨 5', screen: null, stage: 4, art: ART.mountain },
      { id: 'mko', name: 'MKO', desc: 'T를 홀드하고 쌓는 TSD 오프너', levels: '레벨 7', screen: null, stage: 4, art: ART.mko },
      { id: 'pco', name: 'PCO', desc: '두 번째 가방에서 퍼펙트 클리어', levels: '레벨 8~9', screen: null, stage: 4, art: ART.pco },
      { id: 'dt', name: 'DT 캐논', desc: 'TSD → TST로 이어지는 공격 빌드', levels: '레벨 10', screen: null, stage: 4, art: ART.dt },
      { id: 'albatross', name: '알바트로스', desc: '공중 TSD로 시작하는 특수 오프너', levels: '레벨 11', screen: null, stage: 4, art: ART.albatross },
      { id: 'stray', name: '스트레이 캐논', desc: 'S·Z를 홀드하고 쌓는 캐논', levels: '레벨 11', screen: null, stage: 4, art: ART.stray },
    ],
  },
];
