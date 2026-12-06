import { collides, isSolid } from './board';
import type { Board } from './board';
import type { ActivePiece, PieceType, RuleConfig, SpinKind } from './types';

/** T 상자 중심 기준 네 모서리, 회전 상태별로 "앞쪽"(T의 튀어나온 쪽) 두 개를 먼저 둔다 */
const T_CORNERS: Record<number, [front: [number, number][], back: [number, number][]]> = {
  0: [[[-1, 1], [1, 1]], [[-1, -1], [1, -1]]],
  1: [[[1, 1], [1, -1]], [[-1, 1], [-1, -1]]],
  2: [[[-1, -1], [1, -1]], [[-1, 1], [1, 1]]],
  3: [[[-1, 1], [-1, -1]], [[1, 1], [1, -1]]],
};

/** 위·왼쪽·오른쪽 어디로도 한 칸 못 움직이면 true */
export function isImmobile(board: Board, p: ActivePiece): boolean {
  return (
    collides(board, p.type, p.rot, p.x, p.y + 1) &&
    collides(board, p.type, p.rot, p.x - 1, p.y) &&
    collides(board, p.type, p.rot, p.x + 1, p.y)
  );
}

export function detectTSpin(board: Board, p: ActivePiece): SpinKind {
  if (p.type !== 'T' || p.lastKick === null) return 'none';
  const cx = p.x + 1;
  const cy = p.y - 1;
  const [front, back] = T_CORNERS[p.rot]!;
  const filled = ([dx, dy]: [number, number]) => isSolid(board, cx + dx, cy + dy);
  const frontCount = front.filter(filled).length;
  const backCount = back.filter(filled).length;
  if (frontCount + backCount < 3) return 'none';
  if (frontCount === 2) return 'full';
  // 앞쪽 모서리가 하나뿐이면 미니. 단, SRS 마지막 킥(TST 킥)으로 들어왔으면 정식 T-스핀.
  return p.lastKick === 4 ? 'full' : 'mini';
}

/**
 * 블록을 고정하기 직전 상태로 스핀을 판정한다.
 * - T: 3코너 규칙
 * - all-mini 규칙이면 T 외 블록도, 회전으로 들어와서 꼼짝 못 하면 미니 스핀
 */
export function detectSpin(
  board: Board,
  p: ActivePiece,
  rules: RuleConfig,
): { spin: SpinKind; piece: PieceType | null } {
  if (p.lastKick === null) return { spin: 'none', piece: null };
  if (p.type === 'T') {
    const spin = detectTSpin(board, p);
    if (spin !== 'none') return { spin, piece: 'T' };
    if (rules.spinRule === 'all-mini' && isImmobile(board, p)) return { spin: 'mini', piece: 'T' };
    return { spin: 'none', piece: null };
  }
  if (rules.spinRule === 'all-mini' && isImmobile(board, p)) return { spin: 'mini', piece: p.type };
  return { spin: 'none', piece: null };
}
