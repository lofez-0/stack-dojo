import type { PieceType } from '../core/types';

/** 블록 색: 네온 톤 (stack-dojo 고유 팔레트) */
export const PIECE_COLORS: Record<PieceType | 'X', string> = {
  I: '#2ee6ff',
  O: '#ffd23f',
  T: '#c15bff',
  S: '#4dff88',
  Z: '#ff4d6a',
  J: '#4f7bff',
  L: '#ff9a3d',
  X: '#5b6178',
};

export const UI = {
  boardBg: 'rgba(6, 6, 14, 0.86)',
  gridLine: 'rgba(140, 150, 255, 0.07)',
  edgeA: '#2ee6ff',
  edgeB: '#ff4fd8',
  panelText: '#8b8fb5',
  text: '#f1f0ff',
  accent: '#ff4fd8',
  accent2: '#2ee6ff',
  gold: '#ffd23f',
  danger: '#ff3d5e',
};

/** 셀 값(1~8) → 색 */
export function cellColor(v: number): string {
  return [PIECE_COLORS.X, PIECE_COLORS.I, PIECE_COLORS.O, PIECE_COLORS.T, PIECE_COLORS.S, PIECE_COLORS.Z, PIECE_COLORS.J, PIECE_COLORS.L, PIECE_COLORS.X][v] ?? PIECE_COLORS.X;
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

/** hex 색 + 투명도 */
export function alpha(hex: string, a: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 0xff}, ${(n >> 8) & 0xff}, ${n & 0xff}, ${a})`;
}
