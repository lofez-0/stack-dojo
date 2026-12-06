/** 블록 종류. 순서는 보드 셀 값(1~7)과 같다. */
export const PIECES = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'] as const;
export type PieceType = (typeof PIECES)[number];

/** 회전 상태: 0 = 생성, 1 = R(시계 90), 2 = 180, 3 = L(반시계 90) */
export type Rotation = 0 | 1 | 2 | 3;

export type RotateDir = 'cw' | 'ccw' | '180';

/** 보드 셀 값: 0 빈칸, 1~7 블록(PIECES 순서 + 1), 8 쓰레기(회색) */
export const EMPTY = 0;
export const GARBAGE = 8;
export type CellValue = number;

export const BOARD_WIDTH = 10;
export const BOARD_HEIGHT = 40;
export const VISIBLE_HEIGHT = 20;

/** 좌표는 x: 0(왼쪽)~9, y: 0(바닥)부터 위로 증가 */
export interface Point {
  x: number;
  y: number;
}

export interface ActivePiece {
  type: PieceType;
  rot: Rotation;
  /** 블록 상자의 왼쪽 위 칸. 상자 칸 (c, r)은 보드 (x + c, y - r)에 놓인다. */
  x: number;
  y: number;
  /** 마지막으로 성공한 동작이 회전이면 그때 쓴 킥 번호(0부터), 아니면 null */
  lastKick: number | null;
  /** 마지막 회전 방향 (스핀 판정용) */
  lastRotate: RotateDir | null;
}

export type SpinKind = 'none' | 'mini' | 'full';

export type SpinRule = 'T-only' | 'all-mini';

export interface RuleConfig {
  /** 고정까지 기다리는 시간 (TETR.IO 30프레임) */
  lockDelayMs: number;
  /** 바닥에 닿은 뒤 이동·회전으로 락 딜레이를 다시 늘릴 수 있는 횟수 */
  lockResets: number;
  /** 중력: 프레임(1/60초)당 내려가는 칸 수 */
  gravity: number;
  /** 다음 블록 미리보기 개수 */
  previews: number;
  holdEnabled: boolean;
  /** 180도 회전 허용 */
  allow180: boolean;
  spinRule: SpinRule;
}

export const DEFAULT_RULES: RuleConfig = {
  lockDelayMs: 500,
  lockResets: 15,
  gravity: 0.02,
  previews: 5,
  holdEnabled: true,
  allow180: true,
  spinRule: 'all-mini',
};

export interface ClearInfo {
  lines: number;
  spin: SpinKind;
  /** 스핀한 블록 (spin이 none이면 null) */
  spinPiece: PieceType | null;
  perfectClear: boolean;
  /** 이 클리어 뒤의 B2B 연속 수 (-1 = 없음) */
  b2b: number;
  /** 이 클리어 뒤의 콤보 수 (-1 = 없음) */
  combo: number;
  /** 이 클리어로 보낸 줄 수 (서지·PC 포함) */
  attack: number;
  /** B2B가 끊길 때 터진 서지 공격 (3개로 나눠 보냄, 없으면 빈 배열) */
  surge: number[];
  /** 지운 줄 중 쓰레기 줄 수 */
  garbageCleared: number;
  /** 지운 줄 번호 (지우기 전 좌표, 아래부터) */
  clearedRows: number[];
}

export interface Placement {
  type: PieceType;
  rot: Rotation;
  x: number;
  y: number;
  /** 놓인 칸 (줄 삭제 전 좌표) */
  cells: Point[];
  clear: ClearInfo;
}

export interface GameStats {
  pieces: number;
  lines: number;
  attack: number;
  holds: number;
}

export interface GameState {
  board: Uint8Array;
  active: ActivePiece | null;
  hold: PieceType | null;
  /** 이번 블록에서 홀드를 이미 썼는지 */
  holdUsed: boolean;
  /** 다음에 나올 블록들 (미리보기보다 길게 유지) */
  queue: PieceType[];
  /** 7-bag 난수 상태. null이면 고정 큐 (7-bag으로 채우지 않음) */
  rng: number | null;
  combo: number;
  b2b: number;
  stats: GameStats;
  over: boolean;
  rules: RuleConfig;
}

export type Action =
  | { type: 'move'; dx: -1 | 1 }
  /** 벽(또는 블록)에 닿을 때까지 이동 — DAS/ARR 0 */
  | { type: 'dash'; dx: -1 | 1 }
  | { type: 'rotate'; dir: RotateDir }
  /** 한 칸 내리기 (소프트 드롭 1칸 또는 중력) */
  | { type: 'drop' }
  /** 바닥까지 내리되 고정하지 않음 (SDF 무한) */
  | { type: 'sonicDrop' }
  | { type: 'hardDrop' }
  /** 지금 위치에 고정 (락 딜레이가 끝났을 때) */
  | { type: 'lock' }
  | { type: 'hold' };

export type GameEvent =
  | { type: 'spawn'; piece: PieceType }
  | { type: 'hold'; piece: PieceType }
  | { type: 'place'; placement: Placement }
  | { type: 'gameOver' };

export interface StepResult {
  state: GameState;
  /** 동작이 실제로 무언가를 바꿨는지 (막혀서 못 움직이면 false) */
  ok: boolean;
  events: GameEvent[];
}
