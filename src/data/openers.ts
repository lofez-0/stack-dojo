// 자동 생성: docs/research/openers-catalog.md 의 표와 같은 자료 (출처는 그 문서에).
// 판 그림은 모두 출처의 fumen·격자에서 옮겼다. 대문자 = 블록, 소문자 t = T-스핀 자리.

export type OpenerGroup = 'tsd' | 'tst' | 'pc' | 'special' | 'stacking';

export interface Opener {
  id: string;
  name: string;
  /** 한국어로 부르는 이름이 있으면 */
  ko?: string;
  group: OpenerGroup;
  /** 1 (입문) ~ 5 (매우 어려움) */
  difficulty: number;
  desc: string;
  /** 10칸 너비, 위쪽 줄이 먼저 */
  rows: string[];
}

export const OPENER_GROUPS: { id: OpenerGroup; name: string }[] = [
  { id: 'tsd', name: 'TSD' },
  { id: 'tst', name: 'TST·캐논' },
  { id: 'pc', name: '퍼펙트 클리어' },
  { id: 'special', name: '공중·특수' },
  { id: 'stacking', name: '쌓기' },
];

export const OPENERS: Opener[] = [
  { id: 'tki-3', name: 'TKI-3', ko: 'TKI 오프너', group: 'tsd', difficulty: 1, desc: '첫 가방에 TSD를 노리는 기본 오프너', rows: ['L..ZZ.S...', 'LtttZZSSOO', 'LLtIIIISOO'] },
  { id: 'tki-3-fonzie', name: 'TKI-3 Fonzie', ko: 'TKI 폰지', group: 'tsd', difficulty: 2, desc: 'J를 오른쪽에 얹어 둔 TKI 후속형', rows: ['.......J..', 'L..ZZ.SJJJ', 'LtttZZSSOO', 'LLtIIIISOO'] },
  { id: 'tki-3-flat-top', name: 'TKI-3 Flat Top', ko: 'TKI 평평한 윗면', group: 'tsd', difficulty: 2, desc: '윗면을 평평하게 다진 TKI 변형', rows: ['...JJJ....', 'L..ZZJS...', 'LtttZZSSOO', 'LLtIIIISOO'] },
  { id: 'tki-3-castle-top', name: 'TKI-3 Castle Top', ko: 'TKI 캐슬 탑', group: 'tsd', difficulty: 2, desc: 'J를 오른쪽 끝에 세운 TKI 변형', rows: ['.........J', '.........J', 'L..ZZ.S.JJ', 'LtttZZSSOO', 'LLtIIIISOO'] },
  { id: 'ajanba-tsd', name: 'Ajanba TSD', ko: '아잔바 TSD', group: 'tsd', difficulty: 2, desc: 'I를 한 칸 옮긴 TKI형 TSD 오프너', rows: ['S.........', 'SS..ZZ.LLL', 'JStttZZLOO', 'JJJtIIIIOO'] },
  { id: 'mko', name: 'MKO Stacking', ko: 'MKO 쌓기', group: 'tsd', difficulty: 3, desc: 'L·J로 TSD 자리를 만들고 PC도 노림', rows: ['.S........', 'SSS...Z..I', 'SSS..ZZ..I', 'JStttZLOOI', 'JJJtLLLOOI'] },
  { id: 'mko-i-col8', name: 'MKO Stacking', ko: 'I 8열 변형', group: 'tsd', difficulty: 3, desc: 'I를 8열, O를 오른쪽 끝에 둔 MKO', rows: ['S.....ZI..', 'SS...ZZI..', 'JS...ZLIOO', 'JJJ.LLLIOO'] },
  { id: 'hummingbird', name: 'Hummingbird', ko: '허밍버드', group: 'tsd', difficulty: 3, desc: 'S·Z 빠른 가방용 TSS 오프너', rows: ['.........I', '.........I', '....OO...I', '....OO...I', 'ZZtttSSJJJ', '.ZZtSS...J'] },
  { id: 'black-tea-cannon', name: 'Black Tea Cannon', ko: '홍차포', group: 'tsd', difficulty: 4, desc: 'TSD 두 번 뒤 PC로 잇는 오프너', rows: ['JJ.....S..', 'JOO....SS.', 'JOOZZtttSL', 'IIIIZZtLLL'] },
  { id: 'pokemino-std', name: 'Pokemino\'s STD', ko: '포케미노 STD', group: 'tst', difficulty: 3, desc: 'TSS→TST→TSD로 잇는 오프너', rows: ['.....Z....', 'I...ZZ....', 'IL..ZJ..S.', 'ILtttJOOSS', 'ILLtJJOO.S'] },
  { id: 'mr-tspin-std', name: 'Mr. T-Spin\'s STD', ko: '미스터 티스핀 STD', group: 'tst', difficulty: 3, desc: 'O·S·Z 시작용 TSS→TST→TSD', rows: ['.........I', '....J....I', '....J....I', 'L..JJ..Z.I', 'LtttSSZZOO', 'LLtSS.Z.OO'] },
  { id: 'dt-cannon-ls-base', name: 'DT Cannon 첫 가방', ko: 'LS 베이스', group: 'tst', difficulty: 3, desc: 'L·S가 빠를 때의 DT 캐논 첫 가방', rows: ['....T.....', '...TTTI...', '....SSIZZ.', 'OO.SSLIJZZ', 'OO.LLLIJJJ'] },
  { id: 'dt-cannon-jz-base', name: 'DT Cannon 첫 가방', ko: 'JZ 베이스', group: 'tst', difficulty: 3, desc: 'J·Z가 빠를 때의 DT 캐논 첫 가방', rows: ['....T.....', '...TTTI...', '....ZJILS.', 'OO.ZZJILSS', 'OO.ZJJILLS'] },
  { id: 'sailboat', name: 'Sailboat', ko: '세일보트', group: 'tst', difficulty: 4, desc: 'TSS 두 번 뒤 TST로 잇는 오프너', rows: ['...LL....I', '.tttLOO..I', 'ZZtJLOOSSI', '.ZZJJJSS.I'] },
  { id: 'c-spin', name: 'C-Spin', ko: 'C 스핀', group: 'tst', difficulty: 4, desc: 'L·J로 C자 지붕을 씌워 TST', rows: ['.........J', '.........J', 'JJ..SLLIJJ', 'J...SSLIOO', 'JtTTTSLIOO', 'LttTSZZIOO', 'LtZZSSZZOO', 'LL.ZZSIIII'] },
  { id: 'dt-cannon', name: 'DT Cannon', ko: 'DT 캐논', group: 'tst', difficulty: 4, desc: 'TSD 뒤 TST로 잇는 두 가방 세팅', rows: ['..LL....SS', '...LZZ.SSI', 'JJ.LTZZOOI', 'J..TTTIOOI', 'JtttSSIZZI', 'OOtSSLIJZZ', 'OO.LLLIJJJ'] },
  { id: 'dt-cannon-tsz-base', name: 'DT Cannon 첫 가방', ko: 'TSZ 베이스', group: 'tst', difficulty: 4, desc: 'T·S·Z 시작용 DT 캐논 첫 가방', rows: ['....J.....', '....J.....', '...JJ....I', '....Z.SLLI', 'OO.ZZTSSLI', 'OO.ZTTTSLI'] },
  { id: 'bt-cannon', name: 'BT Cannon', ko: 'BT 캐논', group: 'tst', difficulty: 4, desc: 'DT 캐논을 한 칸 옮긴 TSD→TST', rows: ['....LL....', '.....L....', 'IIII.LZ...', 'LLL..ZZJ..', 'LTtttZSJJJ', 'TTTtZZSSOO', 'IIII.ZZSOO'] },
  { id: 'stray-cannon', name: 'Stray Cannon', ko: '스트레이 캐논', group: 'tst', difficulty: 4, desc: 'S·Z를 홀드하고 쌓는 TST 캐논', rows: ['I.........', 'ILS.T..J..', 'ILSSTT.JOO', 'ILLST.JJOO'] },
  { id: 'gamushiro', name: 'Gamushiro Stacking', ko: '가무시로 쌓기', group: 'tst', difficulty: 5, desc: 'TST 뒤 TSD·PC로 잇는 오프너', rows: ['I.......OO', 'I.......OO', 'IJJ.....LL', 'IJ....SSLL', 'SJtZZSSILL', 'SSttZZTILL', 'JStZZTTIOO', 'JJJ.ZZTIOO'] },
  { id: 'fint-cannon', name: 'Fint Cannon', ko: '핀트 캐논', group: 'tst', difficulty: 5, desc: 'Fin-TSD 뒤 TST로 잇는 첫 가방', rows: ['.Z....ILLL', 'ZZ....ILOO', 'ZSST..IJOO', 'SSTTT.IJJJ'] },
  { id: 'sewer', name: 'Sewer / TZT Cannon', ko: '수어', group: 'tst', difficulty: 5, desc: 'TST를 세 번 잇는 오프너의 첫 가방', rows: ['.....I....', '.....I....', '.T...I....', 'TT.ZZI....', 'ST..ZZ..L.', 'SS.JJJOOL.', '.S...JOOLL'] },
  { id: 'pco', name: 'Perfect Clear Opener', ko: '퍼펙트 클리어 오프너', group: 'pc', difficulty: 2, desc: '4줄을 모두 지우는 기본 PC 오프너', rows: ['LLL.....SS', 'LOO....SST', 'JOO...ZZTT', 'JJJ....ZZT'] },
  { id: 'pco-vertical-i', name: 'PCO', ko: 'I 세로 변형', group: 'pc', difficulty: 2, desc: 'I를 세워 둔 PCO 변형', rows: ['LLLI....SS', 'LOOI...SST', 'JOOI..ZZTT', 'JJJI...ZZT'] },
  { id: 'pco-flat-i-bottom', name: 'PCO', ko: 'I 가로·아래 변형', group: 'pc', difficulty: 3, desc: 'I를 맨 아래에 눕힌 PCO 변형', rows: ['JOOL....SS', 'JOOL...SST', 'JJLL..ZZTT', 'IIII...ZZT'] },
  { id: 'pco-flat-i-top', name: 'PCO', ko: 'I 가로·위 변형', group: 'pc', difficulty: 3, desc: 'I를 맨 위에 눕힌 PCO 변형', rows: ['IIII....SS', 'JJLL...SST', 'JOOL..ZZTT', 'JOOL...ZZT'] },
  { id: 'grace-system', name: 'Grace System', ko: '그레이스 시스템', group: 'pc', difficulty: 3, desc: 'T를 홀드해 4×4를 채우는 PC', rows: ['LLLJJJ....', 'LZOOSJ....', 'ZZOOSS....', 'ZIIIIS....'] },
  { id: 'nilgiri-jol', name: 'Nilgiri\'s 1st PC', ko: 'JOL 패턴', group: 'pc', difficulty: 3, desc: 'J·O·L·I로 왼쪽 4열을 채우는 PC', rows: ['JJJI......', 'OOJI......', 'OOLI......', 'LLLI......'] },
  { id: 'sd-pc', name: 'Single Double PC', ko: 'SD 퍼펙트', group: 'pc', difficulty: 3, desc: 'TSS·TSD 후 PC로 잇는 오프너', rows: ['.Z........', 'ZZ.......I', 'Zttt...LLI', 'OOtSSJJJLI', 'OOSS...JLI'] },
  { id: 'tt-pc', name: 'Triple Triple PC', ko: 'TT 퍼펙트', group: 'pc', difficulty: 4, desc: 'TST 후 퍼펙트 클리어로 잇는 오프너', rows: ['.......OOJ', 'I......OOJ', 'I.....ZZJJ', 'IS.....ZZI', 'ISSLLLtOOI', 'LSSLTttOOI', 'LSSTTJtZZI', 'LLS.TJJJZZ'] },
  { id: 'jaws-ilsz', name: 'Jaws / ILSZ', ko: '조스', group: 'pc', difficulty: 4, desc: 'I·L·S·Z 네 개로 100% PC 세팅', rows: ['ILLL......', 'ILZ.......', 'IZZSS.....', 'IZSS......'] },
  { id: 'kuruma-dpc', name: 'Kuruma DPC', ko: '쿠루마 DPC', group: 'pc', difficulty: 4, desc: 'PC 뒤 남은 O로 TSD→PC를 세팅', rows: ['.......S..', '.......SSI', 'LLLJJtttSI', 'LOOJZZtOOI', '.OOJ.ZZOOI'] },
  { id: 'tsd-dpc', name: 'TSD DPC', group: 'pc', difficulty: 4, desc: 'PC 뒤 남은 L·J로 TSD→PC를 세팅', rows: ['........S.', 'I.......SS', 'ILOOJJtttS', 'ILOOJZZtOO', 'ILL.J.ZZOO'] },
  { id: 'albatross', name: 'Albatross Special', ko: '알바트로스', group: 'special', difficulty: 4, desc: '공중 TSD 후 TST로 잇는 오프너', rows: ['...ZZ....I', 'StttZZJJJI', 'SStOOLLLJI', '.S.OOL...I'] },
  { id: 'pelican', name: 'Pelican', ko: '펠리컨', group: 'special', difficulty: 4, desc: 'S 시작용 공중 TSD 오프너', rows: ['.....LL..I', 'SZZtttLOOI', 'SSZZtJLOOI', '.S...JJJ.I'] },
  { id: 'number-one', name: 'Number One', ko: '넘버 원', group: 'special', difficulty: 4, desc: 'T를 세워 넣는 공중 TSD 오프너', rows: ['....LL....', '.....L..S.', 'IIIItLZZSS', 'JJJttOOZZS', '..J.tOO...'] },
  { id: 'hachispin', name: 'Hachispin', ko: '하치스핀', group: 'special', difficulty: 4, desc: 'O 시작으로 TSS 뒤 TST를 노림', rows: ['......Z...', 'I....ZZ...', 'I.JJJZttt.', 'ILLLJOOtSS', 'IL...OOSS.'] },
  { id: 'mountainous-stacking', name: 'Mountainous Stacking', ko: '산악 쌓기', group: 'stacking', difficulty: 2, desc: '가운데를 높여 T 자리를 여럿 만듦', rows: ['LS........', 'LSS....T..', 'LLS.ZZTTOO', 'IIII.ZZTOO'] },
];
