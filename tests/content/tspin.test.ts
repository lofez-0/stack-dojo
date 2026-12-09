import { describe, expect, it } from 'vitest';
import { afterPlace, classifyPlacement, pathText, solvePuzzle } from '../../src/analysis/puzzle';
import { reachablePlacements } from '../../src/analysis/reach';
import { TSPIN_PUZZLES } from '../../src/content/tspin';
import { DEFAULT_RULES } from '../../src/core';
import { TSPIN_LEVELS } from '../../src/levels/tspin';
import { goalName, makeInstance, TSpinSession } from '../../src/modes/tspin';

const rules = DEFAULT_RULES;

describe('T-스핀 퍼즐 자동 검증', () => {
  it('퍼즐이 100개 이상, id가 겹치지 않음', () => {
    expect(TSPIN_PUZZLES.length).toBeGreaterThanOrEqual(100);
    expect(new Set(TSPIN_PUZZLES.map((p) => p.id)).size).toBe(TSPIN_PUZZLES.length);
  });

  it.each(TSPIN_PUZZLES.map((p) => [p.id, p] as const))('%s: 그대로·거울·쓰레기 줄 2개 붙여도 풀린다', (_id, p) => {
    for (const [mirror, garbage] of [[false, 0], [true, 0], [false, 2]] as const) {
      const inst = makeInstance(p, { mirror, garbage, hole: 3 });
      expect(inst.rows.every((r) => r.length === 10)).toBe(true);
      // 그림이 뜻한 자리로 풀리는지 (strict: 풀리면 풀 수 있다는 증명)
      const s = solvePuzzle({ board: inst.board, queue: inst.queue, hold: p.hold, goals: inst.goals }, rules, { prefer: inst.prefer, strict: true });
      expect(s.result, `${mirror ? '거울' : '그대로'} 쓰레기 ${garbage}`).toBe('solved');
    }
  });

  it('슬롯이 완성된 퍼즐은 그림의 t 자리가 바로 정답', () => {
    for (const p of TSPIN_PUZZLES.filter((x) => x.build === 0 && x.goals.length === 1)) {
      const inst = makeInstance(p, { mirror: false, garbage: 0, hole: 0 });
      expect(inst.tCells, p.id).toHaveLength(4);
      const key = inst.tCells.map((c) => c.y * 10 + c.x).sort((a, b) => a - b).join(',');
      const hit = reachablePlacements(inst.board, 'T', rules).find((r) => r.key === key && r.spin === p.goals[0]!.kind && r.lines === p.goals[0]!.lines);
      expect(hit, p.id).toBeDefined();
    }
  });
});

describe('판정 규칙', () => {
  it('목표 T-스핀만 goal, 줄 안 지우면 plain, 나머지는 틀림', () => {
    const tsd = { kind: 'full' as const, lines: 2 };
    expect(classifyPlacement(tsd, 'T', 'full', 2)).toBe('goal');
    expect(classifyPlacement(tsd, 'T', 'full', 1)).toBe('wrong-spin');
    expect(classifyPlacement(tsd, 'T', 'mini', 2)).toBe('wrong-spin');
    expect(classifyPlacement(tsd, 'T', 'none', 2)).toBe('wrong-clear');
    expect(classifyPlacement(tsd, 'I', 'none', 1)).toBe('wrong-clear');
    expect(classifyPlacement(tsd, 'L', 'none', 0)).toBe('plain');
    expect(classifyPlacement(tsd, 'T', 'mini', 0)).toBe('plain');
  });

  it('이름', () => {
    expect(goalName({ kind: 'full', lines: 2 })).toBe('TSD');
    expect(goalName({ kind: 'full', lines: 3 })).toBe('TST');
    expect(goalName({ kind: 'mini', lines: 1 })).toBe('미니 싱글');
  });

  it('입력 글: 이동·회전, 내리기는 묶어서', () => {
    expect(pathText([{ type: 'move', dx: -1 }, { type: 'drop' }, { type: 'drop' }, { type: 'rotate', dir: 'cw' }, { type: 'lock' }])).toBe('← ↓ ↻');
  });

  it('홀드: 큐 맨 앞이 T여도 홀드해 두고 지붕부터', () => {
    const p = TSPIN_PUZZLES.find((x) => x.id === 'tki-3-b1')!;
    const inst = makeInstance(p, { mirror: false, garbage: 0, hole: 0 });
    const s = solvePuzzle({ board: inst.board, queue: ['T', 'Z'], hold: true, goals: inst.goals }, rules, { prefer: inst.prefer });
    expect(s.result).toBe('solved');
    expect(solvePuzzle({ board: inst.board, queue: ['T', 'Z'], hold: false, goals: inst.goals }, rules).result).toBe('impossible');
  });
});

describe('한 번 플레이', () => {
  const level = TSPIN_LEVELS.find((l) => l.no === 4)!;

  /** 지금 판을 풀이대로 놓기 (엔진 대신 판만 따라감) */
  function playSolution(s: TSpinSession) {
    const steps = s.solution;
    expect(steps.length).toBeGreaterThan(0);
    let last;
    let board = s.current.board;
    for (let k = 0; k < steps.length; k++) {
      const st = steps[k]!;
      const r = st.placement;
      board = afterPlace(board, r);
      // 남은 블록은 풀이 차례대로 (홀드 없이)
      last = s.judge(st.type, r.spin, r.lines, { board, rest: steps.slice(k + 1).map((x) => x.type), hold: null });
      expect(last.ok, `${s.current.puzzle.id} ${st.type}`).toBe(true);
    }
    return last!;
  }

  it('풀이대로 놓으면 판이 넘어가고, 개수를 채우면 끝', () => {
    const s = new TSpinSession(level.config, 7, rules);
    for (let i = 0; i < level.config.count!; i++) {
      const j = playSolution(s);
      expect(j.solved).toBe(true);
    }
    expect(s.done).toBe(true);
    expect(s.result(10_000)).toMatchObject({ completed: true, mistakes: 0, accuracy: 1 });
  });

  it('목표가 아닌 줄 삭제는 틀림, failAt이면 실패', () => {
    const l14 = TSPIN_LEVELS.find((l) => l.no === 14)!;
    const s = new TSpinSession(l14.config, 3, rules);
    const j = s.judge('I', 'none', 1, { board: s.current.board, rest: [], hold: null });
    expect(j).toMatchObject({ ok: false, reason: 'wrong-clear', finished: true });
    expect(s.result(1000).completed).toBe(false);
  });

  it('지붕 블록을 엉뚱한 데 두면 막다른 자리', () => {
    const s = new TSpinSession(level.config, 11, rules);
    const inst = s.current;
    const type = inst.queue[0]!;
    // 의도한 칸과 하나도 안 겹치는 가장 높은 자리
    const far = reachablePlacements(inst.board, type, rules)
      .filter((r) => r.lines === 0 && r.cells.every((c) => !inst.prefer.has(c.y * 10 + c.x)))
      .sort((a, b) => Math.max(...b.cells.map((c) => c.y)) - Math.max(...a.cells.map((c) => c.y)))[0]!;
    const board = inst.board.slice();
    for (const c of far.cells) board[c.y * 10 + c.x] = 1;
    const j = s.judge(type, far.spin, 0, { board, rest: inst.queue.slice(1), hold: null });
    // 정말 못 푸는 자리면 dead-end, 아직 풀 수 있으면 통과 — 탐색기 결과와 같아야 한다
    const truth = solvePuzzle({ board, queue: inst.queue.slice(1), hold: true, goals: inst.goals }, rules).result;
    expect(j.ok).toBe(truth !== 'impossible');
  });
});

describe('T-스핀 레벨 (DESIGN.md 5.3)', () => {
  it('14레벨 + 마스터, 등급 차례', () => {
    expect(TSPIN_LEVELS.map((l) => l.no)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 0]);
    const order = ['intro', 'beginner', 'intermediate', 'advanced', 'expert', 'master'];
    const t = TSPIN_LEVELS.map((l) => order.indexOf(l.tier));
    expect(t).toEqual([...t].sort((a, b) => a - b));
  });

  it.each(TSPIN_LEVELS.map((l) => [l.id, l] as const))('%s: 고를 퍼즐이 있고 첫 판에 풀이가 있다', (_id, l) => {
    expect(TSpinSession.pool(l.config).length).toBeGreaterThan(0);
    for (const seed of [1, 2, 3]) expect(new TSpinSession(l.config, seed, rules).solution.length).toBeGreaterThan(0);
  });
});
