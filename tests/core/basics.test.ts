import { describe, expect, it } from 'vitest';
import {
  boardFromRows,
  boardToRows,
  clearLines,
  fillQueue,
  newGame,
  nextBag,
  PIECES,
  pieceCells,
  previews,
  run,
  step,
} from '../../src/core';
import { active, game, rows } from './helpers';

describe('블록 모양', () => {
  it('T는 생성 시 위를 향하고, 시계 방향으로 돌면 오른쪽을 향한다', () => {
    const at = (rot: 0 | 1 | 2 | 3) =>
      pieceCells('T', rot, 0, 2)
        .map((p) => `${p.x},${p.y}`)
        .sort();
    expect(at(0)).toEqual(['0,1', '1,1', '1,2', '2,1']);
    expect(at(1)).toEqual(['1,0', '1,1', '1,2', '2,1']);
    expect(at(2)).toEqual(['0,1', '1,0', '1,1', '2,1']);
    expect(at(3)).toEqual(['0,1', '1,0', '1,1', '1,2']);
  });

  it('I는 4×4 상자 안에서 SRS 위치로 돈다', () => {
    const xs = (rot: 0 | 1 | 2 | 3) => [...new Set(pieceCells('I', rot, 0, 3).map((p) => p.x))];
    const ys = (rot: 0 | 1 | 2 | 3) => [...new Set(pieceCells('I', rot, 0, 3).map((p) => p.y))];
    expect(ys(0)).toEqual([2]);
    expect(xs(1)).toEqual([2]);
    expect(ys(2)).toEqual([1]);
    expect(xs(3)).toEqual([1]);
  });

  it('모든 블록이 3~6열, 보이는 판에서 한 줄 띄운 21행부터 나타난다 (TETR.IO)', () => {
    for (const type of PIECES) {
      const s = newGame({ queue: [type] });
      const cells = pieceCells(type, 0, active(s).x, active(s).y);
      expect(Math.min(...cells.map((c) => c.x))).toBeGreaterThanOrEqual(3);
      expect(Math.max(...cells.map((c) => c.x))).toBeLessThanOrEqual(6);
      expect(Math.min(...cells.map((c) => c.y))).toBe(21);
    }
  });
});

describe('보드', () => {
  it('문자 격자로 만들고 되돌릴 수 있다', () => {
    const grid = ['L..ZZ.S...', 'L...ZZSSOO', 'LL.IIIISOO'];
    expect(boardToRows(boardFromRows(grid))).toEqual(grid);
  });

  it('꽉 찬 줄만 지우고 위 줄을 내린다', () => {
    const { board, lines } = clearLines(boardFromRows(['T.........', 'XXXXXXXXXX', 'X.XXXXXXXX']));
    expect(lines).toBe(1);
    expect(boardToRows(board)).toEqual(['T.........', 'X.XXXXXXXX']);
  });
});

describe('7-bag', () => {
  it('가방마다 7종이 한 번씩 나온다', () => {
    let s = 123;
    for (let i = 0; i < 50; i++) {
      const [bag, next] = nextBag(s);
      expect([...bag].sort()).toEqual([...PIECES].sort());
      s = next;
    }
  });

  it('같은 시드면 같은 순서', () => {
    expect(fillQueue([], 42, 21)[0]).toEqual(fillQueue([], 42, 21)[0]);
    expect(fillQueue([], 42, 21)[0]).not.toEqual(fillQueue([], 43, 21)[0]);
  });

  it('미리보기는 항상 5개 이상 채워져 있다', () => {
    let s = newGame({ seed: 7 });
    for (let i = 0; i < 30; i++) {
      expect(previews(s)).toHaveLength(5);
      s = step(s, { type: 'hardDrop' }).state;
      if (s.over) break;
    }
  });
});

describe('이동과 드롭', () => {
  it('대시는 벽까지 간다', () => {
    const s = run(game([], ['T']), [{ type: 'dash', dx: -1 }]).state;
    expect(active(s).x).toBe(0);
    const r = run(game([], ['I']), [{ type: 'dash', dx: 1 }]).state;
    expect(active(r).x).toBe(6);
  });

  it('하드 드롭하면 바닥에 놓인다', () => {
    const s = run(game([], ['O', 'T']), [{ type: 'hardDrop' }]).state;
    expect(rows(s)).toEqual(['....OO....', '....OO....']);
    expect(active(s).type).toBe('T');
    expect(s.stats.pieces).toBe(1);
  });

  it('막히면 움직이지 않고 ok=false', () => {
    const s = run(game([], ['T']), [{ type: 'dash', dx: -1 }]).state;
    expect(step(s, { type: 'move', dx: -1 }).ok).toBe(false);
  });

  it('공중에서는 lock할 수 없다', () => {
    expect(step(game([], ['T']), { type: 'lock' }).ok).toBe(false);
  });

  it('생성 자리가 막히면 게임 오버', () => {
    const full = Array.from({ length: 21 }, () => 'XXXX.XXXXX');
    const s = step(game(full, ['T', 'T']), { type: 'hardDrop' }).state;
    expect(s.over).toBe(true);
  });
});

describe('홀드', () => {
  it('처음 홀드하면 다음 블록이 나오고, 한 블록에 한 번만 된다', () => {
    let s = game([], ['T', 'I', 'O']);
    s = step(s, { type: 'hold' }).state;
    expect(s.hold).toBe('T');
    expect(active(s).type).toBe('I');
    expect(step(s, { type: 'hold' }).ok).toBe(false);
  });

  it('홀드한 블록과 바꾸고, 놓으면 다시 홀드할 수 있다', () => {
    let s = game([], ['T', 'I', 'O']);
    s = run(s, [{ type: 'hold' }, { type: 'hardDrop' }, { type: 'hold' }]).state;
    expect(active(s).type).toBe('T');
    expect(s.hold).toBe('O');
  });

  it('고정 큐가 끝나도 홀드에 블록이 있으면 그 블록이 나온다', () => {
    const s = run(game([], ['T', 'I']), [{ type: 'hold' }, { type: 'hardDrop' }]).state;
    expect(active(s).type).toBe('T');
  });
});
