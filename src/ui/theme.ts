import type { PieceType } from '../core/types';

/** 블록 색 (가이드라인 색 계열, stack-dojo 톤으로 조정) */
export const PIECE_COLORS: Record<PieceType | 'X', string> = {
  I: '#3fd3f2',
  O: '#f4d03f',
  T: '#b35cf2',
  S: '#5fd66a',
  Z: '#f2545f',
  J: '#4f6ef2',
  L: '#f29a3f',
  X: '#5d6475',
};

export const UI = {
  bg: '#0a0c12',
  boardBg: '#0e1119',
  boardEdge: '#2a3042',
  gridLine: '#1b2030',
  panelText: '#9aa3b8',
  text: '#e8ecf5',
  accent: '#ff7a59',
  accent2: '#59d6c4',
  danger: '#ff4d6d',
};

/** 셀 값(1~8) → 색 */
export function cellColor(v: number): string {
  return (['', 'I', 'O', 'T', 'S', 'Z', 'J', 'L', 'X'] as const)
    .map((k) => (k ? PIECE_COLORS[k] : ''))[v] ?? PIECE_COLORS.X;
}

/** hex 색을 밝게(+)/어둡게(-) */
export function shade(hex: string, amount: number): string {
  const n = parseInt(hex.slice(1), 16);
  const ch = (shift: number) => {
    const c = (n >> shift) & 0xff;
    const v = amount >= 0 ? c + (255 - c) * amount : c * (1 + amount);
    return Math.round(Math.min(255, Math.max(0, v)));
  };
  return `rgb(${ch(16)}, ${ch(8)}, ${ch(0)})`;
}
