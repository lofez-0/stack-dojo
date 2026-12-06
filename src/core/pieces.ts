import { PIECES, type PieceType, type Point, type Rotation } from './types';

/** 상자 안 좌표 (c: 열, r: 위에서부터 행) */
type BoxCell = readonly [c: number, r: number];

const SPAWN_SHAPES: Record<PieceType, { size: number; cells: BoxCell[] }> = {
  I: { size: 4, cells: [[0, 1], [1, 1], [2, 1], [3, 1]] },
  O: { size: 4, cells: [[1, 0], [2, 0], [1, 1], [2, 1]] },
  T: { size: 3, cells: [[1, 0], [0, 1], [1, 1], [2, 1]] },
  S: { size: 3, cells: [[1, 0], [2, 0], [0, 1], [1, 1]] },
  Z: { size: 3, cells: [[0, 0], [1, 0], [1, 1], [2, 1]] },
  J: { size: 3, cells: [[0, 0], [0, 1], [1, 1], [2, 1]] },
  L: { size: 3, cells: [[2, 0], [0, 1], [1, 1], [2, 1]] },
};

function rotateCW(cells: BoxCell[], size: number): BoxCell[] {
  return cells.map(([c, r]) => [size - 1 - r, c] as const);
}

/** SHAPES[type][rot] = 상자 안 칸 4개 */
export const SHAPES: Record<PieceType, BoxCell[][]> = Object.fromEntries(
  PIECES.map((type) => {
    const { size, cells } = SPAWN_SHAPES[type];
    const states: BoxCell[][] = [cells];
    for (let i = 1; i < 4; i++) {
      // O는 회전해도 같은 자리에 있다
      states.push(type === 'O' ? cells : rotateCW(states[i - 1]!, size));
    }
    return [type, states];
  }),
) as Record<PieceType, BoxCell[][]>;

export function boxSize(type: PieceType): number {
  return SPAWN_SHAPES[type].size;
}

/** 블록이 차지하는 보드 칸 */
export function pieceCells(type: PieceType, rot: Rotation, x: number, y: number): Point[] {
  return SHAPES[type][rot]!.map(([c, r]) => ({ x: x + c, y: y - r }));
}

/**
 * 생성 위치 (TETR.IO): 상자 왼쪽이 3열, 상자 위가 22행.
 * 블록의 아랫면이 21행(0부터 셈)에 오고, 보이는 판(0~19행) 바로 위 20행은 비어 있다.
 */
export const SPAWN_X = 3;
export const SPAWN_Y = 22;

/** 보드 셀 값 (1~7) */
export function pieceValue(type: PieceType): number {
  return PIECES.indexOf(type) + 1;
}

export function valueToPiece(v: number): PieceType | null {
  return v >= 1 && v <= 7 ? PIECES[v - 1]! : null;
}
