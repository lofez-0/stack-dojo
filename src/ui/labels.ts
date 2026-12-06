import type { ClearInfo, PieceType } from '../core/types';
import { PIECE_COLORS, UI } from './theme';
import type { Popup } from './renderer';

const LINE_NAMES = ['', 'SINGLE', 'DOUBLE', 'TRIPLE', 'QUAD'];

/** 클리어 이름: "T-SPIN DOUBLE", "S-SPIN MINI SINGLE", "QUAD" … */
export function clearName(clear: ClearInfo): string {
  const lines = LINE_NAMES[Math.min(clear.lines, 4)] ?? '';
  if (clear.spin === 'none') return clear.lines >= 4 ? 'QUAD' : lines;
  const spin = `${clear.spinPiece ?? 'T'}-SPIN${clear.spin === 'mini' ? ' MINI' : ''}`;
  return lines ? `${spin} ${lines}` : spin;
}

/** 클리어 문구. 줄도 안 지우고 스핀도 아니면 null */
export function popupFor(clear: ClearInfo, piece: PieceType, at: number): Popup | null {
  if (clear.lines === 0 && clear.spin === 'none') return null;
  const lines: Popup['lines'] = [];
  if (clear.surge.length) {
    lines.push({ text: `SURGE ${clear.surge.reduce((a, b) => a + b, 0)}`, color: UI.accent, size: 0.7 });
  }
  const special = clear.spin !== 'none' || clear.lines >= 4;
  const color = clear.spin !== 'none' ? PIECE_COLORS[clear.spinPiece ?? piece] : special ? PIECE_COLORS.I : UI.panelText;
  lines.push({ text: clearName(clear), color, size: special ? 0.72 : 0.55 });
  if (clear.b2b >= 1) lines.push({ text: `B2B ×${clear.b2b}`, color: UI.accent2, size: 0.55 });
  if (clear.combo >= 1) lines.push({ text: `${clear.combo} COMBO`, color: UI.text, size: 0.55 });
  if (clear.perfectClear) lines.push({ text: 'PERFECT CLEAR', color: UI.accent, size: 0.75 });
  return { lines, at };
}
