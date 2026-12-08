import { describe, expect, it } from 'vitest';
import { reachablePlacements } from '../../src/analysis/reach';
import { DEFAULT_RULES, type PieceType } from '../../src/core';
import { OPENERS } from '../../src/data/openers';
import { OPENER_LEVELS } from '../../src/levels/openers';
import { canFinish, findBuildOrder, fitsTarget, mirrorRows, OpenerSession, parseOpener, reachableRestingKeys } from '../../src/modes/opener';
import { PIECES } from '../../src/core';

const rules = DEFAULT_RULES;
const TKI = ['L..ZZ.S...', 'LtttZZSSOO', 'LLtIIIISOO'];

/** 큐 맨 앞 블록을 목표에 맞고 끝까지 쌓을 수 있는 자리에 놓는다 (홀드 없이) */
function placeNext(s: OpenerSession, queue: PieceType[]) {
  const type = queue.shift()!;
  const moves = reachablePlacements(s.board, type, rules).filter((r) =>
    s.building ? fitsTarget(s.spec, s.board, type, r.cells) : r.key === s.spec.slot?.key,
  );
  const j = s.judge(type, moves[0]!.cells, [...queue], null, rules);
  expect(j.ok, `${type} 판정`).toBe(true);
  return j;
}

describe('판 그림 풀기', () => {
  it('대문자는 목표, 소문자는 스핀 자리, 블록 개수', () => {
    const spec = parseOpener(TKI);
    expect(spec.counts).toMatchObject({ L: 1, Z: 1, S: 1, O: 1, I: 1, T: 0, J: 0 });
    expect(spec.slot?.type).toBe('T');
    expect(spec.slot?.cells).toHaveLength(4);
  });

  it('거울: 줄을 뒤집고 S↔Z, J↔L (소문자도)', () => {
    expect(mirrorRows(['LtZs......'])).toEqual(['......zStJ']);
    expect(mirrorRows(mirrorRows(TKI))).toEqual(TKI);
  });

  it('X는 처음부터 깔린 회색 칸', () => {
    const spec = parseOpener(['X.........', 'XIIII.....']);
    expect(spec.initial[0]).toBe(8);
    expect(spec.initial[10]).toBe(8);
    expect(spec.counts.I).toBe(1);
  });
});

describe('빠른 도달 판정', () => {
  it('엔진 BFS(reachablePlacements)와 같은 자리들 — 여러 오프너의 절반쯤 쌓은 판, 180도 켬·끔', () => {
    for (const o of OPENERS.filter((_, i) => i % 4 === 0)) {
      const spec = parseOpener(o.rows);
      // 아래 절반 줄만 채운 판 (빈칸·지붕이 섞인 모양)
      const board = spec.initial.slice();
      const half = Math.ceil(o.rows.length / 2);
      for (let i = 0; i < half * 10; i++) if (spec.target[i]) board[i] = spec.target[i]!;
      for (const rs of [rules, { ...rules, allow180: !rules.allow180 }]) {
        for (const type of PIECES) {
          const engine = new Set(reachablePlacements(board, type, rs).map((r) => r.key));
          expect([...reachableRestingKeys(board, type, rs)].sort(), `${o.id} ${type} 180=${rs.allow180}`).toEqual([...engine].sort());
        }
      }
    }
  });
});

describe('쌓는 순서', () => {
  it('TKI-3: 5개를 쌓고 T로 마무리', () => {
    const order = findBuildOrder(parseOpener(TKI), rules)!;
    expect(order).toHaveLength(6);
    expect(order.at(-1)).toBe('T');
    expect([...order].sort()).toEqual(['I', 'L', 'O', 'S', 'T', 'Z']);
  });

  it('갈 수 없는 모양이면 null (J 색으로 칠한 L 모양)', () => {
    expect(findBuildOrder(parseOpener(['J.........', 'J.........', 'JJ........']), rules)).toBeNull();
  });

  it.each(OPENERS.map((o) => [o.id, o.rows] as const))('%s: 그대로·거울 모두 쌓을 수 있다', (_id, rows) => {
    expect(findBuildOrder(parseOpener(rows), rules), '그대로').not.toBeNull();
    expect(findBuildOrder(parseOpener(mirrorRows(rows)), rules), '거울').not.toBeNull();
  }, 20000);
});

describe('한 번 쌓기 판정', () => {
  const session = (mirror = false) => new OpenerSession(TKI, { order: 'fixed', mirror, seed: 1, rules });

  it('정해진 순서대로 맞게 놓으면 쌓이고, T-스핀 자리에 넣으면 끝', () => {
    const s = session();
    const q = [...s.queue];
    for (let i = 0; i < 5; i++) placeNext(s, q);
    expect(s.building).toBe(false);
    expect(placeNext(s, q)).toMatchObject({ ok: true, done: true });
    expect(s.result(3000)).toMatchObject({ completed: true, pieces: 6, mistakes: 0, pps: 2 });
  });

  it('다른 자리면 틀림 (판은 그대로)', () => {
    const s = session();
    const type = s.queue[0]!;
    const wrong = reachablePlacements(s.board, type, rules).find((r) => !fitsTarget(s.spec, s.board, type, r.cells))!;
    const before = s.board;
    expect(s.judge(type, wrong.cells, s.queue.slice(1), null, rules)).toMatchObject({ ok: false, reason: 'wrong-place' });
    expect(s.board).toBe(before);
    expect(s.mistakes).toBe(1);
  });

  it('맞는 자리라도 남은 블록으로 끝까지 못 쌓으면 틀림', () => {
    const s = session();
    const type = s.queue[0]!;
    const ok = reachablePlacements(s.board, type, rules).find((r) => fitsTarget(s.spec, s.board, type, r.cells))!;
    expect(s.judge(type, ok.cells, [], null, rules)).toMatchObject({ ok: false, reason: 'dead-end' });
  });

  it('다 쌓은 뒤 스핀 자리가 아니면 틀림', () => {
    const s = session();
    const q = [...s.queue];
    for (let i = 0; i < 5; i++) placeNext(s, q);
    const other = reachablePlacements(s.board, 'T', rules).find((r) => r.key !== s.spec.slot!.key)!;
    expect(s.judge('T', other.cells, [], null, rules)).toMatchObject({ ok: false, reason: 'wrong-slot' });
  });

  it('홀드: 지금 블록을 넣어 두고 다음 블록부터 쌓아도 된다', () => {
    const spec = parseOpener(TKI);
    // L은 맨 아래 왼쪽이라 먼저 놓여야 하는데, 큐 맨 앞이 O라도 홀드로 해결된다
    expect(canFinish(spec, spec.initial, ['O', 'L', 'I', 'Z', 'S', 'T'], null, rules)).toBe(true);
    // 스핀 블록이 아예 없으면 끝낼 수 없다
    expect(canFinish(spec, spec.initial, ['O', 'L', 'I', 'Z', 'S'], null, rules)).toBe(false);
  });

  it('무작위 순서도 홀드로 끝까지 쌓을 수 있고, 스핀 블록은 마지막', () => {
    const seen = new Set<string>();
    for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
      const s = new OpenerSession(TKI, { order: 'random', mirror: true, seed, rules });
      expect(s.queue.at(-1)).toBe('T');
      expect(canFinish(s.spec, s.spec.initial, s.queue, null, rules)).toBe(true);
      seen.add(s.queue.join(''));
    }
    expect(seen.size).toBeGreaterThan(1);
  });

  it('거울로 쌓은 판은 거울 그림과 같다', () => {
    const s = session(true);
    const q = [...s.queue];
    for (let i = 0; i < 5; i++) placeNext(s, q);
    const m = parseOpener(mirrorRows(TKI));
    for (let i = 0; i < m.target.length; i++) if (m.target[i]) expect(s.board[i]).toBe(m.target[i]);
  });
});

describe('오프너 레벨 (DESIGN.md 5.5)', () => {
  it('12레벨, 번호 차례, 등급은 입문 → 고급', () => {
    expect(OPENER_LEVELS.map((l) => l.no)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    const order = ['intro', 'beginner', 'intermediate', 'advanced', 'expert'];
    const tiers = OPENER_LEVELS.map((l) => order.indexOf(l.tier));
    expect(tiers).toEqual([...tiers].sort((a, b) => a - b));
  });

  it('잠긴 레벨은 까닭이 있고, 9·12만 잠김', () => {
    expect(OPENER_LEVELS.filter((l) => l.config.locked).map((l) => l.no)).toEqual([9, 12]);
  });

  it.each(OPENER_LEVELS.filter((l) => !l.config.locked).map((l) => [l.no, l] as const))('레벨 %i: 오프너가 있고 모든 판을 만들 수 있다', (_no, l) => {
    expect(l.config.openers.length).toBeGreaterThan(0);
    for (const id of l.config.openers) {
      const o = OPENERS.find((x) => x.id === id);
      expect(o, id).toBeDefined();
      for (const mirror of l.config.mirror === 'both' ? [false, true] : [false]) {
        const s = new OpenerSession(o!.rows, { order: l.config.order, mirror, seed: 3, rules, finish: l.config.finish });
        expect(s.spec.slot === null || l.config.finish).toBe(true);
      }
    }
  });

  it('레벨 1은 스핀 마무리 없이 모양만 쌓으면 끝', () => {
    const s = new OpenerSession(TKI, { order: 'fixed', mirror: false, seed: 1, rules, finish: false });
    expect(s.queue).toHaveLength(5);
    const q = [...s.queue];
    let last;
    for (let i = 0; i < 5; i++) last = placeNext(s, q);
    expect(last).toMatchObject({ ok: true, built: true, done: true });
  });
});
