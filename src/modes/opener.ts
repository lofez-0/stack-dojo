import { reachablePlacements } from '../analysis/reach';
import { cellsKey, createBoard, type Board } from '../core/board';
import { newGame, rotateTarget } from '../core/game';
import { getKicks, type Kick } from '../core/kicks';
import { pieceCells, SPAWN_X, SPAWN_Y } from '../core/pieces';
import { nextRandom } from '../core/rng';
import {
  BOARD_HEIGHT,
  BOARD_WIDTH,
  GARBAGE,
  PIECES,
  type GameState,
  type PieceType,
  type Point,
  type RotateDir,
  type Rotation,
  type RuleConfig,
} from '../core/types';
import type { LevelResult } from '../levels/types';

/** 숙련 단계: 목표 모양이 점점 안 보인다 */
export type OpenerStage = 'show' | 'fade' | 'hide';
export const OPENER_STAGES: OpenerStage[] = ['show', 'fade', 'hide'];
export const STAGE_NAMES: Record<OpenerStage, string> = { show: '보기', fade: '흐리게', hide: '숨김' };

/** 블록 순서: 쌓을 수 있는 정해진 순서, 또는 무작위 (홀드로 해결 가능한 순서만) */
export type OpenerOrder = 'fixed' | 'random';

/** 판 그림을 연습용으로 푼 것 */
export interface OpenerSpec {
  /** 처음부터 깔린 회색 칸 (줄이 지워지고 남은 조각) */
  initial: Board;
  /** 칸마다 놓여야 할 블록 (0 = 목표 아님) */
  target: Uint8Array;
  /** 블록별 목표 칸 수 / 4 = 놓을 개수 */
  counts: Record<PieceType, number>;
  /** 마지막에 스핀으로 채울 자리 */
  slot: { type: PieceType; cells: Point[]; key: string } | null;
}

const MIRROR: Record<string, string> = { S: 'Z', Z: 'S', J: 'L', L: 'J', s: 'z', z: 's', j: 'l', l: 'j' };

/** 좌우 거울: 줄을 뒤집고 S↔Z, J↔L */
export function mirrorRows(rows: string[]): string[] {
  return rows.map((r) => [...r].reverse().map((c) => MIRROR[c] ?? c).join(''));
}

const idx = (x: number, y: number) => y * BOARD_WIDTH + x;

/** 판 그림(위쪽 줄 먼저) → 연습용 목표. 대문자 = 블록, 소문자 = 스핀 자리, X = 회색 */
export function parseOpener(rows: string[]): OpenerSpec {
  const initial = createBoard();
  const target = new Uint8Array(initial.length);
  const counts = Object.fromEntries(PIECES.map((p) => [p, 0])) as Record<PieceType, number>;
  const slotCells: Point[] = [];
  let slotType: PieceType | null = null;
  rows.forEach((row, i) => {
    const y = rows.length - 1 - i;
    [...row].forEach((ch, x) => {
      if (ch === 'X') initial[idx(x, y)] = GARBAGE;
      else if (PIECES.includes(ch as PieceType)) {
        target[idx(x, y)] = PIECES.indexOf(ch as PieceType) + 1;
        counts[ch as PieceType]++;
      } else if (PIECES.includes(ch.toUpperCase() as PieceType)) {
        slotType = ch.toUpperCase() as PieceType;
        slotCells.push({ x, y });
      }
    });
  });
  for (const p of PIECES) counts[p] /= 4;
  const slot = slotType && slotCells.length === 4 ? { type: slotType, cells: slotCells, key: cellsKey(slotCells) } : null;
  return { initial, target, counts, slot };
}

/** 목표 칸을 모두 채웠는지 */
export function isBuilt(spec: OpenerSpec, board: Board): boolean {
  for (let i = 0; i < spec.target.length; i++) if (spec.target[i] && board[i] === 0) return false;
  return true;
}

/** 이 블록을 이 칸에 놓는 것이 목표와 맞는지 (모두 그 블록의 빈 목표 칸) */
export function fitsTarget(spec: OpenerSpec, board: Board, type: PieceType, cells: Point[]): boolean {
  const v = PIECES.indexOf(type) + 1;
  return cells.every((c) => spec.target[idx(c.x, c.y)] === v && board[idx(c.x, c.y)] === 0);
}

// ── 빠른 도달 판정 ──────────────────────────────────────────
// reachablePlacements는 경로·스핀까지 계산해 느리다 (판 하나에 2ms 안팎).
// 쌓는 순서를 찾을 때는 "그 자리에 갈 수 있나"만 알면 되므로 상태(rot,x,y)만 넓이 우선으로 훑는다.
// 이동·회전 규칙은 엔진(tryRotate·collides)과 같다.

/** 상태 번호: 회전 2비트 · x+3 4비트 · y+3 6비트 */
const stateCode = (rot: number, x: number, y: number) => (rot << 10) | ((x + 3) << 6) | (y + 3);

/** 블록·회전마다 칸 오프셋 [dx0, dy0, dx1, dy1, …] */
const OFFSETS = Object.fromEntries(
  PIECES.map((t) => [t, [0, 1, 2, 3].map((r) => Int8Array.from(pieceCells(t, r as Rotation, 0, 0).flatMap((c) => [c.x, c.y])))]),
) as Record<PieceType, Int8Array[]>;

/** 블록·시작 회전·방향(cw, ccw, 180)마다 [도착 회전, 킥 목록] */
const ROTATIONS = Object.fromEntries(
  PIECES.map((t) => [
    t,
    [0, 1, 2, 3].map((from) =>
      (['cw', 'ccw', '180'] as RotateDir[]).map((dir) => {
        const to = rotateTarget(from as Rotation, dir);
        return { dir, to, kicks: getKicks(t, from as Rotation, to) };
      }),
    ),
  ]),
) as Record<PieceType, { dir: RotateDir; to: Rotation; kicks: Kick[] }[][]>;

/** collides()와 같은 판정을 배열로 빠르게 */
function blocked(board: Board, off: Int8Array, x: number, y: number): boolean {
  for (let i = 0; i < 8; i += 2) {
    const cx = x + off[i]!;
    const cy = y + off[i + 1]!;
    if (cx < 0 || cx >= BOARD_WIDTH || cy < 0 || cy >= BOARD_HEIGHT) return true;
    if (board[cy * BOARD_WIDTH + cx] !== 0) return true;
  }
  return false;
}

/** 생성 위치에서 이동·회전·소프트 드롭으로 갈 수 있는 상태 표 (판·블록마다 캐시) */
function reachableStates(board: Board, type: PieceType, rules: RuleConfig, cache: Map<string, Uint8Array>): Uint8Array {
  const ck = `${type}|${boardKey(board)}`;
  const hit = cache.get(ck);
  if (hit) return hit;
  const seen = new Uint8Array(4096);
  const offs = OFFSETS[type];
  const queue: number[] = [];
  // 쌓인 블록보다 위의 빈 공간은 회전·좌우 이동·낙하로 어디든 갈 수 있다.
  // 그래서 블록이 쌓인 높이 바로 위(top)에서 모든 회전·열을 시작점으로 넣고, 그보다 위는 훑지 않는다.
  let stackTop = -1;
  for (let i = board.length - 1; i >= 0; i--) {
    if (board[i] !== 0) {
      stackTop = Math.floor(i / BOARD_WIDTH);
      break;
    }
  }
  const top = Math.min(SPAWN_Y, stackTop + 4);
  const push = (rot: number, x: number, y: number) => {
    if (y > top) return;
    const c = stateCode(rot, x, y);
    if (seen[c]) return;
    seen[c] = 1;
    queue.push(rot, x, y);
  };
  if (blocked(board, offs[0]!, SPAWN_X, SPAWN_Y)) {
    cache.set(ck, seen);
    return seen;
  }
  for (let rot = 0; rot < 4; rot++) {
    for (let x = -3; x < BOARD_WIDTH + 3; x++) if (!blocked(board, offs[rot]!, x, top)) push(rot, x, top);
  }
  for (let i = 0; i < queue.length; i += 3) {
    const rot = queue[i]!;
    const x = queue[i + 1]!;
    const y = queue[i + 2]!;
    const off = offs[rot]!;
    if (!blocked(board, off, x - 1, y)) push(rot, x - 1, y);
    if (!blocked(board, off, x + 1, y)) push(rot, x + 1, y);
    if (!blocked(board, off, x, y - 1)) push(rot, x, y - 1);
    for (const r of ROTATIONS[type][rot]!) {
      if (r.dir === '180' && !rules.allow180) continue;
      const to = offs[r.to]!;
      for (const [dx, dy] of r.kicks) {
        if (!blocked(board, to, x + dx, y + dy)) {
          push(r.to, x + dx, y + dy);
          break;
        }
      }
    }
  }
  cache.set(ck, seen);
  return seen;
}

/** 갈 수 있는 고정 자리의 칸 키 모음 (reachablePlacements와 맞는지 테스트용) */
export function reachableRestingKeys(board: Board, type: PieceType, rules: RuleConfig): Set<string> {
  const seen = reachableStates(board, type, rules, new Map());
  const out = new Set<string>();
  for (let c = 0; c < seen.length; c++) {
    if (!seen[c]) continue;
    const rot = c >> 10;
    const x = ((c >> 6) & 15) - 3;
    const y = (c & 63) - 3;
    if (blocked(board, OFFSETS[type][rot]!, x, y - 1)) out.add(cellsKey(pieceCells(type, rot as Rotation, x, y)));
  }
  return out;
}

/** 목표 칸에 딱 맞는 블록 자리 하나 (같은 칸을 차지하는 회전 상태들을 묶음) */
interface Candidate {
  type: PieceType;
  cells: Point[];
  indices: number[];
  states: { rot: Rotation; x: number; y: number }[];
  minY: number;
}

/** 블록별로 목표 칸에 딱 맞는 자리 전부 */
function candidates(spec: OpenerSpec): Candidate[] {
  const out = new Map<string, Candidate>();
  for (const type of PIECES) {
    const v = PIECES.indexOf(type) + 1;
    for (let rot = 0; rot < 4; rot++) {
      for (let x = -3; x < BOARD_WIDTH + 3; x++) {
        for (let y = 0; y < 30; y++) {
          const cells = pieceCells(type, rot as Rotation, x, y);
          if (!cells.every((c) => c.x >= 0 && c.x < BOARD_WIDTH && c.y >= 0 && spec.target[idx(c.x, c.y)] === v)) continue;
          const key = `${type}|${cellsKey(cells)}`;
          const cand = out.get(key) ?? { type, cells, indices: cells.map((c) => idx(c.x, c.y)), states: [], minY: Math.min(...cells.map((c) => c.y)) };
          cand.states.push({ rot: rot as Rotation, x, y });
          out.set(key, cand);
        }
      }
    }
  }
  return [...out.values()].sort((a, b) => a.minY - b.minY);
}

/** 이 판에서 지금 놓을 수 있는 자리인지: 칸이 비었고, 그 자리에 닿으며, 더 내려가지 않는다 */
function canPlace(board: Board, c: Candidate, rules: RuleConfig, cache: Map<string, Uint8Array>): boolean {
  if (c.indices.some((i) => board[i] !== 0)) return false;
  const resting = c.states.filter((s) => blocked(board, OFFSETS[c.type][s.rot]!, s.x, s.y - 1));
  if (!resting.length) return false;
  const reach = reachableStates(board, c.type, rules, cache);
  return resting.some((s) => reach[stateCode(s.rot, s.x, s.y)] === 1);
}

function fill(board: Board, c: Candidate): Board {
  const next = board.slice();
  const v = PIECES.indexOf(c.type) + 1;
  for (const i of c.indices) next[i] = v;
  return next;
}

/** 쌓는 동안 줄이 지워지면 안 된다 (목표 그림이 흐트러진다) */
function clearsLine(board: Board, c: Candidate): boolean {
  const rows = new Set(c.cells.map((p) => p.y));
  for (const y of rows) {
    let full = true;
    for (let x = 0; x < BOARD_WIDTH && full; x++) if (board[idx(x, y)] === 0 && !c.indices.includes(idx(x, y))) full = false;
    if (full) return true;
  }
  return false;
}

function slotReachable(spec: OpenerSpec, board: Board, rules: RuleConfig): boolean {
  if (!spec.slot) return true;
  return reachablePlacements(board, spec.slot.type, rules).some((r) => r.key === spec.slot!.key);
}

/** 판을 짧은 문자열로 (캐시·메모 키) */
const boardKey = (b: Board) => String.fromCharCode(...b);

/** 목표를 다 채운 판 */
function builtBoard(spec: OpenerSpec): Board {
  const b = spec.initial.slice();
  for (let i = 0; i < b.length; i++) if (spec.target[i]) b[i] = spec.target[i]!;
  return b;
}

/**
 * 쌓을 수 있는 순서 하나 (블록 종류 목록, 스핀 블록은 마지막). 없으면 null.
 * 각 블록은 생성 위치에서 이동·회전·소프트 드롭으로 갈 수 있어야 하고, 쌓는 동안 줄이 지워지면 안 된다.
 */
export function findBuildOrder(spec: OpenerSpec, rules: RuleConfig): PieceType[] | null {
  const placed = findBuildPlacements(spec, rules);
  if (!placed) return null;
  const order = placed.map((p) => p.type);
  return spec.slot ? [...order, spec.slot.type] : order;
}

/** findBuildOrder와 같지만 블록마다 놓은 칸까지 (스핀 블록은 빼고). T-스핀 퍼즐을 만들 때 쓴다 */
export function findBuildPlacements(spec: OpenerSpec, rules: RuleConfig): { type: PieceType; cells: Point[] }[] | null {
  if (!slotReachable(spec, builtBoard(spec), rules)) return null;
  const cands = candidates(spec);
  const cache = new Map<string, Uint8Array>();
  const failed = new Set<string>();
  const order: Candidate[] = [];
  const dfs = (board: Board): boolean => {
    if (isBuilt(spec, board)) return true;
    const key = boardKey(board);
    if (failed.has(key)) return false;
    for (const c of cands) {
      if (!canPlace(board, c, rules, cache) || clearsLine(board, c)) continue;
      order.push(c);
      if (dfs(fill(board, c))) return true;
      order.pop();
    }
    failed.add(key);
    return false;
  };
  if (!dfs(spec.initial)) return null;
  return order.map((c) => ({ type: c.type, cells: c.cells }));
}

/**
 * 이 큐(지금 블록이 맨 앞)와 홀드로 끝까지 쌓을 수 있는지.
 * 매번 지금 블록을 놓거나, 홀드한 블록과 바꿔 놓거나, 홀드가 비었으면 넣어 둘 수 있다.
 * 스핀 자리는 다 쌓은 판에서 미리 확인해 두므로 여기서는 블록이 남아 있는지만 본다.
 */
export function canFinish(spec: OpenerSpec, board: Board, queue: PieceType[], hold: PieceType | null, rules: RuleConfig): boolean {
  const cands = candidates(spec);
  const cache = new Map<string, Uint8Array>();
  const failed = new Set<string>();
  const dfs = (b: Board, i: number, h: PieceType | null): boolean => {
    if (isBuilt(spec, b)) {
      if (!spec.slot) return true;
      return [...queue.slice(i), ...(h ? [h] : [])].includes(spec.slot.type);
    }
    const key = `${boardKey(b)}|${i}|${h ?? '-'}`;
    if (failed.has(key)) return false;
    const cur = queue[i];
    const tryPlace = (type: PieceType, nextHold: PieceType | null) => {
      for (const c of cands) {
        if (c.type !== type || !canPlace(b, c, rules, cache) || clearsLine(b, c)) continue;
        if (dfs(fill(b, c), i + 1, nextHold)) return true;
      }
      return false;
    };
    if (cur && tryPlace(cur, h)) return true;
    if (h && h !== cur && tryPlace(h, cur ?? null)) return true;
    if (!h && cur && dfs(b, i + 1, cur)) return true;
    failed.add(key);
    return false;
  };
  return dfs(board, 0, hold);
}

export interface OpenerJudgement {
  ok: boolean;
  /** 틀린 까닭 */
  reason?: 'wrong-place' | 'dead-end' | 'wrong-slot';
  /** 이 블록으로 목표를 다 쌓았는지 (스핀 자리는 아직) */
  built: boolean;
  done: boolean;
}

/**
 * 오프너 한 번 쌓기의 진행과 판정. 시간·화면을 모른다.
 * 놓을 때마다 judge()에 놓인 칸을 넣는다. 틀리면 그 블록은 되돌려야 한다 (화면이 runner.undo).
 */
export class OpenerSession {
  readonly spec: OpenerSpec;
  readonly queue: PieceType[];
  board: Board;
  pieces = 0;
  mistakes = 0;
  done = false;

  /** finish가 false면 스핀 자리를 무시하고 모양만 쌓으면 끝 */
  constructor(rows: string[], opts: { order: OpenerOrder; mirror: boolean; seed: number; rules: RuleConfig; finish?: boolean }) {
    const spec = parseOpener(opts.mirror ? mirrorRows(rows) : rows);
    this.spec = opts.finish === false ? { ...spec, slot: null } : spec;
    this.board = this.spec.initial;
    const fixed = findBuildOrder(this.spec, opts.rules);
    if (!fixed) throw new Error('쌓을 수 있는 순서가 없는 오프너');
    this.queue = opts.order === 'random' ? randomOrder(this.spec, fixed, opts.seed, opts.rules) : fixed;
  }

  get building(): boolean {
    return !isBuilt(this.spec, this.board);
  }

  /** 게임 상태: 깔린 판 + 정해진 큐 */
  game(rules: RuleConfig): GameState {
    return newGame({ board: this.spec.initial, queue: this.queue, rules });
  }

  /**
   * 놓은 블록 판정. rest/hold는 놓은 뒤 남은 블록 (지금 블록이 맨 앞)으로,
   * 맞게 놓았어도 남은 블록으로 끝까지 못 쌓으면 틀린 것으로 본다.
   */
  judge(type: PieceType, cells: Point[], rest: PieceType[], hold: PieceType | null, rules: RuleConfig): OpenerJudgement {
    this.pieces++;
    if (!this.building) {
      // 스핀 마무리
      if (this.spec.slot && type === this.spec.slot.type && cellsKey(cells) === this.spec.slot.key) {
        this.done = true;
        return { ok: true, built: true, done: true };
      }
      this.mistakes++;
      return { ok: false, reason: 'wrong-slot', built: true, done: false };
    }
    if (!fitsTarget(this.spec, this.board, type, cells)) {
      this.mistakes++;
      return { ok: false, reason: 'wrong-place', built: false, done: false };
    }
    const v = PIECES.indexOf(type) + 1;
    const next = this.board.slice();
    for (const c of cells) next[idx(c.x, c.y)] = v;
    if (!canFinish(this.spec, next, rest, hold, rules)) {
      this.mistakes++;
      return { ok: false, reason: 'dead-end', built: false, done: false };
    }
    this.board = next;
    const built = !this.building;
    if (built && !this.spec.slot) this.done = true;
    return { ok: true, built, done: this.done };
  }

  /** 아직 비어 있는 목표 칸 (블록별) */
  remainingTargets(): { type: PieceType; cells: Point[] }[] {
    const by = new Map<PieceType, Point[]>();
    for (let i = 0; i < this.spec.target.length; i++) {
      const v = this.spec.target[i]!;
      if (!v || this.board[i] !== 0) continue;
      const type = PIECES[v - 1]!;
      by.set(type, [...(by.get(type) ?? []), { x: i % BOARD_WIDTH, y: Math.floor(i / BOARD_WIDTH) }]);
    }
    return [...by].map(([type, cells]) => ({ type, cells }));
  }

  result(timeMs: number): LevelResult {
    const correct = this.pieces - this.mistakes;
    return {
      completed: this.done,
      pieces: this.pieces,
      correct,
      mistakes: this.mistakes,
      accuracy: this.pieces ? correct / this.pieces : 0,
      pps: timeMs > 0 ? correct / (timeMs / 1000) : 0,
      timeMs,
    };
  }
}

/** 무작위로 섞되 홀드로 끝까지 쌓을 수 있는 순서 (스핀 블록은 마지막). 못 찾으면 정해진 순서 */
function randomOrder(spec: OpenerSpec, fixed: PieceType[], seed: number, rules: RuleConfig): PieceType[] {
  const body = spec.slot ? fixed.slice(0, -1) : fixed;
  let s = seed | 0;
  for (let attempt = 0; attempt < 40; attempt++) {
    const q = [...body];
    for (let i = q.length - 1; i > 0; i--) {
      const [r, n] = nextRandom(s);
      s = n;
      const j = Math.floor(r * (i + 1));
      [q[i], q[j]] = [q[j]!, q[i]!];
    }
    const full = spec.slot ? [...q, spec.slot.type] : q;
    if (canFinish(spec, spec.initial, full, null, rules)) return full;
  }
  return fixed;
}
