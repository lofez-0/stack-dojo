/** 레벨 시스템: 레벨은 데이터, 결과에서 별을 계산하고 기록을 남긴다 (DESIGN.md 5.1) */

export type Tier = 'intro' | 'beginner' | 'intermediate' | 'advanced' | 'expert';

export const TIER_NAMES: Record<Tier, string> = {
  intro: '입문',
  beginner: '초급',
  intermediate: '중급',
  advanced: '상급',
  expert: '고급',
};

/** 별 하나의 기준. 적힌 조건을 모두 넘어야 한다 */
export interface StarRule {
  /** 정확도 0~1 이상 */
  accuracy?: number;
  /** 초당 블록 수 이상 */
  pps?: number;
  /** 실수 횟수 이하 */
  maxMistakes?: number;
}

export interface LevelDef<C = unknown> {
  /** 트랙 안에서 겹치지 않는 id (기록 저장 키) */
  id: string;
  track: string;
  /** 레벨 번호, 마스터는 0 */
  no: number;
  tier: Tier | 'master';
  title: string;
  desc: string;
  /** ★1·★2·★3 기준 (마스터는 빈 배열 — 개수 기록만) */
  stars: StarRule[];
  /** 트랙마다 다른 설정 */
  config: C;
}

export interface LevelResult {
  /** 끝까지 마쳤는지 (실수 한도로 실패하면 false) */
  completed: boolean;
  /** 놓은 블록 수 */
  pieces: number;
  correct: number;
  mistakes: number;
  /** correct / pieces */
  accuracy: number;
  pps: number;
  timeMs: number;
}

/** 기준을 앞에서부터 차례로 넘은 만큼 별 (★2는 ★1을 넘어야 셈) */
export function starsFor(result: LevelResult, rules: StarRule[]): number {
  if (!result.completed) return 0;
  let n = 0;
  for (const r of rules) {
    if (r.accuracy !== undefined && result.accuracy + 1e-9 < r.accuracy) break;
    if (r.pps !== undefined && result.pps + 1e-9 < r.pps) break;
    if (r.maxMistakes !== undefined && result.mistakes > r.maxMistakes) break;
    n++;
  }
  return n;
}

/** 별 기준을 짧은 글로 (예: "정확도 95% · 1.5 PPS") */
export function ruleText(r: StarRule): string {
  const parts: string[] = [];
  if (r.accuracy !== undefined) parts.push(r.accuracy >= 1 ? '실수 없이' : `정확도 ${Math.round(r.accuracy * 100)}%`);
  if (r.maxMistakes !== undefined) parts.push(r.maxMistakes === 0 ? '실수 없이' : `실수 ${r.maxMistakes}번 이하`);
  if (r.pps !== undefined) parts.push(`${r.pps.toFixed(1)} PPS`);
  return [...new Set(parts)].join(' · ') || '끝까지';
}
