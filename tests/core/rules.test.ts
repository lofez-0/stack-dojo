import { describe, expect, it } from 'vitest';
import { computeAttack, getKicks, splitSurge, type Rotation } from '../../src/core';
import { game } from './helpers';
import { run } from '../../src/core';

const mirrorRot = (r: Rotation) => ((4 - r) % 4) as Rotation;

describe('킥 테이블', () => {
  const pairs: [Rotation, Rotation][] = [
    [0, 1], [1, 0], [1, 2], [2, 1], [2, 3], [3, 2], [3, 0], [0, 3],
  ];

  it('I 블록 SRS+ 킥은 좌우 대칭이다', () => {
    for (const [from, to] of pairs) {
      const mirrored = getKicks('I', mirrorRot(from), mirrorRot(to)).map(([dx, dy]) => [dx === 0 ? 0 : -dx, dy]);
      expect(getKicks('I', from, to)).toEqual(mirrored);
    }
  });

  it('I 블록 SRS+ 0→R 킥은 TETR.IO 값과 같다', () => {
    expect(getKicks('I', 0, 1)).toEqual([[0, 0], [1, 0], [-2, 0], [-2, -1], [1, 2]]);
  });

  it('JLSTZ는 표준 SRS 킥 5개, 180도는 6개, I 180도는 2개, O는 킥 없음', () => {
    for (const [from, to] of pairs) expect(getKicks('T', from, to)).toHaveLength(5);
    expect(getKicks('T', 0, 2)).toHaveLength(6);
    expect(getKicks('S', 1, 3)).toEqual([[0, 0], [1, 0], [1, 2], [1, 1], [0, 2], [0, 1]]);
    expect(getKicks('I', 0, 2)).toEqual([[0, 0], [0, 1]]);
    expect(getKicks('O', 0, 1)).toEqual([[0, 0]]);
  });

  it('벽에 붙은 세로 I를 돌리면 SRS+ 킥으로 벽에서 떨어진다', () => {
    // 왼쪽 벽에 붙인 세로 I (L 상태)를 시계 방향으로: L→0 첫 킥 (+1, 0)
    const s = run(game([], ['I']), [
      { type: 'rotate', dir: 'ccw' },
      { type: 'dash', dx: -1 },
      { type: 'rotate', dir: 'cw' },
    ]).state;
    expect(s.active).toMatchObject({ rot: 0, x: 0 });
  });
});

const atk = (over: Partial<Parameters<typeof computeAttack>[0]>) =>
  computeAttack({ lines: 1, spin: 'none', perfectClear: false, b2b: -1, combo: -1, ...over });

describe('공격량 (TETR.IO 테트라 리그)', () => {
  it('기본 표', () => {
    expect([1, 2, 3, 4].map((lines) => atk({ lines }).attack)).toEqual([0, 1, 2, 4]);
    expect([1, 2, 3].map((lines) => atk({ lines, spin: 'full' }).attack)).toEqual([2, 4, 6]);
    expect([1, 2].map((lines) => atk({ lines, spin: 'mini' }).attack)).toEqual([0, 1]);
  });

  it('B2B는 두 번째 어려운 클리어부터 +1', () => {
    const first = atk({ lines: 2, spin: 'full' });
    expect(first).toMatchObject({ attack: 4, b2b: 0 });
    const second = atk({ lines: 2, spin: 'full', b2b: first.b2b });
    expect(second).toMatchObject({ attack: 5, b2b: 1 });
  });

  it('미니 스핀도 B2B를 이어간다', () => {
    expect(atk({ lines: 1, spin: 'mini', b2b: 3 }).b2b).toBe(4);
  });

  it('스핀 없는 1~3줄은 B2B를 끊고, 4 이상이었으면 서지를 보낸다', () => {
    expect(atk({ lines: 1, b2b: 3 })).toMatchObject({ b2b: -1, surge: [], attack: 0 });
    expect(atk({ lines: 1, b2b: 8 })).toMatchObject({ b2b: -1, surge: [3, 3, 2], attack: 8 });
  });

  it('서지는 세 번에 나눈다', () => {
    expect(splitSurge(4)).toEqual([1, 1, 2]);
    expect(splitSurge(5)).toEqual([2, 2, 1]);
    expect(splitSurge(9)).toEqual([3, 3, 3]);
  });

  it('줄을 못 지우면 콤보는 끊기고 B2B는 유지', () => {
    expect(computeAttack({ lines: 0, spin: 'none', perfectClear: false, b2b: 5, combo: 3 })).toMatchObject({
      combo: -1,
      b2b: 5,
      attack: 0,
    });
  });

  it('콤보: ×(1 + 0.25×콤보), 2콤보부터는 ln(1 + 1.25×콤보)와 큰 쪽', () => {
    // 더블 1줄 × 1.25 = 1.25 → 1
    expect(atk({ lines: 2, combo: 0 }).attack).toBe(1);
    // 싱글 0줄, 콤보 2: ln(1 + 2.5) = 1.25 → 1
    expect(atk({ lines: 1, combo: 1 }).attack).toBe(1);
    // 싱글, 콤보 5: ln(1 + 6.25) ≈ 1.98 → 1
    expect(atk({ lines: 1, combo: 4 }).attack).toBe(1);
    // TSD(4) + B2B(1) = 5, 콤보 4 → 5 × 2 = 10
    expect(atk({ lines: 2, spin: 'full', b2b: 0, combo: 3 }).attack).toBe(10);
  });

  it('퍼펙트 클리어는 5줄을 더하고 B2B를 1 올린다', () => {
    expect(atk({ lines: 1, perfectClear: true })).toMatchObject({ attack: 5, b2b: 0 });
    expect(atk({ lines: 4, perfectClear: true, b2b: 0 })).toMatchObject({ attack: 10, b2b: 1 });
  });

  it('쓰레기 줄을 지운 4줄·스핀은 +1', () => {
    expect(atk({ lines: 4, garbageCleared: 1 }).attack).toBe(5);
    expect(atk({ lines: 2, garbageCleared: 2 }).attack).toBe(1);
  });

  it('게임 진행 중에도 B2B와 공격이 쌓인다', () => {
    const board = ['IIII......', 'III...IIII', 'IIII.IIIII'];
    const tsd = [
      { type: 'rotate', dir: 'cw' },
      { type: 'sonicDrop' },
      { type: 'rotate', dir: 'cw' },
      { type: 'hardDrop' },
    ] as const;
    const { state } = run(game(board, ['T']), [...tsd]);
    expect(state.stats.attack).toBe(4);
    expect(state.b2b).toBe(0);
    // 같은 모양이 쓰레기 줄(X)이면 +1
    const garbage = run(game(board.map((r) => r.replaceAll('I', 'X')), ['T']), [...tsd]).state;
    expect(garbage.stats.attack).toBe(5);
  });
});
