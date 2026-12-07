import { describe, expect, it } from 'vitest';
import { boardFromRows, newGame, type PieceType } from '../../src/core';
import { Runner } from '../../src/runtime/runner';
import { DEFAULT_HANDLING, FRAME_MS, type Handling } from '../../src/settings';

function runner(queue: PieceType[] = ['T', 'O', 'I', 'L', 'J', 'S', 'Z'], handling: Partial<Handling> = {}, rows: string[] = []) {
  return new Runner({
    handling: { ...DEFAULT_HANDLING, ...handling },
    makeGame: () => newGame({ queue, board: boardFromRows(rows) }),
  });
}

const F = FRAME_MS;

describe('좌우 이동 (DAS / ARR)', () => {
  it('누르는 순간 한 칸, DAS 전에는 더 안 움직인다', () => {
    const r = runner();
    r.press('left', 0);
    expect(r.state.active?.x).toBe(2);
    r.update(9 * F);
    expect(r.state.active?.x).toBe(2);
  });

  it('DAS가 지나면 ARR 간격으로 반복', () => {
    const r = runner(undefined, { das: 10, arr: 2 });
    r.press('left', 0);
    r.update(10 * F); // DAS 도달 → 한 칸
    expect(r.state.active?.x).toBe(1);
    r.update(12 * F); // ARR 2프레임 뒤 → 한 칸 더
    expect(r.state.active?.x).toBe(0);
  });

  it('ARR 0이면 DAS 뒤 바로 벽까지', () => {
    const r = runner(undefined, { das: 8, arr: 0 });
    r.press('right', 0);
    r.update(8 * F);
    expect(r.state.active?.x).toBe(7);
  });

  it('반대 방향을 누르면 그쪽이 우선, 떼면 원래 방향으로 다시 DAS', () => {
    const r = runner(undefined, { das: 10, arr: 0 });
    r.press('left', 0);
    r.press('right', 1);
    expect(r.state.active?.x).toBe(3);
    r.release('right', 2);
    r.update(2 + 9 * F);
    expect(r.state.active?.x).toBe(3);
    r.update(2 + 10 * F);
    expect(r.state.active?.x).toBe(0);
  });

  it('DAS가 찬 채로 다음 블록이 나오면 그 블록도 바로 밀린다', () => {
    const r = runner(['T', 'O'], { das: 10, arr: 0 });
    r.press('left', 0);
    r.update(10 * F);
    r.press('hardDrop', 11 * F);
    expect(r.state.active?.type).toBe('O');
    r.update(12 * F);
    expect(r.state.active?.x).toBe(-1); // O 상자는 왼쪽 한 칸이 빈 칸
  });
});

describe('낙하와 고정', () => {
  it('중력 0.02이면 50프레임에 한 칸', () => {
    const r = runner();
    const y0 = r.state.active!.y;
    r.update(0);
    r.update(49 * F);
    expect(r.state.active?.y).toBe(y0);
    r.update(50.5 * F);
    expect(r.state.active?.y).toBe(y0 - 1);
  });

  it('소프트 드롭 SDF 6: 프레임당 0.3칸', () => {
    const r = runner(undefined, { sdf: 6 });
    const y0 = r.state.active!.y;
    r.press('softDrop', 0);
    r.update(10 * F);
    expect(y0 - r.state.active!.y).toBe(3);
  });

  it('SDF 41이면 바로 바닥까지 (고정은 안 함)', () => {
    const r = runner(undefined, { sdf: 41 });
    r.press('softDrop', 0);
    expect(r.state.active?.y).toBe(1);
    expect(r.state.stats.pieces).toBe(0);
  });

  it('바닥에 닿으면 0.5초 뒤 고정', () => {
    const r = runner(undefined, { sdf: 41 });
    r.press('softDrop', 0);
    r.update(499);
    expect(r.state.stats.pieces).toBe(0);
    r.update(500);
    expect(r.state.stats.pieces).toBe(1);
  });

  it('바닥에서 움직이면 락 딜레이가 다시 늘어나고, 15번째 리셋에서 바로 고정', () => {
    const r = runner(undefined, { sdf: 41 });
    r.press('softDrop', 0);
    let t = 0;
    for (let i = 0; i < 14; i++) {
      t += 400;
      r.press(i % 2 ? 'left' : 'right', t);
      r.release(i % 2 ? 'left' : 'right', t + 1);
    }
    expect(r.state.stats.pieces).toBe(0); // 400ms마다 움직여서 5.6초 동안 버팀
    t += 400;
    r.press('left', t);
    expect(r.state.stats.pieces).toBe(1);
  });
});

describe('되돌리기·다시 시작', () => {
  it('되돌리면 마지막에 놓은 블록이 생성 자리로 돌아온다', () => {
    const r = runner(['T', 'O', 'I']);
    r.press('hardDrop', 0);
    r.press('hardDrop', 10);
    expect(r.state.stats.pieces).toBe(2);
    expect(r.undo(20)).toBe(true);
    expect(r.state.stats.pieces).toBe(1);
    expect(r.state.active?.type).toBe('O');
    expect(r.undo(30)).toBe(true);
    expect(r.state.active?.type).toBe('T');
    expect(r.undo(40)).toBe(false);
  });

  it('홀드한 뒤 놓은 블록을 되돌리면 홀드 전으로 돌아간다', () => {
    const r = runner(['T', 'O', 'I']);
    r.press('hold', 0);
    r.press('hardDrop', 10);
    r.undo(20);
    expect(r.state.active?.type).toBe('T');
    expect(r.state.hold).toBeNull();
  });

  it('다시 시작하면 통계가 초기화된다', () => {
    const r = runner();
    r.press('hardDrop', 100);
    r.restart(200);
    expect(r.state.stats.pieces).toBe(0);
    expect(r.startTime).toBeNull();
    expect(r.canUndo()).toBe(false);
  });
});

describe('블록별 입력 수 (파이네스 판정용)', () => {
  it('이동·회전·소프트 드롭은 세고 하드 드롭은 안 센다, 놓을 때 placedInputs로 넘긴다', () => {
    const r = runner();
    let seen = -1;
    r.on((e, run) => {
      if (e.type === 'place') seen = run.placedInputs;
    });
    r.press('left', 0);
    r.release('left', 1);
    r.press('rotateCW', 2);
    r.press('rotateCW', 3);
    expect(r.pieceInputs).toBe(3);
    r.press('hardDrop', 4);
    expect(seen).toBe(3);
    expect(r.pieceInputs).toBe(0);
  });

  it('DAS로 끝까지 밀어도 누른 건 한 번', () => {
    const r = runner(undefined, { das: 8, arr: 0 });
    r.press('left', 0);
    r.update(8 * F);
    expect(r.state.active?.x).toBe(0);
    expect(r.pieceInputs).toBe(1);
  });

  it('판을 바꾸면 되돌리기 기록과 입력 수는 비우고 시계는 이어진다', () => {
    const r = runner();
    r.press('left', 0);
    r.press('hardDrop', 10);
    r.press('right', 20);
    r.replaceState(newGame({ queue: ['O'] }), 30);
    expect(r.state.active?.type).toBe('O');
    expect(r.canUndo()).toBe(false);
    expect(r.pieceInputs).toBe(0);
    expect(r.startTime).toBe(0);
  });
});
