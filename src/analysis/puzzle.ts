import { boardFromRows, cellsKey, type Board } from '../core/board';
import { PIECES, type Action, type PieceType, type Point, type RuleConfig, type SpinKind } from '../core/types';
import { reachablePlacements, type ReachablePlacement } from './reach';

/** 퍼즐 목표 하나: 이 종류의 T-스핀으로 이만큼 줄을 지운다 */
export interface SpinGoal {
  kind: 'full' | 'mini';
  lines: number;
}

/** 퍼즐: 판 + 큐(+홀드)로 목표 T-스핀들을 차례로 해낸다 */
export interface PuzzleSpec {
  board: Board;
  queue: PieceType[];
  hold: boolean;
  goals: SpinGoal[];
  /** 처음부터 홀드에 든 블록 (플레이 도중에 다시 풀 때) */
  initialHold?: PieceType | null;
}

/** 놓기 한 번이 퍼즐 규칙에 맞는지 */
export type PlacementClass =
  /** 지금 목표 T-스핀 */
  | 'goal'
  /** 줄을 안 지운 보통 놓기 */
  | 'plain'
  /** 목표가 아닌 줄 삭제 (스핀 없이 지움 등) */
  | 'wrong-clear'
  /** T-스핀이지만 목표와 종류·줄 수가 다름 */
  | 'wrong-spin';

export function classifyPlacement(goal: SpinGoal | undefined, type: PieceType, spin: SpinKind, lines: number): PlacementClass {
  const tspin = type === 'T' && spin !== 'none';
  if (goal && tspin && spin === goal.kind && lines === goal.lines) return 'goal';
  if (lines === 0) return 'plain';
  return tspin ? 'wrong-spin' : 'wrong-clear';
}

/** 풀이 한 걸음 */
export interface SolutionStep {
  type: PieceType;
  /** 이 블록을 놓기 전에 홀드를 눌렀는지 */
  hold: boolean;
  placement: ReachablePlacement;
}

export type SolveResult = { result: 'solved'; steps: SolutionStep[] } | { result: 'impossible' } | { result: 'unknown' };

export interface SolveOptions {
  /** reachablePlacements 호출 한도. 넘으면 'unknown' */
  budget?: number;
  /** 먼저 해 볼 칸 (퍼즐 그림의 소문자 = 의도한 자리). 결과는 같고 빨라질 뿐 */
  prefer?: Set<number>;
  /**
   * T가 아닌 블록(목표가 아닌 놓기)은 prefer 칸 안에만 둔다. 퍼즐 그림이 뜻한 풀이만 찾으므로 아주 빠르다.
   * 'solved'면 풀 수 있다는 증명이고, 'impossible'은 "그림대로는 안 됨"일 뿐이다.
   */
  strict?: boolean;
}

const boardKey = (b: Board) => String.fromCharCode(...b);
const idx = (p: Point) => p.y * 10 + p.x;

/**
 * 큐(지금 블록이 맨 앞)와 홀드로 목표 T-스핀들을 차례로 해낼 수 있는지 찾는다.
 * 목표가 아닌 줄 삭제·T-스핀은 허용하지 않는다 (퍼즐 판이 흐트러지므로).
 * 홀드는 엔진과 같다: 비었으면 지금 블록을 넣고 다음 블록이 나온다.
 */
export function solvePuzzle(spec: PuzzleSpec, rules: RuleConfig, opts: SolveOptions = {}): SolveResult {
  const budget = opts.budget ?? Infinity;
  let calls = 0;
  let outOfBudget = false;
  const failed = new Set<string>();
  const steps: SolutionStep[] = [];
  const cache = new Map<string, ReachablePlacement[]>();

  const placements = (board: Board, key: string, type: PieceType): ReachablePlacement[] | null => {
    const ck = `${type}|${key}`;
    const hit = cache.get(ck);
    if (hit) return hit;
    if (calls >= budget) {
      outOfBudget = true;
      return null;
    }
    calls++;
    const prefer = opts.prefer;
    const score = (r: ReachablePlacement) => (prefer ? r.cells.filter((c) => prefer.has(idx(c))).length : 0);
    // 의도한 칸을 많이 덮는 자리 → 낮은 자리 순서로
    const list = reachablePlacements(board, type, rules)
      .filter((r) => r.cells.every((c) => c.y < 20))
      .sort((a, b) => score(b) - score(a) || Math.max(...a.cells.map((c) => c.y)) - Math.max(...b.cells.map((c) => c.y)));
    cache.set(ck, list);
    return list;
  };

  const dfs = (board: Board, i: number, hold: PieceType | null, g: number): boolean => {
    if (g === spec.goals.length) return true;
    const key = boardKey(board);
    const memo = `${key}|${i}|${hold ?? '-'}|${g}`;
    if (failed.has(memo)) return false;
    const cur = spec.queue[i];
    // [놓을 블록, 홀드 눌렀나, 다음 큐 위치, 다음 홀드]
    const options: [PieceType, boolean, number, PieceType | null][] = [];
    if (cur) options.push([cur, false, i + 1, hold]);
    if (spec.hold) {
      if (hold && hold !== cur) options.push([hold, true, i + 1, cur ?? null]);
      else if (!hold && cur && spec.queue[i + 1] && spec.queue[i + 1] !== cur) options.push([spec.queue[i + 1]!, true, i + 2, cur]);
    }
    for (const [type, usedHold, ni, nh] of options) {
      const list = placements(board, key, type);
      if (!list) return false;
      for (const r of list) {
        const cls = classifyPlacement(spec.goals[g], type, r.spin, r.lines);
        if (cls !== 'goal' && cls !== 'plain') continue;
        if (cls === 'plain' && opts.strict && !r.cells.every((c) => opts.prefer?.has(idx(c)))) continue;
        steps.push({ type, hold: usedHold, placement: r });
        if (dfs(afterPlace(board, r), ni, nh, cls === 'goal' ? g + 1 : g)) return true;
        steps.pop();
        if (outOfBudget) return false;
      }
    }
    if (!outOfBudget) failed.add(memo);
    return false;
  };

  if (dfs(spec.board, 0, spec.initialHold ?? null, 0)) return { result: 'solved', steps: [...steps] };
  return outOfBudget ? { result: 'unknown' } : { result: 'impossible' };
}

/** 놓고 줄을 지운 판 */
export function afterPlace(board: Board, r: ReachablePlacement): Board {
  const next = board.slice();
  const v = PIECES.indexOf(r.piece.type) + 1;
  for (const c of r.cells) next[idx(c)] = v;
  // 꽉 찬 줄 지우기
  const out = new Uint8Array(next.length);
  let w = 0;
  for (let y = 0; y < next.length / 10; y++) {
    let full = true;
    for (let x = 0; x < 10; x++) if (next[y * 10 + x] === 0) full = false;
    if (full) continue;
    out.set(next.subarray(y * 10, y * 10 + 10), w * 10);
    w++;
  }
  return out;
}

/** 입력 경로를 짧은 글로: ← → 이동, ↻ ↺ 회전, ⟲ 180도, ↓ 내리기 */
export function pathText(path: Action[]): string {
  const out: string[] = [];
  let drops = 0;
  const flush = () => {
    if (drops) out.push('↓');
    drops = 0;
  };
  for (const a of path) {
    if (a.type === 'drop') {
      drops++;
      continue;
    }
    flush();
    if (a.type === 'move') out.push(a.dx < 0 ? '←' : '→');
    else if (a.type === 'rotate') out.push(a.dir === 'cw' ? '↻' : a.dir === 'ccw' ? '↺' : '⟲');
  }
  // 마지막 내리기는 하드 드롭이라 적지 않는다
  return out.join(' ');
}

const MIRROR: Record<string, string> = { S: 'Z', Z: 'S', J: 'L', L: 'J', s: 'z', z: 's', j: 'l', l: 'j' };

/** 좌우 거울 (판 그림·큐 모두) */
export function mirrorPuzzleRows(rows: string[]): string[] {
  return rows.map((r) => [...r].reverse().map((c) => MIRROR[c] ?? c).join(''));
}
export function mirrorQueue(queue: PieceType[]): PieceType[] {
  return queue.map((p) => (MIRROR[p] ?? p) as PieceType);
}

/**
 * 퍼즐 판 그림 → 판과 의도한 칸.
 * 대문자·X = 채운 칸, 소문자 = 비었지만 큐의 그 블록이 들어갈 자리(풀이 힌트), '.' = 빈칸
 */
export function parsePuzzleRows(rows: string[]): { board: Board; prefer: Set<number>; intended: { type: PieceType; cells: Point[] }[] } {
  const filled = rows.map((r) => [...r].map((c) => (c >= 'a' && c <= 'z' ? '.' : c)).join(''));
  const board = boardFromRows(filled);
  const prefer = new Set<number>();
  const byType = new Map<PieceType, Point[]>();
  rows.forEach((row, i) => {
    const y = rows.length - 1 - i;
    [...row].forEach((ch, x) => {
      if (ch < 'a' || ch > 'z') return;
      prefer.add(y * 10 + x);
      const t = ch.toUpperCase() as PieceType;
      byType.set(t, [...(byType.get(t) ?? []), { x, y }]);
    });
  });
  return { board, prefer, intended: [...byType].map(([type, cells]) => ({ type, cells })) };
}

export { cellsKey };
