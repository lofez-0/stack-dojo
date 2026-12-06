import { clearLines, collides, createBoard, isBoardEmpty, placePiece, type Board } from './board';
import { computeAttack } from './attack';
import { getKicks } from './kicks';
import { pieceCells, SPAWN_X, SPAWN_Y } from './pieces';
import { fillQueue } from './rng';
import { detectSpin } from './spin';
import {
  DEFAULT_RULES,
  type Action,
  type ActivePiece,
  type GameEvent,
  type GameState,
  type PieceType,
  type Placement,
  type RotateDir,
  type Rotation,
  type RuleConfig,
  type StepResult,
} from './types';

export interface NewGameOptions {
  seed?: number;
  rules?: Partial<RuleConfig>;
  /** 시작 보드 (퍼즐·드릴용) */
  board?: Board;
  /** 고정 큐. 주면 7-bag 대신 이 순서만 나오고, 다 쓰면 끝난다. */
  queue?: PieceType[];
  hold?: PieceType | null;
}

export function newGame(opts: NewGameOptions = {}): GameState {
  const rules = { ...DEFAULT_RULES, ...opts.rules };
  const base: GameState = {
    board: opts.board ? opts.board.slice() : createBoard(),
    active: null,
    hold: opts.hold ?? null,
    holdUsed: false,
    queue: opts.queue ? [...opts.queue] : [],
    rng: opts.queue ? null : (opts.seed ?? Date.now()) | 0,
    combo: -1,
    b2b: -1,
    stats: { pieces: 0, lines: 0, attack: 0, holds: 0 },
    over: false,
    rules,
  };
  return spawnNext(refill(base)).state;
}

function refill(s: GameState): GameState {
  if (s.rng === null) return s;
  const [queue, rng] = fillQueue(s.queue, s.rng, s.rules.previews + 7);
  return queue === s.queue ? s : { ...s, queue, rng };
}

function spawnPiece(type: PieceType): ActivePiece {
  return { type, rot: 0, x: SPAWN_X, y: SPAWN_Y, lastKick: null, lastRotate: null };
}

/** 큐에서 다음 블록을 꺼내 생성. 생성 자리가 막혀 있으면 게임 오버. */
function spawnNext(s: GameState, events: GameEvent[] = []): StepResult {
  const [next, ...rest] = s.queue;
  if (!next) {
    // 고정 큐를 다 썼다 → 더 놓을 블록이 없음 (홀드가 있으면 홀드로 계속)
    if (s.hold && s.rules.holdEnabled) {
      return spawnWith({ ...s, hold: null }, s.hold, events);
    }
    return { state: { ...s, active: null }, ok: true, events };
  }
  return spawnWith(refill({ ...s, queue: rest }), next, events);
}

function spawnWith(s: GameState, type: PieceType, events: GameEvent[]): StepResult {
  const piece = spawnPiece(type);
  if (collides(s.board, piece.type, piece.rot, piece.x, piece.y)) {
    return { state: { ...s, active: null, over: true }, ok: true, events: [...events, { type: 'gameOver' }] };
  }
  return {
    state: { ...s, active: piece, holdUsed: false },
    ok: true,
    events: [...events, { type: 'spawn', piece: type }],
  };
}

const fail = (state: GameState): StepResult => ({ state, ok: false, events: [] });

function withActive(s: GameState, active: ActivePiece): StepResult {
  return { state: { ...s, active }, ok: true, events: [] };
}

function tryShift(s: GameState, p: ActivePiece, dx: number, dy: number): ActivePiece | null {
  if (collides(s.board, p.type, p.rot, p.x + dx, p.y + dy)) return null;
  return { ...p, x: p.x + dx, y: p.y + dy, lastKick: null, lastRotate: null };
}

export function rotateTarget(rot: Rotation, dir: RotateDir): Rotation {
  const d = dir === 'cw' ? 1 : dir === 'ccw' ? 3 : 2;
  return ((rot + d) % 4) as Rotation;
}

/** 회전 시도. 성공하면 킥 번호를 기록한 새 블록 */
export function tryRotate(board: Board, p: ActivePiece, dir: RotateDir): ActivePiece | null {
  const to = rotateTarget(p.rot, dir);
  const kicks = getKicks(p.type, p.rot, to);
  for (let i = 0; i < kicks.length; i++) {
    const [dx, dy] = kicks[i]!;
    if (!collides(board, p.type, to, p.x + dx, p.y + dy)) {
      return { ...p, rot: to, x: p.x + dx, y: p.y + dy, lastKick: i, lastRotate: dir };
    }
  }
  return null;
}

/** 지금 블록이 떨어질 y (고스트 위치) */
export function dropY(board: Board, p: ActivePiece): number {
  let y = p.y;
  while (!collides(board, p.type, p.rot, p.x, y - 1)) y--;
  return y;
}

export function isGrounded(s: GameState): boolean {
  const p = s.active;
  return !!p && collides(s.board, p.type, p.rot, p.x, p.y - 1);
}

/** 블록을 지금 자리에 고정하고 줄 삭제·스핀·공격을 계산 */
function lockActive(s: GameState): StepResult {
  const p = s.active!;
  const { spin, piece: spinPiece } = detectSpin(s.board, p, s.rules);
  const cells = pieceCells(p.type, p.rot, p.x, p.y);
  const placed = placePiece(s.board, p.type, p.rot, p.x, p.y);
  const { board, lines, garbage, rows } = clearLines(placed);
  const perfectClear = lines > 0 && isBoardEmpty(board);
  const result = computeAttack({
    lines,
    spin,
    perfectClear,
    garbageCleared: garbage,
    b2b: s.b2b,
    combo: s.combo,
  });
  const placement: Placement = {
    type: p.type,
    rot: p.rot,
    x: p.x,
    y: p.y,
    cells,
    clear: {
      lines,
      spin,
      spinPiece: spin === 'none' ? null : spinPiece,
      perfectClear,
      b2b: result.b2b,
      combo: result.combo,
      attack: result.attack,
      surge: result.surge,
      garbageCleared: garbage,
      clearedRows: rows,
    },
  };
  const next: GameState = {
    ...s,
    board,
    active: null,
    b2b: result.b2b,
    combo: result.combo,
    stats: {
      ...s.stats,
      pieces: s.stats.pieces + 1,
      lines: s.stats.lines + lines,
      attack: s.stats.attack + result.attack,
    },
  };
  return spawnNext(next, [{ type: 'place', placement }]);
}

/** 게임 규칙의 유일한 진입점: 동작 하나를 적용한 새 상태 */
export function step(s: GameState, action: Action): StepResult {
  if (s.over) return fail(s);
  const p = s.active;
  if (!p) return fail(s);

  switch (action.type) {
    case 'move': {
      const moved = tryShift(s, p, action.dx, 0);
      return moved ? withActive(s, moved) : fail(s);
    }
    case 'dash': {
      let cur = p;
      for (;;) {
        const moved = tryShift(s, cur, action.dx, 0);
        if (!moved) break;
        cur = moved;
      }
      return cur === p ? fail(s) : withActive(s, cur);
    }
    case 'rotate': {
      if (action.dir === '180' && !s.rules.allow180) return fail(s);
      const rotated = tryRotate(s.board, p, action.dir);
      return rotated ? withActive(s, rotated) : fail(s);
    }
    case 'drop': {
      const moved = tryShift(s, p, 0, -1);
      return moved ? withActive(s, moved) : fail(s);
    }
    case 'sonicDrop': {
      const y = dropY(s.board, p);
      if (y === p.y) return fail(s);
      return withActive(s, { ...p, y, lastKick: null, lastRotate: null });
    }
    case 'hardDrop': {
      const y = dropY(s.board, p);
      // 내려가지 않았으면 마지막 회전 정보(스핀)를 그대로 둔다
      const landed = y === p.y ? p : { ...p, y, lastKick: null, lastRotate: null };
      return lockActive({ ...s, active: landed });
    }
    case 'lock': {
      if (!isGrounded(s)) return fail(s);
      return lockActive(s);
    }
    case 'hold': {
      if (!s.rules.holdEnabled || s.holdUsed) return fail(s);
      const held = p.type;
      const stats = { ...s.stats, holds: s.stats.holds + 1 };
      const events: GameEvent[] = [{ type: 'hold', piece: held }];
      let r: StepResult;
      if (s.hold) {
        r = spawnWith({ ...s, hold: held, stats }, s.hold, events);
      } else {
        r = spawnNext({ ...s, hold: held, stats, active: null }, events);
      }
      return { ...r, state: { ...r.state, holdUsed: true } };
    }
  }
}

/** 여러 동작을 차례로 적용 (테스트·리플레이용) */
export function run(s: GameState, actions: Action[]): { state: GameState; events: GameEvent[] } {
  let state = s;
  const events: GameEvent[] = [];
  for (const a of actions) {
    const r = step(state, a);
    state = r.state;
    events.push(...r.events);
  }
  return { state, events };
}

/** 미리보기에 보여줄 다음 블록들 */
export function previews(s: GameState): PieceType[] {
  return s.queue.slice(0, s.rules.previews);
}
