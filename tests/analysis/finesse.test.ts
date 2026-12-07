import { describe, expect, it } from 'vitest';
import { finesseTargets, needs180, type FinesseKey } from '../../src/analysis/finesse';
import { cellsKey, createBoard, newGame, PIECES, step, type Action, type PieceType } from '../../src/core';

const TO_ACTION: Record<FinesseKey, Action> = {
  L: { type: 'move', dx: -1 },
  R: { type: 'move', dx: 1 },
  DL: { type: 'dash', dx: -1 },
  DR: { type: 'dash', dx: 1 },
  CW: { type: 'rotate', dir: 'cw' },
  CCW: { type: 'rotate', dir: 'ccw' },
  R180: { type: 'rotate', dir: '180' },
};

/** 엔진(step)으로 입력을 넣고 하드 드롭했을 때 놓인 칸 */
function placeWith(type: PieceType, keys: FinesseKey[], allow180: boolean): string {
  let s = newGame({ queue: [type], rules: { allow180 } });
  for (const k of keys) s = step(s, TO_ACTION[k]).state;
  const r = step(s, { type: 'hardDrop' });
  const place = r.events.find((e) => e.type === 'place');
  if (!place || place.type !== 'place') throw new Error('not placed');
  return cellsKey(place.placement.cells);
}

/** 탐색과 따로, 길이 maxLen 이하의 입력을 전부 엔진으로 넣어 자리별 최소 길이를 구한다 */
function bruteForce(type: PieceType, allow180: boolean, maxLen: number): Map<string, number> {
  const keys: FinesseKey[] = ['L', 'R', 'DL', 'DR', 'CW', 'CCW', ...(allow180 ? (['R180'] as const) : [])];
  const best = new Map<string, number>();
  const walk = (seq: FinesseKey[]) => {
    const key = placeWith(type, seq, allow180);
    if (!best.has(key) || best.get(key)! > seq.length) best.set(key, seq.length);
    if (seq.length === maxLen) return;
    for (const k of keys) walk([...seq, k]);
  };
  walk([]);
  return best;
}

/** 빈 판에서 블록마다 놓을 수 있는 자리 수 (칸 기준) */
const PLACEMENTS: Record<PieceType, number> = { I: 17, O: 9, T: 34, S: 17, Z: 17, J: 34, L: 34 };

describe('파이네스 최소 입력', () => {
  for (const allow180 of [true, false]) {
    describe(allow180 ? '180도 회전 허용' : '180도 회전 없음', () => {
      it.each([...PIECES])('%s: 모든 자리의 최소 입력이 전수 탐색과 같다', (type) => {
        const targets = finesseTargets(createBoard(), type, allow180);
        expect(targets).toHaveLength(PLACEMENTS[type]);
        const maxLen = Math.max(...targets.map((t) => t.path.length));
        expect(maxLen).toBeLessThanOrEqual(allow180 ? 3 : 4);

        const brute = bruteForce(type, allow180, maxLen);
        expect(brute.size).toBe(targets.length);
        for (const t of targets) {
          // 경로를 엔진에 넣으면 정말 그 자리에 놓이고, 더 짧은 입력은 없다
          expect(placeWith(type, t.path, allow180), `${type} ${t.path.join(' ')}`).toBe(t.key);
          expect(t.path.length, `${type} ${t.key}`).toBe(brute.get(t.key));
        }
      });
    });
  }

  it('O: 열마다 알려진 표와 같다 (⇤ / ⇤→ / ←← / ← / 0 / → / →→ / ⇥← / ⇥)', () => {
    const targets = finesseTargets(createBoard(), 'O');
    const byCol = targets.map((t) => [Math.min(...t.cells.map((c) => c.x)), t.path.length]).sort((a, b) => a[0]! - b[0]!);
    expect(byCol.map(([, n]) => n)).toEqual([1, 2, 2, 1, 0, 1, 2, 2, 1]);
  });

  it('I 가로: 열마다 알려진 표와 같다', () => {
    const flat = finesseTargets(createBoard(), 'I').filter((t) => new Set(t.cells.map((c) => c.y)).size === 1);
    const byCol = flat.map((t) => [Math.min(...t.cells.map((c) => c.x)), t.path.length]).sort((a, b) => a[0]! - b[0]!);
    expect(byCol.map(([, n]) => n)).toEqual([1, 2, 1, 0, 1, 2, 1]);
  });

  it('생성 자리 그대로면 입력 0, T를 뒤집은 자리는 180 한 번', () => {
    const t = finesseTargets(createBoard(), 'T');
    expect(t.find((x) => x.piece.rot === 0 && x.piece.x === 3)?.path).toEqual([]);
    const flipped = t.find((x) => x.piece.rot === 2 && x.piece.x === 3)!;
    expect(flipped.path).toEqual(['R180']);
    expect(needs180(createBoard(), flipped)).toBe(true);
  });
});
