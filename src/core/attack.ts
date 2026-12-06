import type { SpinKind } from './types';

/**
 * 공격량 계산 (TETR.IO 기준).
 * ※ 표 값은 조사 결과로 확정한다 — tests/core/attack.test.ts 참고.
 */
export const ATTACK_TABLE = {
  normal: [0, 0, 1, 2, 4],
  mini: [0, 0, 1, 2, 4],
  full: [0, 2, 4, 6, 10],
  perfectClear: 10,
  b2bBonus: 1,
} as const;

export interface AttackInput {
  lines: number;
  spin: SpinKind;
  perfectClear: boolean;
  /** 이전 B2B 연속 수 (-1 = 없음) */
  b2b: number;
  /** 이전 콤보 수 (-1 = 없음) */
  combo: number;
}

export interface AttackResult {
  attack: number;
  b2b: number;
  combo: number;
}

/** 4줄 클리어 또는 스핀 클리어면 B2B를 이어간다 */
export function isDifficult(lines: number, spin: SpinKind): boolean {
  return lines > 0 && (lines >= 4 || spin !== 'none');
}

export function computeAttack(input: AttackInput): AttackResult {
  const { lines, spin, perfectClear } = input;
  if (lines === 0) {
    // 줄을 못 지우면 콤보는 끊기고 B2B는 유지
    return { attack: 0, b2b: input.b2b, combo: -1 };
  }
  const combo = input.combo + 1;
  const difficult = isDifficult(lines, spin);
  const b2b = difficult ? input.b2b + 1 : -1;

  let attack: number = ATTACK_TABLE[spin === 'none' ? 'normal' : spin][Math.min(lines, 4)] ?? 0;
  if (difficult && b2b > 0) attack += ATTACK_TABLE.b2bBonus;
  // 콤보: 공격량에 (1 + 0.25 × 콤보)를 곱하고, 0줄 공격이면 로그 보정
  if (combo > 0) {
    attack = attack > 0 ? attack * (1 + 0.25 * combo) : Math.log1p(combo * 1.25);
  }
  attack = Math.floor(attack);
  if (perfectClear) attack += ATTACK_TABLE.perfectClear;
  return { attack, b2b, combo };
}
