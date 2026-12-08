import type { OpenerOrder } from '../modes/opener';
import type { LevelDef, StarRule } from './types';

/** 오프너 레벨 설정 */
export interface OpenerLevelConfig {
  /** 차례로 쌓을 오프너 id (src/data/openers.ts) */
  openers: string[];
  order: OpenerOrder;
  /** 'both'면 오프너마다 그대로 한 번, 거울로 한 번 */
  mirror: 'no' | 'both';
  /** 다 쌓은 뒤 스핀 자리에 넣어 마무리하는지 */
  finish: boolean;
  /** 아직 열 수 없는 레벨이면 언제 열리는지 (다른 단계의 기능이 필요함, 까닭은 DESIGN.md 5.5) */
  locked?: string;
}

export type OpenerLevel = LevelDef<OpenerLevelConfig>;

/**
 * 숙련 단계(보기·흐리게·숨김)별 통과 기준. ★ 하나 = 단계 하나 통과.
 * 틀린 블록은 되돌아오므로 늘 끝까지 쌓게 되고, 기준은 실수 횟수다.
 */
export const OPENER_LEVEL_STAGE_RULES: StarRule[] = [{ maxMistakes: 2 }, { maxMistakes: 1 }, { maxMistakes: 0 }];

const level = (no: number, tier: OpenerLevel['tier'], title: string, desc: string, config: OpenerLevelConfig): OpenerLevel => ({
  id: `opener-${no}`,
  track: 'opener',
  no,
  tier,
  title,
  desc,
  stars: OPENER_LEVEL_STAGE_RULES,
  config,
});

/** DESIGN.md 5.5. 9·12·마스터는 뒤 단계의 기능이 필요해서 잠가 둔다 */
export const OPENER_LEVELS: OpenerLevel[] = [
  level(1, 'intro', 'TKI-3 첫 가방', '정해진 순서로 TKI-3 모양만 쌓기', {
    openers: ['tki-3'], order: 'fixed', mirror: 'no', finish: false,
  }),
  level(2, 'intro', 'TKI-3 + TSD', '모양을 쌓고 T를 TSD 자리에 넣어 마무리', {
    openers: ['tki-3'], order: 'fixed', mirror: 'no', finish: true,
  }),
  level(3, 'beginner', 'TKI-3 무작위·거울', '섞인 순서를 홀드로 풀기, 거울 모양까지', {
    openers: ['tki-3'], order: 'random', mirror: 'both', finish: true,
  }),
  level(4, 'beginner', 'TKI-3 후속 모양', '폰지 · 평평한 윗면 · 캐슬 탑', {
    openers: ['tki-3-fonzie', 'tki-3-flat-top', 'tki-3-castle-top'], order: 'fixed', mirror: 'no', finish: true,
  }),
  level(5, 'beginner', '산악 쌓기', '가운데를 높여 T 자리를 여럿 만들기', {
    openers: ['mountainous-stacking'], order: 'random', mirror: 'both', finish: true,
  }),
  level(6, 'intermediate', 'C-스핀', 'L·J로 지붕을 씌워 TST 자리 만들기', {
    openers: ['c-spin'], order: 'fixed', mirror: 'no', finish: true,
  }),
  level(7, 'intermediate', 'MKO', 'L·J로 TSD 자리를 만드는 두 가지 배치', {
    openers: ['mko', 'mko-i-col8'], order: 'fixed', mirror: 'no', finish: true,
  }),
  level(8, 'intermediate', 'PCO 첫 가방', 'I 배치가 다른 네 가지 PCO', {
    openers: ['pco', 'pco-vertical-i', 'pco-flat-i-top', 'pco-flat-i-bottom'], order: 'random', mirror: 'no', finish: true,
  }),
  level(9, 'advanced', 'PCO → 퍼펙트 클리어', '두 번째 가방으로 4줄을 모두 지우기', {
    openers: [], order: 'random', mirror: 'no', finish: true,
    locked: '7단계(PC 해법 탐색기) 뒤에 열림',
  }),
  level(10, 'advanced', 'DT 캐논', '첫 가방 2종 → 두 번째 가방 → TSD·TST', {
    openers: ['dt-cannon-ls-base', 'dt-cannon-jz-base', 'dt-cannon'], order: 'fixed', mirror: 'no', finish: true,
  }),
  level(11, 'expert', '공중 TSD · TST 캐논', '알바트로스 · 하치스핀 · 스트레이 캐논', {
    openers: ['albatross', 'hachispin', 'stray-cannon'], order: 'random', mirror: 'no', finish: true,
  }),
  level(12, 'expert', '가방 보고 고르기', '목표 없이, 나온 가방 순서에 맞는 오프너를 골라 쌓기', {
    openers: [], order: 'random', mirror: 'no', finish: true,
    locked: '오프너를 알아보는 판정이 생기면 열림',
  }),
];

export function openerLevel(no: number): OpenerLevel | undefined {
  return OPENER_LEVELS.find((l) => l.no === no);
}

/** 레벨·단계의 기록 키 */
export const openerLevelRecordId = (l: OpenerLevel, stage: string) => `${l.id}:${stage}`;
