import type { PieceType } from '../core/types';

/** 블록 색: 채도를 조금 눌러 납작하게 칠한 stack-dojo 고유 팔레트 */
export const PIECE_COLORS: Record<PieceType | 'X', string> = {
  I: '#35bdd3',
  O: '#e8b52e',
  T: '#9c4fd0',
  S: '#5bb544',
  Z: '#d6434c',
  J: '#3f66cc',
  L: '#e07c2b',
  X: '#5c5d66',
};

/** 캔버스 글꼴: 숫자·영문은 좁고 굵은 글꼴, 한글은 시스템 글꼴 */
export const FONT_DISPLAY = "'Bahnschrift', 'DIN Alternate', 'Arial Narrow', 'Malgun Gothic', sans-serif";

export const UI = {
  boardBg: '#09090c',
  gridLine: 'rgba(255, 255, 255, 0.05)',
  frame: '#c9cad3',
  panel: '#141419',
  panelLine: '#2a2a33',
  panelText: '#8d8f9c',
  text: '#f2f2f5',
  accent: '#ffb020',
  accent2: '#35bdd3',
  gold: '#e8b52e',
  danger: '#e5484d',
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
