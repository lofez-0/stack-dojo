// 자동 생성: docs/research/openers-catalog.md 의 표와 같은 자료 (출처는 그 문서에).
// 판 그림은 모두 출처의 fumen·격자에서 옮겼다. 대문자 = 블록, X = 줄이 지워지고 남은 조각(회색), 소문자 = 스핀 자리.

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
  /** 판 그림을 옮겨 온 fumen 원문 (있으면 테스트에서 대조) */
  fumens?: string[];
}

export const OPENER_GROUPS: { id: OpenerGroup; name: string }[] = [
  { id: 'tsd', name: 'TSD' },
  { id: 'tst', name: 'TST·캐논' },
  { id: 'pc', name: '퍼펙트 클리어' },
  { id: 'special', name: '공중·특수' },
  { id: 'stacking', name: '쌓기' },
];

export const OPENERS: Opener[] = [
  { id: 'tki-3', name: 'TKI-3', ko: 'TKI 오프너', group: 'tsd', difficulty: 1, desc: '첫 가방에 TSD를 노리는 기본 오프너', rows: ['L..ZZ.S...', 'LtttZZSSOO', 'LLtIIIISOO'], fumens: ['v115@HhglBeBtAeQ4CeglCeBtR4RphlAezhQ4RpJeAgHShy?wHewwQeAAAvhAAAA'], },
  { id: 'tki-3-fonzie', name: 'TKI-3 Fonzie', ko: 'TKI 폰지', group: 'tsd', difficulty: 2, desc: 'J를 오른쪽에 얹어 둔 TKI 후속형', rows: ['.......J..', 'L..ZZ.SJJJ', 'LtttZZSSOO', 'LLtIIIISOO'], fumens: ['v115@Ehg0BeglBeBtAeQ4i0glywBtR4RphlwwzhQ4RpJeAg?H'], },
  { id: 'tki-3-flat-top', name: 'TKI-3 Flat Top', ko: 'TKI 평평한 윗면', group: 'tsd', difficulty: 2, desc: '윗면을 평평하게 다진 TKI 변형', rows: ['...JJJ....', 'L..ZZJS...', 'LtttZZSSOO', 'LLtIIIISOO'], fumens: ['v115@Ahi0DeglBeBtg0Q4CeglywBtR4RphlwwzhQ4RpJeAg?H'], },
  { id: 'tki-3-castle-top', name: 'TKI-3 Castle Top', ko: 'TKI 캐슬 탑', group: 'tsd', difficulty: 2, desc: 'J를 오른쪽 끝에 세운 TKI 변형', rows: ['.........J', '.........J', 'L..ZZ.S.JJ', 'LtttZZSSOO', 'LLtIIIISOO'], fumens: ['v115@8gg0Ieg0glBeBtAeQ4Aeh0glywBtR4RphlwwzhQ4Rp?JeAgH'], },
  { id: 'ajanba-tsd', name: 'Ajanba TSD', ko: '아잔바 TSD', group: 'tsd', difficulty: 2, desc: 'I를 한 칸 옮긴 TKI형 TSD 오프너', rows: ['S.........', 'SS..ZZ.LLL', 'JStttZZLOO', 'JJJtIIIIOO'], fumens: ['v115@9gQ4IeR4BeBtAeilg0Q4ywBtglRpi0wwzhRpJeAgH'], },
  { id: 'mko', name: 'MKO Stacking', ko: 'MKO 쌓기', group: 'tsd', difficulty: 3, desc: 'L·J로 TSD 자리를 만들고 PC도 노림', rows: ['.S........', 'SSS...Z..I', 'SSS..ZZ..I', 'JStttZLOOI', 'JJJtLLLOOI'], fumens: ['v115@9gQ4EeAtBewhR4CeBtBewhg0Q4CeAtglRpwhi0Aeil?RpwhJeAgH'], },
  { id: 'mko-i-col8', name: 'MKO Stacking', ko: 'I 8열 변형', group: 'tsd', difficulty: 3, desc: 'I를 8열, O를 오른쪽 끝에 둔 MKO', rows: ['S.....ZI..', 'SS...ZZI..', 'JS...ZLIOO', 'JJJ.LLLIOO'], fumens: ['v115@9gQ4EeAtwhBeR4CeBtwhBeg0Q4CeAtglwhRpi0Aeil?whRpJeAgH'], },
  { id: 'hummingbird', name: 'Hummingbird', ko: '허밍버드', group: 'tsd', difficulty: 3, desc: 'S·Z 빠른 가방용 TSS 오프너', rows: ['.........I', '.........I', '....OO...I', '....OO...I', 'ZZtttSSJJJ', '.ZZtSS...J'], },
  { id: 'seagull-special', name: 'Seagull Special', ko: '시걸 스페셜', group: 'tsd', difficulty: 3, desc: 'S·Z 시작용 TSS 오프너', rows: ['I..JJ..OO.', 'I..JL..OO.', 'IZZJLtttSS', 'I.ZZLLtSS.'], },
  { id: 'black-tea-cannon', name: 'Black Tea Cannon', ko: '홍차포', group: 'tsd', difficulty: 4, desc: 'TSD 두 번 뒤 PC로 잇는 오프너', rows: ['JJ.....S..', 'JOO....SS.', 'JOOZZtttSL', 'IIIIZZtLLL'], fumens: ['v115@9gh0EeQ4Beg0RpDeR4Aeg0RpBtCeQ4glzhBtAeilJe?AgHWhywHewwMeAAARhhlEewhBeglxwDexhKeAAA'], },
  { id: 'sdpc-spin', name: 'SDPC Spin', ko: 'SDPC 스핀', group: 'tsd', difficulty: 4, desc: 'SDPC 첫 가방 뒤 TSD로 잇는 형', rows: ['.........I', '.J.....OOI', '.J....SOOI', 'JJ.X..SSSI', 'XXXXtttSSS', 'XXXXXtXXXS', 'XXX.XXXXXX'], },
  { id: 'breakerspin', name: 'Breakerspin / Fairy Cannon', ko: '브레이커스핀', group: 'tsd', difficulty: 4, desc: 'TSS로 시작해 TSS·TSD로 잇는 오프너', rows: ['I.........', 'I.........', 'I.Z.......', 'IZZ.....LL', 'JZtttSSOOL', 'JJJtSS.OOL'], },
  { id: 'crowbar', name: 'Crowbar', ko: '크로바', group: 'tsd', difficulty: 4, desc: 'TSD 두 번·테트리스·PC 루프 첫 가방', rows: ['I..Z......', 'ILZZJJJ.S.', 'ILZOO.JTSS', 'ILLOO.TTTS'], },
  { id: 'pensilspin', name: 'Pensilspin', ko: '펜실스핀', group: 'tsd', difficulty: 5, desc: '스틱스핀 첫 가방 뒤 TSD를 잇는 형', rows: ['.......S.I', '.......SSI', 'OOX....ZSI', 'OOX...ZZSI', 'XXXX..ZXSS', 'XXXXtttXXS', 'XXXXXtXXXX'], },
  { id: 'pokemino-std', name: 'Pokemino\'s STD', ko: '포케미노 STD', group: 'tst', difficulty: 3, desc: 'TSS→TST→TSD로 잇는 오프너', rows: ['.....Z....', 'I...ZZ....', 'IL..ZJ..S.', 'ILtttJOOSS', 'ILLtJJOO.S'], },
  { id: 'mr-tspin-std', name: 'Mr. T-Spin\'s STD', ko: '미스터 티스핀 STD', group: 'tst', difficulty: 3, desc: 'O·S·Z 시작용 TSS→TST→TSD', rows: ['.........I', '....J....I', '....J....I', 'L..JJ..Z.I', 'LtttSSZZOO', 'LLtSS.Z.OO'], fumens: ['v115@ygwhDeg0DewhDeg0DewhglBeh0BeAtAewhglCeR4Bt?RphlAeR4AeAtAeRpJeAgHShywHewwQeAAPWAxXXXBY4pRA1?Dq9BFYHDBQYEwCTNBAA8gQ4DeglDeQ4DeglDeQ4g0BehlBe?AtAeQ4h0QpxhAeAtAexwJeAAA'], },
  { id: 'dt-cannon-ls-base', name: 'DT Cannon 첫 가방', ko: 'LS 베이스', group: 'tst', difficulty: 3, desc: 'L·S가 빠를 때의 DT 캐논 첫 가방', rows: ['....T.....', '...TTTI...', '....SSIZZ.', 'OO.SSLIJZZ', 'OO.LLLIJJJ'], fumens: ['v115@3gwwHeywwhGeR4whBtAeRpAeR4glwhg0BtRpAeilwh?i0JeAgH'], },
  { id: 'dt-cannon-jz-base', name: 'DT Cannon 첫 가방', ko: 'JZ 베이스', group: 'tst', difficulty: 3, desc: 'J·Z가 빠를 때의 DT 캐논 첫 가방', rows: ['....T.....', '...TTTI...', '....ZJILS.', 'OO.ZZJILSS', 'OO.ZJJILLS'], fumens: ['v115@3gwwHeywwhGeAtg0whglQ4AeRpAeBtg0whglR4RpAe?Ath0whhlQ4JeAgH'], },
  { id: 'speedboat', name: 'Speedboat', ko: '스피드보트', group: 'tst', difficulty: 3, desc: '적은 키 입력으로 TSS→TST를 노림', rows: ['...LL....I', '.tttLOOS.I', 'ZZtJLOOSSI', '.ZZJJJ..SI'], },
  { id: 'single-triple-double', name: 'Single Triple Double', group: 'tst', difficulty: 3, desc: 'TSS→TST→TSD 순서의 기본 STD', rows: ['......I...', '.L....I...', '.L....I...', '.LL..JI.S.', 'ZZtttJOOSS', '.ZZtJJOO.S'], },
  { id: 'ms-tspin-std', name: 'Ms. T-Spin\'s STD', ko: '미즈 티스핀 STD', group: 'tst', difficulty: 3, desc: 'O 시작용 TSS→TST→TSD', rows: ['...OO....I', 'L..OO..ZJI', 'LtttSSZZJI', 'LLtSS.ZJJI'], },
  { id: 'sailboat', name: 'Sailboat', ko: '세일보트', group: 'tst', difficulty: 4, desc: 'TSS 두 번 뒤 TST로 잇는 오프너', rows: ['...LL....I', '.tttLOO..I', 'ZZtJLOOSSI', '.ZZJJJSS.I'], fumens: ['v115@AhhlDewhDeglRpBewhBtAeg0glRpR4whAeBti0R4Ae?whJeAgHIhywHewwaeAAAKhh0DeQ4AeSpg0xwBeQ4AeBtilx?hAeQ4JeAAA'], },
  { id: 'c-spin', name: 'C-Spin', ko: 'C 스핀', group: 'tst', difficulty: 4, desc: 'L·J로 C자 지붕을 씌워 TST', rows: ['.........J', '.........J', 'JJ..SLLIJJ', 'J...SSLIOO', 'JtTTTSLIOO', 'LttTSZZIOO', 'LtZZSSZZOO', 'LL.ZZSIIII'], fumens: ['v115@pgh0Heg0Ieg0AeywEeglBewwQ4CeRpglAeBtR4BeRp?hlAeBtQ4zhJeAgH'], },
  { id: 'dt-cannon', name: 'DT Cannon', ko: 'DT 캐논', group: 'tst', difficulty: 4, desc: 'TSD 뒤 TST로 잇는 두 가방 세팅', rows: ['..LL....SS', '...LZZ.SSI', 'JJ.LTZZOOI', 'J..TTTIOOI', 'JtttSSIZZI', 'OOtSSLIJZZ', 'OO.LLLIJJJ'], fumens: ['v115@3gwwHeywwhGeR4whBtAeRpAeR4glwhg0BtRpAeilwh?i0JeAgH', 'v115@hghlDeR4CeglBtAeR4whh0AeglA8BtRpwhg0BeD8Rp?whg0CeE8whB8AeI8AeG8JeAgH'], },
  { id: 'dt-cannon-tsz-base', name: 'DT Cannon 첫 가방', ko: 'TSZ 베이스', group: 'tst', difficulty: 4, desc: 'T·S·Z 시작용 DT 캐논 첫 가방', rows: ['....J.....', '....J.....', '...JJ....I', '....Z.SLLI', 'OO.ZZTSSLI', 'OO.ZTTTSLI'], fumens: ['v115@tgg0Ieg0Heh0DewhDeAtAeQ4hlwhRpAeBtwwR4glwh?RpAeAtywQ4glwhJeAgH'], },
  { id: 'bt-cannon', name: 'BT Cannon', ko: 'BT 캐논', group: 'tst', difficulty: 4, desc: 'DT 캐논을 한 칸 옮긴 TSD→TST', rows: ['....LL....', '.....L....', 'IIII.LZ...', 'LLL..ZZJ..', 'LTtttZSJJJ', 'TTTtZZSSOO', 'IIII.ZZSOO'], },
  { id: 'stray-cannon', name: 'Stray Cannon', ko: '스트레이 캐논', group: 'tst', difficulty: 4, desc: 'S·Z를 홀드하고 쌓는 TST 캐논', rows: ['I.........', 'ILS.T..J..', 'ILSSTT.JOO', 'ILLST.JJOO'], },
  { id: 'stickspin', name: 'Stickspin', ko: '스틱스핀', group: 'tst', difficulty: 4, desc: '세로 TSS→TSD→TST로 잇는 오프너', rows: ['........S.', 'I......tSS', 'IJJ....ttS', 'IJLLLZZtOO', 'IJL...ZZOO'], },
  { id: 'tsar-cannon', name: 'Tsar Cannon', ko: '차르 캐논', group: 'tst', difficulty: 4, desc: 'I·J가 빠를 때 TST→TSD를 노림', rows: ['........OO', '........OO', 'S..JJ..LOO', 'SSIJ...LOO', 'SSIJtZZLLI', 'SSILttZZTI', 'JSILtZZTTI', 'JJJLL.ZZTI'], },
  { id: 'lime-stacking', name: 'Lime Stacking', ko: '라임 쌓기', group: 'tst', difficulty: 4, desc: '라임 모양 지붕으로 TST를 노림', rows: ['........OO', '......LLOO', 'JJ.....LII', 'J....SSLII', 'JtZZSSSSII', 'LttZZSSJII', 'LtZZTTTJOO', 'LL.ZZTJJOO'], },
  { id: 'pancake-stacking', name: 'Pancake Stacking', ko: '팬케이크 쌓기', group: 'tst', difficulty: 4, desc: '두 번째 가방에 TST를 쏘는 오프너', rows: ['........LI', 'JJSS..LLLI', 'JSS...OOII', 'JSStZZOOII', 'SSLttZZTIJ', 'OOLtZZTTIJ', 'OOLL.ZZTJJ'], },
  { id: 'honey-cup', name: 'Honey Cup', ko: '허니컵', group: 'tst', difficulty: 4, desc: 'TST 뒤 TSD, PC까지 노리는 오프너', rows: ['IIII......', 'JJSS..OO..', 'JSS...OOLJ', 'JSStZZLLLJ', 'SSLttZZTJJ', 'LLLtZZTTOO', 'IIII.ZZTOO'], },
  { id: 'olive-stacking', name: 'Olive Stacking', ko: '올리브 쌓기', group: 'tst', difficulty: 4, desc: 'TST→TSD로 잇는 TD 어택 오프너', rows: ['LLOO......', 'ILOO..S..Z', 'ILZ...SSZZ', 'IZZtJJJSZJ', 'IZLttTJSSJ', 'OOLtTTSSJJ', 'OOLL.TIIII'], },
  { id: 'fast-dt', name: 'Fast DT', ko: '패스트 DT', group: 'tst', difficulty: 4, desc: '첫 가방 TSD 뒤 TST로 잇는 DT', rows: ['........L.', '........L.', '.Z.SS..JLL', 'ZZSStttJOO', 'ZIIIItJJOO'], },
  { id: 'perfect-dt', name: 'Perfect DT', ko: '퍼펙트 DT', group: 'tst', difficulty: 4, desc: 'L을 세운 TKI형 TSD→TST', rows: ['...LL.....', '....L.....', '...ZLSS..J', 'OOZZSStttJ', 'OOZIIIItJJ'], },
  { id: 'gamushiro', name: 'Gamushiro Stacking', ko: '가무시로 쌓기', group: 'tst', difficulty: 5, desc: 'TST 뒤 TSD·PC로 잇는 오프너', rows: ['I.......OO', 'I.......OO', 'IJJ.....LL', 'IJ....SSLL', 'SJtZZSSILL', 'SSttZZTILL', 'JStZZTTIOO', 'JJJ.ZZTIOO'], fumens: ['v115@7gglAeQ4FewhglAeR4Dewwwhhlg0Q4AeBtxwwhRpi0?AeBtwwwhRpJeAgH'], },
  { id: 'fint-cannon', name: 'Fint Cannon', ko: '핀트 캐논', group: 'tst', difficulty: 5, desc: 'Fin-TSD 뒤 TST로 잇는 첫 가방', rows: ['.Z....ILLL', 'ZZ....ILOO', 'ZSST..IJOO', 'SSTTT.IJJJ'], fumens: ['v115@+gAtDewhilBtDewhglRpAtR4wwBewhg0RpR4ywAewh?i0JeAgH'], },
  { id: 'sewer', name: 'Sewer / TZT Cannon', ko: '수어', group: 'tst', difficulty: 5, desc: 'TST를 세 번 잇는 오프너의 첫 가방', rows: ['.....I....', '.....I....', '.T...I....', 'TT.ZZI....', 'ST..ZZ..L.', 'SS.JJJOOL.', '.S...JOOLL'], },
  { id: 'pco', name: 'Perfect Clear Opener', ko: '퍼펙트 클리어 오프너', group: 'pc', difficulty: 2, desc: '4줄을 모두 지우는 기본 PC 오프너', rows: ['LLL.....SS', 'LOO....SST', 'JOO...ZZTT', 'JJJ....ZZT'], fumens: ['v115@9gilEeR4glRpDeR4wwg0RpCeBtxwi0DeBtwwJeAgH'], },
  { id: 'pco-vertical-i', name: 'PCO', ko: 'I 세로 변형', group: 'pc', difficulty: 2, desc: 'I를 세워 둔 PCO 변형', rows: ['LLLI....SS', 'LOOI...SST', 'JOOI..ZZTT', 'JJJI...ZZT'], fumens: ['v115@9gilwhDeR4glRpwhCeR4wwg0RpwhBeBtxwi0whCeBt?wwJeAgH'], },
  { id: 'pco-flat-i-bottom', name: 'PCO', ko: 'I 가로·아래 변형', group: 'pc', difficulty: 3, desc: 'I를 맨 아래에 눕힌 PCO 변형', rows: ['LOOJ....SS', 'LOOJ...SST', 'LLJJ..ZZTT', 'IIII...ZZT'], fumens: ['v115@9gg0RpglDeR4g0RpglCeR4wwh0hlBeBtxwzhCeBtww?JeAgH'], },
  { id: 'pco-flat-i-top', name: 'PCO', ko: 'I 가로·위 변형', group: 'pc', difficulty: 3, desc: 'I를 맨 위에 눕힌 PCO 변형', rows: ['IIII....SS', 'JJLL...SST', 'JOOL..ZZTT', 'JOOL...ZZT'], fumens: ['v115@9gzhDeR4h0hlCeR4wwg0RpglBeBtxwg0RpglCeBtww?JeAgH'], },
  { id: 'grace-system', name: 'Grace System', ko: '그레이스 시스템', group: 'pc', difficulty: 3, desc: 'T를 홀드해 4×4를 채우는 PC', rows: ['LLLJJJ....', 'LZOOSJ....', 'ZZOOSS....', 'ZIIIIS....'], fumens: ['v115@9gili0DeglAtRpQ4g0DeBtRpR4DeAtzhQ4NeAgH'], },
  { id: 'nilgiri-jol', name: 'Nilgiri\'s 1st PC', ko: 'JOL 패턴', group: 'pc', difficulty: 3, desc: 'J·O·L·I로 왼쪽 4열을 채우는 PC', rows: ['JJJI......', 'OOJI......', 'OOLI......', 'LLLI......'], fumens: ['v115@9gi0whFeRpg0whFeRpglwhFeilwhPeAgH'], },
  { id: 'sd-pc', name: 'SDPC', ko: 'SD 퍼펙트', group: 'pc', difficulty: 3, desc: 'TSS·TSD 후 PC로 잇는 오프너', rows: ['.Z........', 'ZZ.......I', 'Zttt...LLI', 'OOtSSJJJLI', 'OOSS...JLI'], fumens: ['v115@0gAtHeBtGewhAtFehlwhRpAeR4i0glwhRpR4Ceg0gl?whJeAgHIhywHewwaeAgH+gAtHeBtGeQ4AtSpCeh0Q4xwxhC?eglg0Q4JeAgH'], },
  { id: 'pinwheel', name: 'Pinwheel', ko: '핀휠', group: 'pc', difficulty: 3, desc: 'TSS→TSD→PC로 잇는 오프너', rows: ['..S.....LL', '..SS.....L', 'tttS.....L', 'JtZZIIIIOO', 'JJJZZ...OO'], },
  { id: 'tt-pc', name: 'Triple Triple PC', ko: 'TT 퍼펙트', group: 'pc', difficulty: 4, desc: 'TST 후 퍼펙트 클리어로 잇는 오프너', rows: ['.......OOJ', 'I......OOJ', 'I.....ZZJJ', 'IS.....ZZI', 'ISSLLLtOOI', 'LSSLTttOOI', 'LSSTTJtZZI', 'LLS.TJJJZZ'], fumens: ['v115@8gwhGeRpwhglQ4BewwBeRpwhglR4xwg0AeBtwhhlQ4?Aewwi0BtJeAgHcgRpg0whFeRpg0whEeBth0whQ4EeBtAewh?R4ilFeQ4gljeAAADhwwHexwIewwWeAAA'], },
  { id: 'jaws-ilsz', name: 'Jaws / ILSZ', ko: '조스', group: 'pc', difficulty: 4, desc: 'I·L·S·Z 네 개로 100% PC 세팅', rows: ['ILLL......', 'ILZ.......', 'IZZSS.....', 'IZSS......'], fumens: ['v115@9gwhilFewhglAtGewhBtR4EewhAtR4PeAgH'], },
  { id: 'kuruma-dpc', name: 'Kuruma DPC', ko: '쿠루마 DPC', group: 'pc', difficulty: 4, desc: 'PC 뒤 남은 O로 TSD→PC를 세팅', rows: ['.......S..', '.......SSI', 'LLLJJtttSI', 'LOOJZZtOOI', '.OOJ.ZZOOI'], },
  { id: 'tsd-dpc', name: 'TSD DPC', group: 'pc', difficulty: 4, desc: 'PC 뒤 남은 L·J로 TSD→PC를 세팅', rows: ['........S.', 'I.......SS', 'ILOOJJtttS', 'ILOOJZZtOO', 'ILL.J.ZZOO'], },
  { id: 'moonstone-cannon', name: 'Moonstone Cannon', ko: '월장석포', group: 'pc', difficulty: 4, desc: 'TSS·TSD 뒤 6줄 PC를 노림', rows: ['......Z...', '.....ZZ...', '....JZttt.', 'IIIIJOOtSS', '...JJOOSS.'], },
  { id: 'albatross', name: 'Albatross Special', ko: '알바트로스', group: 'special', difficulty: 4, desc: '공중 TSD 후 TST로 잇는 오프너', rows: ['...ZZ....I', 'StttZZJJJI', 'SStOOLLLJI', '.S.OOL...I'], fumens: ['v115@AhBtDewhQ4CeBti0whR4AeRpilg0whAeQ4AeRpglCe?whJeAgHIhywHewwaeAAAUhBtDeQ4AewhAexwg0CeQ4JeAAA?'], },
  { id: 'pelican', name: 'Pelican', ko: '펠리컨', group: 'special', difficulty: 4, desc: 'S 시작용 공중 TSD 오프너', rows: ['.....LL..I', 'SZZtttLOOI', 'SSZZtJLOOI', '.S...JJJ.I'], },
  { id: 'number-one', name: 'Number One', ko: '넘버 원', group: 'special', difficulty: 4, desc: 'T를 세워 넣는 공중 TSD 오프너', rows: ['....LL....', '.....L..S.', 'IIIItLZZSS', 'JJJttOOZZS', '..J.tOO...'], },
  { id: 'hachispin', name: 'Hachispin', ko: '하치스핀', group: 'special', difficulty: 4, desc: 'O 시작으로 TSS 뒤 TST를 노림', rows: ['......Z...', 'I....ZZ...', 'I.JJJZttt.', 'ILLLJOOtSS', 'IL...OOSS.'], fumens: ['v115@5gAtCewhDeBtCewhAei0AtDewhilg0RpAeR4whglCe?RpR4KeAgHNhywHewwVeAAAvhAAAA'], },
  { id: 'sure-fd', name: 'Sure FD', ko: '슈어 FD', group: 'special', difficulty: 4, desc: 'Fin TSS로 시작하는 오프너', rows: ['....JJJ...', '......J..I', '.....tLS.I', 'OOZZttLSSI', 'OO.ZZtLLSI'], },
  { id: 'dragon-special', name: 'Dragon Special', ko: '드래곤 스페셜', group: 'special', difficulty: 4, desc: 'S·Z·L·J 시작용 공중 TSD', rows: ['...Z......', '..ZZ.....I', 'OOZtttJJJI', 'OOSStLLLJI', '.SS..L...I'], },
  { id: 'swanboat', name: 'Swanboat', ko: '스완보트', group: 'special', difficulty: 4, desc: '벽에 붙인 STSD 오프너 첫 가방', rows: ['.......ZZ.', 'IL....JJZZ', 'IL....J...', 'ILL...J...', 'ISST.OO...', 'SSTTTOO...'], },
  { id: 'chargespin', name: 'Chargespin', ko: '차지스핀', group: 'special', difficulty: 5, desc: 'SDPC 시작 뒤 L·J·S·Z 스핀을 섞음', rows: ['.........I', 'JJ.....OOI', 'J.....SOOI', 'JXXX..SSSI', 'XXZZtttSSS', 'XXXZZtXXXS', 'XXX...XXXX'], },
  { id: 'wolfmoon-cannon', name: 'WolfMoon Cannon', ko: '울프문 캐논', group: 'special', difficulty: 5, desc: 'Fin 스핀으로 시작해 14줄 PC까지', rows: ['......JJJI', '...Z....JI', '..ZZ....LI', 'OOZSST..LI', 'OOSSTTT.LL'], },
  { id: 'mountainous-stacking', name: 'Mountainous Stacking', ko: '산악 쌓기', group: 'stacking', difficulty: 2, desc: '가운데를 높여 T 자리를 여럿 만듦', rows: ['LS........', 'LSS....T..', 'LLS.ZZTTOO', 'IIII.ZZTOO'], },
];
