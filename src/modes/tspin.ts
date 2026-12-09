import {
  classifyPlacement,
  mirrorPuzzleRows,
  mirrorQueue,
  parsePuzzleRows,
  solvePuzzle,
  type SolutionStep,
  type SpinGoal,
} from '../analysis/puzzle';
import { puzzlesWith, type PuzzleTag, type TSpinPuzzle } from '../content/tspin';
import type { Board } from '../core/board';
import { newGame } from '../core/game';
import { nextRandom } from '../core/rng';
import type { GameState, PieceType, Point, RuleConfig, SpinKind } from '../core/types';
import type { LevelResult } from '../levels/types';

/** T-스핀 레벨 설정 */
export interface TSpinConfig {
  /** 퍼즐을 고를 묶음 (태그 + 쌓을 블록 수 범위) */
  pool: { tag: PuzzleTag; build?: [min: number, max: number] }[];
  /** 풀 퍼즐 수, null = 끝없음 (마스터) */
  count: number | null;
  /** 좌우 거울을 섞는지 */
  mirror: boolean;
  /** 판 아래에 붙일 쓰레기 줄 수 (0 ~ 이 값 무작위) */
  garbage: number;
  /** T 자리와 입력 힌트를 보여 주는지 */
  hint: boolean;
  /** 목표를 알려 주지 않고 가장 센 T-스핀을 찾게 하는지 */
  hideGoal?: boolean;
  /** 제한 시간 (ms) */
  timeLimitMs?: number;
  /** 이 횟수만큼 틀리면 그 자리에서 실패 */
  failAt?: number;
}

/** 막다른 자리 확인에 쓰는 탐색 한도 (한 번에 수 ms) */
export const DEAD_END_BUDGET = 40;

/** 이름: TSS·TSD·TST, 미니 */
export function goalName(g: SpinGoal): string {
  if (g.kind === 'mini') return g.lines === 0 ? 'T-스핀 미니' : g.lines === 1 ? '미니 싱글' : '미니 더블';
  return ['T-스핀', 'TSS', 'TSD', 'TST'][g.lines] ?? `T-스핀 ${g.lines}줄`;
}

/** 한 판: 퍼즐을 거울·쓰레기 줄로 바꾼 것 */
export interface PuzzleInstance {
  puzzle: TSpinPuzzle;
  mirror: boolean;
  rows: string[];
  board: Board;
  queue: PieceType[];
  goals: SpinGoal[];
  /** 의도한 칸 (힌트·탐색 순서) */
  prefer: Set<number>;
  /** 의도한 T 자리 (첫 목표) */
  tCells: Point[];
}

/**
 * 퍼즐 → 한 판. 아래에 쓰레기 줄을 붙일 때는 구멍을 퍼즐 맨 아래 줄의 채운 칸 아래에 둔다
 * (빈 칸 아래에 두면 블록이 한 칸 더 내려가 퍼즐이 바뀔 수 있다).
 */
export function makeInstance(puzzle: TSpinPuzzle, opts: { mirror: boolean; garbage: number; hole: number }): PuzzleInstance {
  let rows = opts.mirror ? mirrorPuzzleRows(puzzle.rows) : [...puzzle.rows];
  if (opts.garbage > 0) {
    const bottom = rows[rows.length - 1]!;
    const filled = [...bottom].map((c, x) => (c !== '.' && c === c.toUpperCase() ? x : -1)).filter((x) => x >= 0);
    const hole = filled[opts.hole % Math.max(1, filled.length)] ?? 0;
    const line = [...'XXXXXXXXXX'].map((c, x) => (x === hole ? '.' : c)).join('');
    rows = [...rows, ...Array.from({ length: opts.garbage }, () => line)];
  }
  const { board, prefer, intended } = parsePuzzleRows(rows);
  return {
    puzzle,
    mirror: opts.mirror,
    rows,
    board,
    queue: opts.mirror ? mirrorQueue(puzzle.queue) : [...puzzle.queue],
    goals: puzzle.goals,
    prefer,
    tCells: intended.find((i) => i.type === 'T')?.cells.slice(0, 4) ?? [],
  };
}

export interface TSpinJudgement {
  ok: boolean;
  reason?: 'wrong-clear' | 'wrong-spin' | 'dead-end';
  /** 이번 놓기로 목표 하나를 해냈는지 */
  goalHit: boolean;
  /** 이번 판 퍼즐을 다 풀었는지 */
  solved: boolean;
  /** 레벨이 끝났는지 (개수 다 채움·실수 한도) */
  finished: boolean;
}

/** 레벨 한 번 플레이의 진행과 판정. 시간·화면을 모른다 */
export class TSpinSession {
  readonly config: TSpinConfig;
  private seed: number;
  private order: TSpinPuzzle[] = [];
  /** 지금 판 */
  current!: PuzzleInstance;
  /** 지금 판에서 해낸 목표 수 */
  goalIndex = 0;
  /** 지금 판의 풀이 (힌트용) */
  solution: SolutionStep[] = [];
  solvedCount = 0;
  pieces = 0;
  mistakes = 0;
  /** 이번 판에서 틀린 적이 있는지 */
  missedThis = false;
  done = false;
  failed = false;

  constructor(config: TSpinConfig, seed: number, private rules: RuleConfig) {
    this.config = config;
    this.seed = seed | 0;
    this.next();
  }

  private rand(): number {
    const [r, s] = nextRandom(this.seed);
    this.seed = s;
    return r;
  }

  /** 레벨이 고르는 퍼즐 전부 */
  static pool(config: TSpinConfig): TSpinPuzzle[] {
    const seen = new Set<string>();
    const out: TSpinPuzzle[] = [];
    for (const { tag, build } of config.pool) {
      for (const p of puzzlesWith(tag, build ? (n) => n >= build[0] && n <= build[1] : undefined)) {
        if (seen.has(p.id)) continue;
        seen.add(p.id);
        out.push(p);
      }
    }
    return out;
  }

  /** 다음 판을 고른다 (한 바퀴 다 돌기 전에는 같은 퍼즐이 다시 안 나옴) */
  private next() {
    if (!this.order.length) {
      const pool = TSpinSession.pool(this.config);
      for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(this.rand() * (i + 1));
        [pool[i], pool[j]] = [pool[j]!, pool[i]!];
      }
      this.order = pool;
    }
    const puzzle = this.order.pop()!;
    const mirror = this.config.mirror && this.rand() < 0.5;
    const garbage = Math.floor(this.rand() * (this.config.garbage + 1));
    this.current = makeInstance(puzzle, { mirror, garbage, hole: Math.floor(this.rand() * 10) });
    this.goalIndex = 0;
    this.missedThis = false;
    // 힌트용 풀이: 그림이 뜻한 자리로 (빠름). 퍼즐 검증 테스트가 늘 풀리는 것을 확인한다
    const spec = { board: this.current.board, queue: this.current.queue, hold: puzzle.hold, goals: this.current.goals };
    const s = solvePuzzle(spec, this.rules, { prefer: this.current.prefer, strict: true });
    this.solution = s.result === 'solved' ? s.steps : [];
  }

  get goal(): SpinGoal | undefined {
    return this.current.goals[this.goalIndex];
  }

  /** 지금 판의 게임 상태 */
  game(rules: RuleConfig): GameState {
    return newGame({ board: this.current.board, queue: this.current.queue, rules });
  }

  /**
   * 놓은 블록 판정. board/rest/hold는 놓은 뒤(줄 삭제 뒤) 상태.
   * 틀리면 그 블록은 되돌려야 한다 (화면이 runner.undo).
   */
  judge(
    type: PieceType,
    spin: SpinKind,
    lines: number,
    after: { board: Board; rest: PieceType[]; hold: PieceType | null },
  ): TSpinJudgement {
    this.pieces++;
    const cls = classifyPlacement(this.goal, type, spin, lines);
    const miss = (reason: TSpinJudgement['reason']): TSpinJudgement => {
      this.mistakes++;
      this.missedThis = true;
      if (this.config.failAt && this.mistakes >= this.config.failAt) {
        this.failed = true;
        this.done = true;
      }
      return { ok: false, reason, goalHit: false, solved: false, finished: this.done };
    };
    if (cls === 'wrong-clear' || cls === 'wrong-spin') return miss(cls);
    if (cls === 'plain') {
      // 이 자리에서는 남은 블록으로 목표를 못 만드는지 (한도 안에서 확인, 모르면 넘어감)
      const spec = { board: after.board, queue: after.rest, hold: this.current.puzzle.hold, goals: this.current.goals.slice(this.goalIndex), initialHold: after.hold };
      // 그림대로 풀리면 바로 통과, 아니면 작은 한도로 전부 찾아 본다 (화면이 멈추지 않게, 모르면 넘어감)
      const quick = solvePuzzle(spec, this.rules, { prefer: this.current.prefer, strict: true });
      if (quick.result !== 'solved' && solvePuzzle(spec, this.rules, { prefer: this.current.prefer, budget: DEAD_END_BUDGET }).result === 'impossible')
        return miss('dead-end');
      return { ok: true, goalHit: false, solved: false, finished: false };
    }
    this.goalIndex++;
    if (this.goalIndex < this.current.goals.length) return { ok: true, goalHit: true, solved: false, finished: false };
    this.solvedCount++;
    if (this.config.count !== null && this.solvedCount >= this.config.count) {
      this.done = true;
      return { ok: true, goalHit: true, solved: true, finished: true };
    }
    this.next();
    return { ok: true, goalHit: true, solved: true, finished: false };
  }

  /** 제한 시간이 지나면 실패로 끝낸다 */
  timeUp() {
    this.failed = true;
    this.done = true;
  }

  result(timeMs: number): LevelResult {
    const correct = this.pieces - this.mistakes;
    return {
      completed: this.done && !this.failed,
      pieces: this.pieces,
      correct,
      mistakes: this.mistakes,
      accuracy: this.pieces ? correct / this.pieces : 0,
      pps: timeMs > 0 ? correct / (timeMs / 1000) : 0,
      timeMs,
    };
  }
}
