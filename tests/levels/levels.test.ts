import { describe, expect, it } from 'vitest';
import { needs180 } from '../../src/analysis/finesse';
import { BOARD_WIDTH, isRowFull } from '../../src/core';
import { FINESSE_LEVELS, finesseLevel } from '../../src/levels/finesse';
import { addResult, loadRecords, saveRecords, type Records } from '../../src/levels/records';
import { starsFor, type LevelResult } from '../../src/levels/types';
import { FinesseSession } from '../../src/modes/finesse';

const result = (over: Partial<LevelResult> = {}): LevelResult => ({
  completed: true,
  pieces: 20,
  correct: 19,
  mistakes: 1,
  accuracy: 0.95,
  pps: 1.2,
  timeMs: 16_000,
  ...over,
});

function memoryStorage(): Storage {
  const m = new Map<string, string>();
  return {
    get length() {
      return m.size;
    },
    clear: () => m.clear(),
    getItem: (k) => m.get(k) ?? null,
    key: (i) => [...m.keys()][i] ?? null,
    removeItem: (k) => void m.delete(k),
    setItem: (k, v) => void m.set(k, v),
  };
}

/** 목표에 최소 입력으로 계속 놓는다 */
function playPerfect(s: FinesseSession, max = 300) {
  for (let i = 0; i < max && !s.done; i++) s.judge(s.task.target.cells, s.task.target.path.length);
}

describe('별 계산', () => {
  const rules = [{ accuracy: 0.9 }, { accuracy: 0.95, pps: 1 }, { accuracy: 1, pps: 1.5 }];

  it('기준을 앞에서부터 넘은 만큼', () => {
    expect(starsFor(result({ accuracy: 0.85 }), rules)).toBe(0);
    expect(starsFor(result({ accuracy: 0.9, pps: 3 }), rules)).toBe(1);
    expect(starsFor(result({ accuracy: 0.95, pps: 1.2 }), rules)).toBe(2);
    expect(starsFor(result({ accuracy: 1, pps: 1.5 }), rules)).toBe(3);
  });

  it('★2를 못 넘으면 ★3 조건을 넘어도 ★1', () => {
    const odd = [{ accuracy: 0.9 }, { pps: 5 }, { accuracy: 0.9 }];
    expect(starsFor(result(), odd)).toBe(1);
  });

  it('끝까지 못 마치면 0, 실수 횟수 기준', () => {
    expect(starsFor(result({ completed: false, accuracy: 1 }), rules)).toBe(0);
    expect(starsFor(result({ mistakes: 2 }), [{ pps: 1 }, { maxMistakes: 1 }])).toBe(1);
  });
});

describe('기록 저장', () => {
  it('최고 별·정확도·PPS·개수를 남기고 횟수를 센다', () => {
    let r: Records = {};
    r = addResult(r, 'a', result({ accuracy: 0.9, pps: 2 }), 1, 100).records;
    const second = addResult(r, 'a', result({ accuracy: 0.95, pps: 1, correct: 30 }), 2, 200);
    r = second.records;
    expect(r.a).toMatchObject({ stars: 2, plays: 2, bestAccuracy: 0.95, bestPps: 2, bestCount: 30, clearedAt: 100, lastPlayed: 200 });
    expect(second.improved).toEqual(['stars', 'accuracy', 'count']);
    // 별이 낮은 판은 최고 별을 내리지 않는다
    r = addResult(r, 'a', result({ accuracy: 0.5 }), 0, 300).records;
    expect(r.a!.stars).toBe(2);
  });

  it('실패한 판은 정확도·PPS 최고 기록에 넣지 않는다', () => {
    const r = addResult({}, 'a', result({ completed: false, accuracy: 1, pps: 9 }), 0, 1).records;
    expect(r.a).toMatchObject({ bestAccuracy: null, bestPps: null, plays: 1, clearedAt: null });
  });

  it('저장하고 다시 읽는다, 깨진 값이면 빈 기록', () => {
    const storage = memoryStorage();
    const r = addResult({}, 'finesse-1', result(), 2, 5).records;
    saveRecords(r, storage);
    expect(loadRecords(storage)).toEqual(r);
    storage.setItem('stack-dojo:records:v1', '{broken');
    expect(loadRecords(storage)).toEqual({});
  });
});

describe('파이네스 레벨 데이터', () => {
  it('12레벨 + 마스터, id가 겹치지 않는다', () => {
    expect(FINESSE_LEVELS.map((l) => l.no)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 0]);
    expect(new Set(FINESSE_LEVELS.map((l) => l.id)).size).toBe(FINESSE_LEVELS.length);
    expect(finesseLevel('finesse-master')?.config.count).toBeNull();
  });

  it('레벨마다 별 기준 3개, 뒤로 갈수록 어려워진다', () => {
    for (const l of FINESSE_LEVELS.filter((x) => x.no > 0)) {
      expect(l.stars, l.id).toHaveLength(3);
      for (let i = 1; i < 3; i++) {
        const a = l.stars[i - 1]!;
        const b = l.stars[i]!;
        expect(b.accuracy ?? 1, l.id).toBeGreaterThanOrEqual(a.accuracy ?? 0);
        expect(b.pps ?? 99, l.id).toBeGreaterThanOrEqual(a.pps ?? 0);
      }
    }
  });
});

describe('파이네스 한 판', () => {
  const l1 = finesseLevel('finesse-1')!;

  it('같은 시드면 같은 목표가 같은 순서로 나온다', () => {
    const a = new FinesseSession(l1, 7, true);
    const b = new FinesseSession(l1, 7, true);
    for (let i = 0; i < 10; i++) {
      expect(a.task.target.key).toBe(b.task.target.key);
      a.judge(a.task.target.cells, 0);
      b.judge(b.task.target.cells, 0);
    }
  });

  it('최소 입력이면 정답, 더 누르면 실수, 다른 자리면 실수', () => {
    const s = new FinesseSession(finesseLevel('finesse-7')!, 1, true);
    const t = s.task.target;
    expect(s.judge(t.cells, t.path.length).ok).toBe(true);
    const t2 = s.task.target;
    expect(s.judge(t2.cells, t2.path.length + 1)).toMatchObject({ onTarget: true, ok: false });
    const wrong = s.task.target.cells.map((c) => ({ x: (c.x + 5) % BOARD_WIDTH, y: c.y }));
    expect(s.judge(wrong, 0)).toMatchObject({ onTarget: false, ok: false });
    expect(s.result(3000)).toMatchObject({ pieces: 3, correct: 1, mistakes: 2, pps: 1 });
  });

  it('입문·초급은 틀리면 같은 목표를 다시, 연속 레벨은 다음으로', () => {
    const retry = new FinesseSession(l1, 3, true);
    const key = retry.task.target.key;
    retry.judge(retry.task.target.cells, 9);
    expect(retry.task.target.key).toBe(key);

    const go = new FinesseSession(finesseLevel('finesse-7')!, 3, true);
    const first = go.task;
    go.judge(go.task.target.cells, 9);
    expect(go.task).not.toBe(first);
  });

  it('개수를 채우면 끝나고, 실수 한도에 닿으면 실패', () => {
    const s = new FinesseSession(l1, 2, true);
    playPerfect(s);
    expect(s.result(10_000)).toMatchObject({ completed: true, pieces: 20, accuracy: 1, pps: 2 });

    const nine = new FinesseSession(finesseLevel('finesse-9')!, 2, true);
    for (let i = 0; i < 3; i++) nine.judge([], 0);
    expect(nine.done && nine.failed).toBe(true);
    expect(nine.result(1000).completed).toBe(false);
  });

  it('마스터는 틀릴 때까지 계속, 틀려서 끝나도 완료로 친다', () => {
    const m = new FinesseSession(finesseLevel('finesse-master')!, 4, true);
    playPerfect(m, 150);
    expect(m.done).toBe(false);
    m.judge([], 0);
    expect(m.result(1000)).toMatchObject({ completed: true, correct: 150 });
  });

  it('180도 레벨은 180도 회전이 있어야 가장 짧은 자리만 낸다', () => {
    const s = new FinesseSession(finesseLevel('finesse-6')!, 5, false);
    expect(s.allow180).toBe(true);
    for (let i = 0; i < 30; i++) {
      expect(needs180(s.task.board, s.task.target)).toBe(true);
      s.judge(s.task.target.cells, s.task.target.path.length);
    }
  });

  it('쌓인 판은 4줄 이하이고 꽉 찬 줄이 없다', () => {
    const s = new FinesseSession(finesseLevel('finesse-10')!, 6, true);
    for (let i = 0; i < 40; i++) {
      for (let y = 0; y < 6; y++) expect(isRowFull(s.task.board, y)).toBe(false);
      expect(s.task.board.slice(4 * BOARD_WIDTH).every((v) => v === 0)).toBe(true);
      s.judge(s.task.target.cells, s.task.target.path.length);
    }
  });

  it.each(FINESSE_LEVELS.map((l) => [l.id, l] as const))('%s: 끝까지 목표가 끊기지 않는다', (_id, level) => {
    const s = new FinesseSession(level, 11, true);
    playPerfect(s, 120);
    expect(s.correct).toBe(s.pieces);
    expect(s.pieces).toBe(Math.min(level.config.count ?? 120, 120));
  });
});
