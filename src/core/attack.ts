import type { SpinKind } from './types';

/**
 * 공격량 계산 — TETR.IO 테트라 리그(시즌 2) 규칙.
 * 출처와 근거는 docs/research/tetrio-rules.md.
 */
export const ATTACK_TABLE = {
  /** 줄 수(0~4)별 기본 공격 */
  normal: [0, 0, 1, 2, 4],
  /** T-스핀 미니, T 외 블록 스핀(올 스핀은 모두 미니) */
  mini: [0, 0, 1, 2, 4],
  full: [0, 2, 4, 6, 10],
  /** B2B 두 번째부터 공격마다 +1 */
  b2bBonus: 1,
  comboBonus: 0.25,
  comboLog: 1.25,
  /** 퍼펙트 클리어: 따로 5줄, B2B +1 */
  perfectClear: 5,
  /** 쓰레기 줄을 지운 4줄·스핀 클리어는 배수와 상관없이 +1 */
  garbageBonus: 1,
  /** B2B가 이 수 이상일 때 끊기면 그 수만큼 서지 공격 */
  surgeStart: 4,
} as const;

export interface AttackInput {
  lines: number;
  spin: SpinKind;
  perfectClear: boolean;
  /** 지운 줄 중 쓰레기 줄 수 */
  garbageCleared?: number;
  /** 이전 B2B 수 (-1 = 없음, 0 = 어려운 클리어 1번, 1 = B2B×1 …) */
  b2b: number;
  /** 이전 콤보 수 (-1 = 없음, 0 = 첫 클리어) */
  combo: number;
}

export interface AttackResult {
  /** 이번에 보낸 총 공격 (서지·PC 포함) */
  attack: number;
  surge: number[];
  b2b: number;
  combo: number;
}

/** 4줄 클리어 또는 스핀(미니 포함) 클리어 */
export function isDifficult(lines: number, spin: SpinKind): boolean {
  return lines > 0 && (lines >= 4 || spin !== 'none');
}

/** 서지를 세 번에 나눠 보낸다: [round(s/3), round(s/3), 나머지] */
export function splitSurge(s: number): number[] {
  const third = Math.round(s / 3);
  return [third, third, s - 2 * third];
}

export function computeAttack(input: AttackInput): AttackResult {
  const { lines, spin, perfectClear } = input;
  if (lines === 0) {
    // 줄을 못 지우면 콤보는 끊기고 B2B는 유지
    return { attack: 0, surge: [], b2b: input.b2b, combo: -1 };
  }
  const T = ATTACK_TABLE;
  const combo = input.combo + 1;
  const difficult = isDifficult(lines, spin);

  let b2b: number;
  let surge: number[] = [];
  if (difficult || perfectClear) {
    b2b = input.b2b + 1;
  } else {
    b2b = -1;
    if (input.b2b >= T.surgeStart) surge = splitSurge(input.b2b);
  }

  let attack: number = T[spin === 'none' ? 'normal' : spin][Math.min(lines, 4)] ?? 0;
  if (difficult && b2b >= 1) attack += T.b2bBonus;
  attack *= 1 + T.comboBonus * combo;
  if (combo >= 2) attack = Math.max(Math.log1p(T.comboLog * combo), attack);
  attack = Math.floor(attack);
  if (difficult && (input.garbageCleared ?? 0) > 0) attack += T.garbageBonus;
  if (perfectClear) attack += T.perfectClear;
  attack += surge.reduce((a, b) => a + b, 0);
  return { attack, surge, b2b, combo };
}
