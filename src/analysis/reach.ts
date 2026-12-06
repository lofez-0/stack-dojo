import { cellsKey, clearLines, collides, isBoardEmpty, placePiece, type Board } from '../core/board';
import { tryRotate } from '../core/game';
import { pieceCells, SPAWN_X, SPAWN_Y } from '../core/pieces';
import { detectSpin } from '../core/spin';
import {
  DEFAULT_RULES,
  type Action,
  type ActivePiece,
  type PieceType,
  type Point,
  type RotateDir,
  type RuleConfig,
  type SpinKind,
} from '../core/types';

export interface ReachablePlacement {
  piece: ActivePiece;
  cells: Point[];
  key: string;
  spin: SpinKind;
  lines: number;
  perfectClear: boolean;
  /** 생성 위치에서 이 자리까지의 동작 (마지막은 lock) */
  path: Action[];
}

const ROTATIONS: RotateDir[] = ['cw', 'ccw', '180'];

function stateKey(p: ActivePiece): string {
  return `${p.rot},${p.x},${p.y},${p.lastKick ?? -1}`;
}

/**
 * 생성 위치에서 갈 수 있는 모든 고정 자리 (너비 우선 탐색).
 * 같은 칸·같은 스핀 결과는 가장 짧은 경로 하나만 남긴다.
 * 동작: 한 칸 이동, 회전 3종, 한 칸 내리기.
 */
export function reachablePlacements(
  board: Board,
  type: PieceType,
  rules: RuleConfig = DEFAULT_RULES,
): ReachablePlacement[] {
  const start: ActivePiece = { type, rot: 0, x: SPAWN_X, y: SPAWN_Y, lastKick: null, lastRotate: null };
  if (collides(board, type, 0, start.x, start.y)) return [];

  const seen = new Map<string, Action[]>([[stateKey(start), []]]);
  const queue: ActivePiece[] = [start];
  const results = new Map<string, ReachablePlacement>();

  for (let i = 0; i < queue.length; i++) {
    const p = queue[i]!;
    const path = seen.get(stateKey(p))!;
    const push = (next: ActivePiece | null, action: Action) => {
      if (!next) return;
      const k = stateKey(next);
      if (seen.has(k)) return;
      seen.set(k, [...path, action]);
      queue.push(next);
    };

    for (const dx of [-1, 1] as const) {
      if (!collides(board, type, p.rot, p.x + dx, p.y)) {
        push({ ...p, x: p.x + dx, lastKick: null, lastRotate: null }, { type: 'move', dx });
      }
    }
    for (const dir of ROTATIONS) {
      if (dir === '180' && !rules.allow180) continue;
      push(tryRotate(board, p, dir), { type: 'rotate', dir });
    }
    if (!collides(board, type, p.rot, p.x, p.y - 1)) {
      push({ ...p, y: p.y - 1, lastKick: null, lastRotate: null }, { type: 'drop' });
    } else {
      const cells = pieceCells(type, p.rot, p.x, p.y);
      const { spin } = detectSpin(board, p, rules);
      const key = cellsKey(cells);
      const resultKey = `${key}|${spin}`;
      if (!results.has(resultKey)) {
        const cleared = clearLines(placePiece(board, type, p.rot, p.x, p.y));
        results.set(resultKey, {
          piece: p,
          cells,
          key,
          spin,
          lines: cleared.lines,
          perfectClear: cleared.lines > 0 && isBoardEmpty(cleared.board),
          path: [...path, { type: 'lock' }],
        });
      }
    }
  }
  return [...results.values()];
}
