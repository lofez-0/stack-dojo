import { cellsKey, collides, type Board } from '../core/board';
import { dropY, tryRotate } from '../core/game';
import { pieceCells, SPAWN_X, SPAWN_Y } from '../core/pieces';
import type { ActivePiece, PieceType, Point, RotateDir } from '../core/types';

/**
 * 파이네스 입력 하나 = 키를 한 번 누르는 것.
 * L/R = 한 칸 탭, DL/DR = 끝까지 (DAS로 누르고 있기), CW/CCW/R180 = 회전.
 * 하드 드롭은 세지 않는다 (모든 배치에 똑같이 한 번).
 */
export type FinesseKey = 'L' | 'R' | 'DL' | 'DR' | 'CW' | 'CCW' | 'R180';

export const FINESSE_SYMBOL: Record<FinesseKey, string> = {
  L: '←',
  R: '→',
  DL: '⇤',
  DR: '⇥',
  CW: '↻',
  CCW: '↺',
  R180: '180',
};

export interface FinesseTarget {
  type: PieceType;
  /** 놓인 블록 (같은 칸을 차지하는 회전이 여럿이면 최소 입력으로 가는 쪽) */
  piece: ActivePiece;
  /** 하드 드롭한 뒤 차지하는 칸 */
  cells: Point[];
  key: string;
  /** 최소 입력 (같은 길이가 여럿이면 회전을 먼저 하는 쪽) */
  path: FinesseKey[];
}

/** 같은 길이일 때 이 순서로 먼저 찾는다: 회전 먼저, 탭, DAS */
const KEYS: FinesseKey[] = ['CW', 'CCW', 'R180', 'L', 'R', 'DL', 'DR'];
const ROTATE: Partial<Record<FinesseKey, RotateDir>> = { CW: 'cw', CCW: 'ccw', R180: '180' };

function shift(board: Board, p: ActivePiece, dx: number): ActivePiece | null {
  if (collides(board, p.type, p.rot, p.x + dx, p.y)) return null;
  return { ...p, x: p.x + dx, lastKick: null, lastRotate: null };
}

/** 입력 하나를 적용한 블록 (못 움직이면 null) */
export function applyFinesseKey(board: Board, p: ActivePiece, key: FinesseKey): ActivePiece | null {
  const dir = ROTATE[key];
  if (dir) return tryRotate(board, p, dir);
  if (key === 'L' || key === 'R') return shift(board, p, key === 'L' ? -1 : 1);
  const dx = key === 'DL' ? -1 : 1;
  let cur = shift(board, p, dx);
  if (!cur) return null;
  for (let next = shift(board, cur, dx); next; next = shift(board, cur, dx)) cur = next;
  return cur;
}

/**
 * 생성 위치에서 하드 드롭으로 갈 수 있는 모든 자리와 그 최소 입력.
 * 블록은 생성 높이에서 움직이고 (중력 없음) 마지막에 하드 드롭한다고 본다.
 * 자리는 회전 상태가 아니라 차지한 칸으로 구분한다 (S·Z·I의 두 가로 상태 등은 같은 자리).
 */
export function finesseTargets(board: Board, type: PieceType, allow180 = true): FinesseTarget[] {
  const start: ActivePiece = { type, rot: 0, x: SPAWN_X, y: SPAWN_Y, lastKick: null, lastRotate: null };
  if (collides(board, type, 0, start.x, start.y)) return [];
  const keys = allow180 ? KEYS : KEYS.filter((k) => k !== 'R180');

  const stateKey = (p: ActivePiece) => `${p.rot},${p.x},${p.y}`;
  const paths = new Map<string, FinesseKey[]>([[stateKey(start), []]]);
  const queue: ActivePiece[] = [start];
  const targets = new Map<string, FinesseTarget>();

  for (let i = 0; i < queue.length; i++) {
    const p = queue[i]!;
    const path = paths.get(stateKey(p))!;
    const y = dropY(board, p);
    const cells = pieceCells(type, p.rot, p.x, y);
    const key = cellsKey(cells);
    if (!targets.has(key)) targets.set(key, { type, piece: { ...p, y }, cells, key, path });

    for (const k of keys) {
      const next = applyFinesseKey(board, p, k);
      if (!next) continue;
      const sk = stateKey(next);
      if (paths.has(sk)) continue;
      paths.set(sk, [...path, k]);
      queue.push(next);
    }
  }
  return [...targets.values()];
}

/** 이 자리가 180도 회전이 있어야 가장 짧아지는지 */
export function needs180(board: Board, target: FinesseTarget): boolean {
  if (!target.path.includes('R180')) return false;
  const without = finesseTargets(board, target.type, false).find((t) => t.key === target.key);
  return !without || without.path.length > target.path.length;
}

export function finesseText(path: FinesseKey[]): string {
  return path.length ? path.map((k) => FINESSE_SYMBOL[k]).join(' ') : '바로 드롭';
}
