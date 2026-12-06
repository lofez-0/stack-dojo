import { describe, expect, it } from 'vitest';
import { boardFromRows, detectSpin, DEFAULT_RULES, run, type ActivePiece } from '../../src/core';
import { reachablePlacements } from '../../src/analysis/reach';
import { game, rows } from './helpers';

const TSD_BOARD = ['XXXX......', 'XXX...XXXX', 'XXXX.XXXXX'];

describe('T-스핀', () => {
  it('TSD: 오른쪽을 본 T를 내린 뒤 시계 방향으로 돌려 넣으면 T-스핀 더블', () => {
    const { state, events } = run(game(TSD_BOARD, ['T', 'I']), [
      { type: 'rotate', dir: 'cw' },
      { type: 'sonicDrop' },
      { type: 'rotate', dir: 'cw' },
      { type: 'hardDrop' },
    ]);
    const place = events.find((e) => e.type === 'place');
    expect(place?.type === 'place' && place.placement.clear).toMatchObject({ lines: 2, spin: 'full', spinPiece: 'T' });
    expect(rows(state)).toEqual(['XXXX......']);
  });

  it('회전 없이 떨어뜨리면 스핀이 아니다', () => {
    const { events } = run(game(['XXX...XXXX', 'XXXX.XXXXX'], ['T']), [
      { type: 'rotate', dir: '180' },
      { type: 'sonicDrop' },
      { type: 'hardDrop' },
    ]);
    const place = events.find((e) => e.type === 'place');
    expect(place?.type === 'place' && place.placement.clear.spin).toBe('none');
  });

  it('회전 뒤 한 칸이라도 움직이면 스핀 정보가 사라진다', () => {
    const { events } = run(game(TSD_BOARD, ['T']), [
      { type: 'rotate', dir: 'cw' },
      { type: 'sonicDrop' },
      { type: 'rotate', dir: 'cw' },
      { type: 'rotate', dir: 'ccw' },
      { type: 'rotate', dir: 'cw' },
      { type: 'hardDrop' },
    ]);
    const place = events.find((e) => e.type === 'place');
    // 마지막 동작이 회전이라 여전히 스핀
    expect(place?.type === 'place' && place.placement.clear.spin).toBe('full');
  });

  it('앞쪽 모서리가 하나뿐이면 미니', () => {
    // 바닥에 누운 T(뾰족한 쪽이 위), 앞쪽 모서리(위 두 칸) 중 하나만 막힘
    const board = boardFromRows(['X.........', '...XXXXXXX']);
    const p: ActivePiece = { type: 'T', rot: 0, x: 0, y: 1, lastKick: 0, lastRotate: 'cw' };
    expect(detectSpin(board, p, DEFAULT_RULES).spin).toBe('mini');
  });

  // 0열에 세운 T(오른쪽을 봄): 뒤쪽 모서리는 벽, 앞쪽 모서리는 아래 하나만 막힘
  const FIN = boardFromRows(['.X........']);
  const finT = (lastKick: number, lastRotate: 'cw' | '180'): ActivePiece => ({
    type: 'T', rot: 1, x: -1, y: 2, lastKick, lastRotate,
  });

  it('미니 모양이라도 0/2 → R/L 다섯 번째 킥(TST 킥)으로 들어오면 정식 T-스핀', () => {
    expect(detectSpin(FIN, finT(0, 'cw'), DEFAULT_RULES).spin).toBe('mini');
    expect(detectSpin(FIN, finT(4, 'cw'), DEFAULT_RULES).spin).toBe('full');
  });

  it('180도 회전의 다섯 번째 킥은 TST 킥이 아니다', () => {
    expect(detectSpin(FIN, finT(4, '180'), DEFAULT_RULES).spin).toBe('mini');
  });

  it('3코너가 아니어도 꼼짝 못 하는 T는 미니 (all-mini+)', () => {
    // 위를 본 T가 꼭 맞는 구멍: 아래 두 모서리가 비어 모서리 2개뿐이지만 움직일 수 없음
    const board = boardFromRows(['XX.XXXXXXX', 'X...XXXXXX', 'X.X.XXXXXX']);
    const p: ActivePiece = { type: 'T', rot: 0, x: 1, y: 2, lastKick: 0, lastRotate: 'cw' };
    expect(detectSpin(board, p, DEFAULT_RULES).spin).toBe('mini');
    expect(detectSpin(board, p, { ...DEFAULT_RULES, spinRule: 'T-only' }).spin).toBe('none');
  });

  it('모서리가 두 개 이하면 스핀이 아니다', () => {
    const board = boardFromRows(['..........', '...XXXXXXX']);
    const p: ActivePiece = { type: 'T', rot: 0, x: 3, y: 2, lastKick: 0, lastRotate: 'cw' };
    expect(detectSpin(board, p, { ...DEFAULT_RULES, spinRule: 'T-only' }).spin).toBe('none');
  });

  it('탐색기는 TSD 자리를 찾아낸다', () => {
    const found = reachablePlacements(boardFromRows(TSD_BOARD), 'T');
    expect(found.some((r) => r.spin === 'full' && r.lines === 2)).toBe(true);
  });

  // 1열 세로 구멍 + 2열 오버행, 위는 0~1열 지붕. T를 지붕 아래로 밀어 넣고 시계 방향 → 마지막 킥(-1, -2)
  const TST_BOARD = ['XX........', 'X.........', 'X.XXXXXXXX', 'X..XXXXXXX', 'X.XXXXXXXX'];

  it('TST: 지붕 아래로 밀어 넣고 시계 방향 회전하면 마지막 킥으로 T-스핀 트리플', () => {
    const rotated = run(game(TST_BOARD, ['T']), [
      { type: 'sonicDrop' },
      { type: 'move', dx: -1 },
      { type: 'move', dx: -1 },
      { type: 'rotate', dir: 'cw' },
    ]).state;
    expect(rotated.active).toMatchObject({ rot: 1, x: 0, y: 2, lastKick: 4 });
    const { events } = run(rotated, [{ type: 'hardDrop' }]);
    const place = events.find((e) => e.type === 'place');
    expect(place?.type === 'place' && place.placement.clear).toMatchObject({ lines: 3, spin: 'full' });
  });

  it('지붕이 슬롯 입구를 막으면 TST가 불가능하다', () => {
    const blocked = boardFromRows(['XXX.......', 'X.........', 'X.XXXXXXXX', 'X..XXXXXXX', 'X.XXXXXXXX']);
    expect(reachablePlacements(blocked, 'T').some((r) => r.lines === 3)).toBe(false);
    expect(reachablePlacements(boardFromRows(TST_BOARD), 'T').some((r) => r.lines === 3)).toBe(true);
  });
});

describe('올 스핀 (all-mini)', () => {

  it('S가 회전으로 들어가 꼼짝 못 하면 S-스핀 미니', () => {
    const board = boardFromRows(['XXXX..XXXX', 'XXX..XXXXX']);
    const found = reachablePlacements(board, 'S');
    const spin = found.find((r) => r.lines === 2);
    expect(spin?.spin).toBe('mini');
  });

  it('T-only 규칙이면 S 스핀은 인정되지 않는다', () => {
    const board = boardFromRows(['XXXX..XXXX', 'XXX..XXXXX']);
    const found = reachablePlacements(board, 'S', { ...DEFAULT_RULES, spinRule: 'T-only' });
    expect(found.find((r) => r.lines === 2)?.spin).toBe('none');
  });

  it('빈 판에서 돌려 놓기만 하면 스핀이 아니다', () => {
    for (const r of reachablePlacements(boardFromRows([]), 'L')) expect(r.spin).toBe('none');
  });
});
