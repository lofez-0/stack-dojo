import { isGrounded, newGame, step } from '../core/game';
import type { Action, GameEvent, GameState } from '../core/types';
import { FRAME_MS, SDF_INSTANT, type Control, type Handling } from '../settings';

/** prev는 이 동작 직전 상태 (하드 드롭 궤적 같은 효과에 쓴다) */
export type RunnerListener = (event: GameEvent, runner: Runner, prev: GameState) => void;

export interface RunnerOptions {
  handling: Handling;
  /** 새 판을 만드는 함수 (자유 연습은 7-bag 새 게임, 드릴은 퍼즐 판) */
  makeGame?: () => GameState;
}

/** 소프트 드롭 최소 중력 (칸/프레임). TETR.IO: 중력 × SDF, 최소 0.05 × SDF */
const SOFT_DROP_MIN_GRAVITY = 0.05;
/** 프레임 단위 시간을 ms로 바꿀 때 생기는 부동소수 오차 허용치 */
const EPS = 1e-6;

/**
 * 시간과 키 입력을 엔진 동작으로 바꾸는 실행기.
 * DOM을 모르고, 시각(now, ms)을 받아서 동작하므로 테스트에서 시간을 직접 넣을 수 있다.
 */
export class Runner {
  state: GameState;
  handling: Handling;
  private readonly makeGame: () => GameState;
  private readonly listeners = new Set<RunnerListener>();

  /** 블록마다 생성 직후 상태 (되돌리기용) */
  private history: GameState[] = [];
  private spawnState: GameState;

  // 입력
  private heldLeft = false;
  private heldRight = false;
  private dir: -1 | 0 | 1 = 0;
  private soft = false;
  private dasAt = 0;
  private nextRepeat = 0;
  private pauseUntil = 0;

  // 낙하·고정
  private lastUpdate: number | null = null;
  private gravityAcc = 0;
  private lockStart: number | null = null;
  private resets = 0;
  private lowestY = Infinity;

  // 통계
  startTime: number | null = null;
  endTime: number | null = null;
  keyPresses = 0;
  maxCombo = -1;
  /** 지금 블록에서 누른 이동·회전·소프트 드롭 수 (파이네스 판정용) */
  pieceInputs = 0;
  /** 방금 놓인 블록에서 누른 입력 수 (place 이벤트 때 읽는다) */
  placedInputs = 0;

  constructor(opts: RunnerOptions) {
    this.handling = opts.handling;
    this.makeGame = opts.makeGame ?? (() => newGame({ seed: (Math.random() * 2 ** 31) | 0 }));
    this.state = this.makeGame();
    this.spawnState = this.state;
    this.resetPieceTimers(0);
  }

  on(listener: RunnerListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  get dasMs(): number {
    return this.handling.das * FRAME_MS;
  }
  get arrMs(): number {
    return this.handling.arr * FRAME_MS;
  }
  get dcdMs(): number {
    return this.handling.dcd * FRAME_MS;
  }

  /** 지난 시간 (ms). 첫 입력 전이면 0 */
  elapsed(now: number): number {
    if (this.startTime === null) return 0;
    return (this.endTime ?? now) - this.startTime;
  }

  canUndo(): boolean {
    return this.history.length > 0;
  }

  // ───────── 입력 ─────────

  press(control: Control, now: number): void {
    if (control === 'undo') return void this.undo(now);
    if (control === 'reset') return this.restart(now);
    if (this.state.over || !this.state.active) return;
    if (this.startTime === null) this.startTime = now;
    this.keyPresses++;
    if (control !== 'hardDrop' && control !== 'hold') this.pieceInputs++;
    this.update(now);

    switch (control) {
      case 'left':
      case 'right': {
        const d = control === 'left' ? -1 : 1;
        if (d === -1) this.heldLeft = true;
        else this.heldRight = true;
        this.dir = d;
        this.dasAt = now + this.dasMs;
        this.nextRepeat = this.dasAt;
        if (this.apply({ type: 'move', dx: d }, now)) this.afterMove(now);
        break;
      }
      case 'softDrop':
        this.soft = true;
        if (this.handling.sdf >= SDF_INSTANT) this.apply({ type: 'sonicDrop' }, now);
        break;
      case 'hardDrop':
        this.apply({ type: 'hardDrop' }, now);
        break;
      case 'rotateCW':
      case 'rotateCCW':
      case 'rotate180': {
        const dir = control === 'rotateCW' ? 'cw' : control === 'rotateCCW' ? 'ccw' : '180';
        if (this.apply({ type: 'rotate', dir }, now)) {
          this.afterMove(now);
          this.pauseUntil = Math.max(this.pauseUntil, now + this.dcdMs);
        }
        break;
      }
      case 'hold':
        this.apply({ type: 'hold' }, now);
        break;
    }
    this.checkLock(now);
  }

  release(control: Control, now: number): void {
    this.update(now);
    if (control === 'left' || control === 'right') {
      const d = control === 'left' ? -1 : 1;
      if (d === -1) this.heldLeft = false;
      else this.heldRight = false;
      if (this.dir === d) {
        const other = d === -1 ? this.heldRight : this.heldLeft;
        this.dir = other ? ((-d) as -1 | 1) : 0;
        if (other) {
          this.dasAt = now + this.dasMs;
          this.nextRepeat = this.dasAt;
        }
      }
    } else if (control === 'softDrop') {
      this.soft = false;
    }
  }

  /** 키를 모두 뗀 것으로 (창이 포커스를 잃었을 때) */
  releaseAll(now: number): void {
    for (const c of ['left', 'right', 'softDrop'] as const) this.release(c, now);
  }

  // ───────── 시간 진행 ─────────

  /** 멈춘 동안(설정 창 등) 흐른 시간을 없던 것으로: 시계·락 딜레이·DAS를 모두 뒤로 민다 */
  skipTime(now: number): void {
    const dt = Math.max(0, now - (this.lastUpdate ?? now));
    this.lastUpdate = now;
    if (dt === 0) return;
    if (this.startTime !== null && this.endTime === null) this.startTime += dt;
    if (this.lockStart !== null) this.lockStart += dt;
    this.dasAt += dt;
    this.nextRepeat += dt;
    this.pauseUntil += dt;
  }

  update(now: number): void {
    const last = this.lastUpdate ?? now;
    this.lastUpdate = now;
    const dt = Math.max(0, now - last);
    if (this.state.over || !this.state.active) return;

    this.autoRepeat(now);
    this.fall(now, dt);
    this.checkLock(now);
  }

  private autoRepeat(now: number): void {
    if (this.dir === 0 || now + EPS < this.dasAt || now + EPS < this.pauseUntil) return;
    if (this.handling.arr === 0) {
      if (this.apply({ type: 'dash', dx: this.dir }, now)) this.afterMove(now);
      return;
    }
    this.nextRepeat = Math.max(this.nextRepeat, this.pauseUntil);
    for (let i = 0; i < 20 && this.nextRepeat <= now + EPS; i++) {
      if (!this.apply({ type: 'move', dx: this.dir }, now)) {
        // 벽에 막혀 있으면 계속 시도만 한다 (블록이 바뀌면 다시 움직임)
        this.nextRepeat = now;
        break;
      }
      this.afterMove(now);
      this.nextRepeat += this.arrMs;
    }
  }

  private fall(now: number, dt: number): void {
    const g = this.state.rules.gravity;
    if (this.soft && this.handling.sdf >= SDF_INSTANT) {
      if (this.apply({ type: 'sonicDrop' }, now)) this.afterFall();
      return;
    }
    const rate = this.soft ? Math.max(g, SOFT_DROP_MIN_GRAVITY) * this.handling.sdf : g;
    this.gravityAcc += (rate * dt) / FRAME_MS;
    while (this.gravityAcc >= 1 && this.state.active) {
      this.gravityAcc -= 1;
      if (!this.apply({ type: 'drop' }, now)) {
        this.gravityAcc = 0;
        break;
      }
      this.afterFall();
    }
  }

  private checkLock(now: number): void {
    if (!this.state.active) return;
    if (!isGrounded(this.state)) {
      this.lockStart = null;
      return;
    }
    if (this.lockStart === null) this.lockStart = now;
    // 리셋을 다 쓰면 바닥에 닿는 즉시 고정
    const { lockDelayMs, lockResets } = this.state.rules;
    if (now - this.lockStart + EPS >= lockDelayMs || this.resets >= lockResets) {
      this.apply({ type: 'lock' }, now);
    }
  }

  /** 이동·회전 성공 뒤: 바닥에 닿아 있었다면 락 딜레이를 다시 늘린다 (최대 lockResets번) */
  private afterMove(now: number): void {
    this.updateLowest();
    if (this.lockStart !== null && this.resets < this.state.rules.lockResets) {
      this.resets++;
      this.lockStart = now;
    }
    if (!isGrounded(this.state)) this.lockStart = null;
  }

  private afterFall(): void {
    this.updateLowest();
  }

  /** 더 낮은 줄에 처음 닿으면 리셋 횟수를 되돌린다 */
  private updateLowest(): void {
    const p = this.state.active;
    if (p && p.y < this.lowestY) {
      this.lowestY = p.y;
      this.resets = 0;
    }
  }

  private resetPieceTimers(now: number): void {
    this.gravityAcc = 0;
    this.lockStart = null;
    this.resets = 0;
    this.lowestY = this.state.active?.y ?? Infinity;
    this.pauseUntil = Math.max(this.pauseUntil, now + this.dcdMs);
  }

  // ───────── 엔진 호출 ─────────

  private apply(action: Action, now: number): boolean {
    const before = this.spawnState;
    const prev = this.state;
    const r = step(this.state, action);
    if (!r.ok) return false;
    this.state = r.state;
    let spawned = false;
    for (const e of r.events) {
      if (e.type === 'place') {
        this.placedInputs = this.pieceInputs;
        this.pieceInputs = 0;
        this.history.push(before);
        this.maxCombo = Math.max(this.maxCombo, e.placement.clear.combo);
      }
      if (e.type === 'spawn') spawned = true;
      if (e.type === 'gameOver') this.endTime = now;
    }
    if (r.events.some((e) => e.type === 'place')) this.spawnState = this.state;
    if (spawned) this.resetPieceTimers(now);
    if (r.state.active === null && !r.state.over) this.endTime = now; // 고정 큐를 다 씀
    for (const e of r.events) for (const l of this.listeners) l(e, this, prev);
    return true;
  }

  // ───────── 되돌리기·다시 시작 ─────────

  undo(now: number): boolean {
    const prev = this.history.pop();
    if (!prev) return false;
    this.state = prev;
    this.spawnState = prev;
    this.endTime = null;
    this.resetPieceTimers(now);
    return true;
  }

  /**
   * 판을 바깥에서 바꾼다 (드릴이 놓을 때마다 다음 목표 판을 넣을 때).
   * 시계·입력 수는 그대로 두고, 되돌리기 기록은 비운다.
   */
  replaceState(state: GameState, now: number): void {
    this.state = state;
    this.spawnState = state;
    this.history = [];
    this.pieceInputs = 0;
    this.endTime = null;
    this.resetPieceTimers(now);
  }

  restart(now: number): void {
    this.state = this.makeGame();
    this.spawnState = this.state;
    this.history = [];
    this.startTime = null;
    this.endTime = null;
    this.keyPresses = 0;
    this.maxCombo = -1;
    this.pieceInputs = 0;
    this.soft = false;
    this.resetPieceTimers(now);
    this.pauseUntil = 0;
  }
}
