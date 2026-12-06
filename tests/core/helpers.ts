import { boardFromRows, boardToRows, newGame, type ActivePiece, type GameState, type PieceType } from '../../src/core';

/** 고정 큐로 시작하는 게임 (rows는 위쪽 줄 먼저) */
export function game(rows: string[], queue: PieceType[], hold: PieceType | null = null): GameState {
  return newGame({ board: boardFromRows(rows), queue, hold });
}

export function rows(s: GameState): string[] {
  return boardToRows(s.board);
}

export function active(s: GameState): ActivePiece {
  if (!s.active) throw new Error('no active piece');
  return s.active;
}
