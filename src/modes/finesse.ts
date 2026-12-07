import { finesseTargets, needs180, type FinesseKey, type FinesseTarget } from '../analysis/finesse';
import { cellsKey, createBoard, type Board } from '../core/board';
import { newGame } from '../core/game';
import { nextRandom } from '../core/rng';
import { BOARD_WIDTH, GARBAGE, type GameState, type PieceType, type Point, type RuleConfig } from '../core/types';
import type { FinesseLevel } from '../levels/finesse';
import type { LevelResult } from '../levels/types';

/** 지금 놓아야 할 블록과 자리 */
export interface FinesseTask {
  piece: PieceType;
  board: Board;
  target: FinesseTarget;
}

export interface FinesseJudgement {
  /** 목표 칸에 놓았는지 */
  onTarget: boolean;
  /** 누른 입력 수 (이동·회전·소프트 드롭) */
  inputs: number;
  /** 목표까지의 최소 입력 */
  optimal: FinesseKey[];
  /** 목표 칸에, 최소 입력 이하로 */
  ok: boolean;
}

/** 미리보기로 보여 줄 다음 블록 수 */
const UPCOMING = 5;
/** 쌓인 판의 최고 높이 */
const STACK_MAX = 4;

/**
 * 파이네스 레벨 한 판의 진행과 판정. 시간·키보드·화면을 모른다 (시드로 결정적).
 * 놓을 때마다 judge()에 놓인 칸과 입력 수를 넣으면 다음 목표로 넘어간다.
 */
export class FinesseSession {
  readonly level: FinesseLevel;
  readonly allow180: boolean;
  task: FinesseTask;
  upcoming: PieceType[] = [];
  pieces = 0;
  correct = 0;
  mistakes = 0;
  /** 끝났는지 (개수를 채웠거나 실수 한도) */
  done = false;
  /** 실수 한도로 끝났는지 */
  failed = false;
  last: FinesseJudgement | null = null;

  private rng: number;
  private bag: PieceType[] = [];

  constructor(level: FinesseLevel, seed: number, allow180: boolean) {
    this.level = level;
    // 180도 레벨은 설정과 상관없이 180도 회전을 켠다
    this.allow180 = level.config.only180 ? true : allow180;
    this.rng = seed | 0;
    this.task = this.makeTask(this.nextPiece(), null);
    for (let i = 0; i < UPCOMING; i++) this.upcoming.push(this.nextPiece());
  }

  get count(): number | null {
    return this.level.config.count;
  }

  /** 엔진이 쓸 규칙: 중력 없음 (하드 드롭으로만 놓음), 홀드 없음 */
  rules(base: RuleConfig): RuleConfig {
    return { ...base, gravity: 0, holdEnabled: false, allow180: this.allow180, previews: UPCOMING };
  }

  /** 지금 목표를 놓을 게임 상태 */
  game(base: RuleConfig): GameState {
    return newGame({ board: this.task.board, queue: [this.task.piece, ...this.upcoming], rules: this.rules(base) });
  }

  judge(cells: Point[], inputs: number): FinesseJudgement {
    const { target } = this.task;
    const onTarget = cellsKey(cells) === target.key;
    const j: FinesseJudgement = { onTarget, inputs, optimal: target.path, ok: onTarget && inputs <= target.path.length };
    this.last = j;
    this.pieces++;
    if (j.ok) this.correct++;
    else this.mistakes++;

    const { count, failAt, retry } = this.level.config;
    if (failAt !== undefined && this.mistakes >= failAt) {
      this.done = true;
      // 마스터는 틀려서 끝나는 것이 정상 종료
      this.failed = count !== null;
    } else if (count !== null && this.pieces >= count) {
      this.done = true;
    } else if (!j.ok && retry) {
      // 같은 목표를 다시 (판·블록 그대로)
    } else {
      const piece = this.upcoming.shift()!;
      this.upcoming.push(this.nextPiece());
      this.task = this.makeTask(piece, target.key);
    }
    return j;
  }

  result(timeMs: number): LevelResult {
    return {
      completed: this.done && !this.failed,
      pieces: this.pieces,
      correct: this.correct,
      mistakes: this.mistakes,
      accuracy: this.pieces ? this.correct / this.pieces : 0,
      pps: timeMs > 0 ? this.pieces / (timeMs / 1000) : 0,
      timeMs,
    };
  }

  // ───── 목표 만들기 ─────

  private random(): number {
    const [v, next] = nextRandom(this.rng);
    this.rng = next;
    return v;
  }

  private pick<T>(list: T[]): T {
    return list[Math.floor(this.random() * list.length)]!;
  }

  /** 레벨의 블록들을 한 번씩 섞은 가방에서 꺼낸다 */
  private nextPiece(): PieceType {
    if (this.bag.length === 0) {
      const bag = [...this.level.config.pieces];
      for (let i = bag.length - 1; i > 0; i--) {
        const j = Math.floor(this.random() * (i + 1));
        [bag[i], bag[j]] = [bag[j]!, bag[i]!];
      }
      this.bag = bag;
    }
    return this.bag.shift()!;
  }

  private makeTask(piece: PieceType, prevKey: string | null): FinesseTask {
    const board = this.level.config.stack ? this.makeStack() : createBoard();
    let targets = finesseTargets(board, piece, this.allow180);
    if (this.level.config.only180) {
      const flips = targets.filter((t) => needs180(board, t));
      if (flips.length) targets = flips;
    }
    // 바로 앞과 같은 자리는 되도록 피한다
    const fresh = targets.filter((t) => t.key !== prevKey);
    return { piece, board, target: this.pick(fresh.length ? fresh : targets) };
  }

  /** 낮게 쌓인 판: 높이 0~4로 울퉁불퉁, 한 열은 비워 둬서 꽉 찬 줄이 없다 */
  private makeStack(): Board {
    const board = createBoard();
    const well = Math.floor(this.random() * BOARD_WIDTH);
    let h = Math.floor(this.random() * 3);
    for (let x = 0; x < BOARD_WIDTH; x++) {
      h = Math.max(0, Math.min(STACK_MAX, h + Math.floor(this.random() * 3) - 1));
      if (x === well) continue;
      for (let y = 0; y < h; y++) board[y * BOARD_WIDTH + x] = GARBAGE;
    }
    return board;
  }
}
