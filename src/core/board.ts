import { pieceCells, pieceValue } from './pieces';
import {
  BOARD_HEIGHT,
  BOARD_WIDTH,
  EMPTY,
  GARBAGE,
  type PieceType,
  type Point,
  type Rotation,
} from './types';

export type Board = Uint8Array;

export function createBoard(): Board {
  return new Uint8Array(BOARD_WIDTH * BOARD_HEIGHT);
}

export function inBounds(x: number, y: number): boolean {
  return x >= 0 && x < BOARD_WIDTH && y >= 0 && y < BOARD_HEIGHT;
}

export function getCell(board: Board, x: number, y: number): number {
  return board[y * BOARD_WIDTH + x] ?? EMPTY;
}

/** 벽·바닥 밖이거나 블록이 있으면 true (판 위쪽 밖은 비어 있는 것으로 본다) */
export function isSolid(board: Board, x: number, y: number): boolean {
  if (x < 0 || x >= BOARD_WIDTH || y < 0) return true;
  if (y >= BOARD_HEIGHT) return false;
  return getCell(board, x, y) !== EMPTY;
}

export function collides(board: Board, type: PieceType, rot: Rotation, x: number, y: number): boolean {
  for (const p of pieceCells(type, rot, x, y)) {
    if (p.y >= BOARD_HEIGHT) return true;
    if (isSolid(board, p.x, p.y)) return true;
  }
  return false;
}

/** 블록을 놓은 새 보드 (원본은 그대로) */
export function placePiece(board: Board, type: PieceType, rot: Rotation, x: number, y: number): Board {
  const next = board.slice();
  const v = pieceValue(type);
  for (const p of pieceCells(type, rot, x, y)) next[p.y * BOARD_WIDTH + p.x] = v;
  return next;
}

export function isRowFull(board: Board, y: number): boolean {
  for (let x = 0; x < BOARD_WIDTH; x++) if (getCell(board, x, y) === EMPTY) return false;
  return true;
}

/** 꽉 찬 줄을 지운 새 보드, 지운 줄 수, 그중 쓰레기가 섞인 줄 수, 지운 줄 번호 */
export function clearLines(board: Board): { board: Board; lines: number; garbage: number; rows: number[] } {
  const next = new Uint8Array(board.length);
  let write = 0;
  let lines = 0;
  let garbage = 0;
  const rows: number[] = [];
  for (let y = 0; y < BOARD_HEIGHT; y++) {
    if (isRowFull(board, y)) {
      lines++;
      rows.push(y);
      if (board.subarray(y * BOARD_WIDTH, (y + 1) * BOARD_WIDTH).includes(GARBAGE)) garbage++;
      continue;
    }
    next.set(board.subarray(y * BOARD_WIDTH, (y + 1) * BOARD_WIDTH), write * BOARD_WIDTH);
    write++;
  }
  return { board: lines ? next : board, lines, garbage, rows };
}

export function isBoardEmpty(board: Board): boolean {
  return board.every((v) => v === EMPTY);
}

/** 블록이 있는 가장 높은 줄 + 1 (빈 판이면 0) */
export function stackHeight(board: Board): number {
  for (let y = BOARD_HEIGHT - 1; y >= 0; y--) {
    for (let x = 0; x < BOARD_WIDTH; x++) if (getCell(board, x, y) !== EMPTY) return y + 1;
  }
  return 0;
}

/**
 * 문자 격자로 보드 만들기 (테스트·퍼즐 데이터용).
 * 위쪽 줄이 먼저. '.' 빈칸, 'X'·'#' 쓰레기, I O T S Z J L 블록.
 */
export function boardFromRows(rows: string[]): Board {
  const board = createBoard();
  rows.forEach((row, i) => {
    const y = rows.length - 1 - i;
    [...row].forEach((ch, x) => {
      if (x >= BOARD_WIDTH) return;
      board[y * BOARD_WIDTH + x] = charToValue(ch);
    });
  });
  return board;
}

const CHARS = '.IOTSZJLX';

function charToValue(ch: string): number {
  if (ch === '#' || ch === 'G') return GARBAGE;
  const i = CHARS.indexOf(ch.toUpperCase());
  return i < 0 ? EMPTY : i;
}

/** 보드를 문자 격자로 (가장 높은 블록 줄까지) */
export function boardToRows(board: Board, minHeight = 0): string[] {
  const h = Math.max(stackHeight(board), minHeight);
  const rows: string[] = [];
  for (let y = h - 1; y >= 0; y--) {
    let row = '';
    for (let x = 0; x < BOARD_WIDTH; x++) row += CHARS[getCell(board, x, y)] ?? '?';
    rows.push(row);
  }
  return rows;
}

export function cellsKey(cells: Point[]): string {
  return cells
    .map((p) => p.y * BOARD_WIDTH + p.x)
    .sort((a, b) => a - b)
    .join(',');
}
