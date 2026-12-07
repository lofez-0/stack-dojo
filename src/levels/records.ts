import type { LevelResult } from './types';

/** 레벨 하나의 기록 */
export interface LevelRecord {
  /** 가장 많이 받은 별 */
  stars: number;
  plays: number;
  /** 끝까지 마친 판 중 최고 값 */
  bestAccuracy: number | null;
  bestPps: number | null;
  /** 가장 많이 놓은 블록 수 (마스터 기록) */
  bestCount: number;
  /** 처음 ★1을 받은 시각 */
  clearedAt: number | null;
  lastPlayed: number;
}

export type Records = Record<string, LevelRecord>;

const STORAGE_KEY = 'stack-dojo:records:v1';

export function emptyRecord(): LevelRecord {
  return { stars: 0, plays: 0, bestAccuracy: null, bestPps: null, bestCount: 0, clearedAt: null, lastPlayed: 0 };
}

/** 결과 하나를 더한 새 기록. 나아진 항목이 있으면 improved에 이름을 담는다 */
export function addResult(
  records: Records,
  levelId: string,
  result: LevelResult,
  stars: number,
  now: number,
): { records: Records; improved: ('stars' | 'accuracy' | 'pps' | 'count')[] } {
  const old = records[levelId] ?? emptyRecord();
  const next: LevelRecord = { ...old, plays: old.plays + 1, lastPlayed: now };
  const improved: ('stars' | 'accuracy' | 'pps' | 'count')[] = [];
  if (stars > old.stars) {
    next.stars = stars;
    improved.push('stars');
  }
  if (stars > 0 && old.clearedAt === null) next.clearedAt = now;
  if (result.completed) {
    if (old.bestAccuracy === null || result.accuracy > old.bestAccuracy) {
      next.bestAccuracy = result.accuracy;
      if (old.plays > 0) improved.push('accuracy');
    }
    if (old.bestPps === null || result.pps > old.bestPps) {
      next.bestPps = result.pps;
      if (old.plays > 0) improved.push('pps');
    }
  }
  if (result.correct > old.bestCount) {
    next.bestCount = result.correct;
    if (old.plays > 0) improved.push('count');
  }
  return { records: { ...records, [levelId]: next }, improved };
}

export function loadRecords(storage: Storage | undefined = globalThis.localStorage): Records {
  try {
    const raw = storage?.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Records;
    const out: Records = {};
    for (const [id, r] of Object.entries(parsed)) out[id] = { ...emptyRecord(), ...r };
    return out;
  } catch {
    return {};
  }
}

export function saveRecords(records: Records, storage: Storage | undefined = globalThis.localStorage): void {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(records));
  } catch {
    // 저장 공간이 없거나 막혀 있으면 이번 기록만 잃는다
  }
}
