import { describe, expect, it } from 'vitest';
import type { ClearInfo } from '../../src/core';
import { clearName, popupFor } from '../../src/ui/labels';

const clear = (over: Partial<ClearInfo>): ClearInfo => ({
  lines: 0,
  spin: 'none',
  spinPiece: null,
  perfectClear: false,
  b2b: -1,
  combo: -1,
  attack: 0,
  surge: [],
  garbageCleared: 0,
  clearedRows: [],
  ...over,
});

describe('클리어 문구', () => {
  it('이름', () => {
    expect(clearName(clear({ lines: 4 }))).toBe('QUAD');
    expect(clearName(clear({ lines: 2, spin: 'full', spinPiece: 'T' }))).toBe('T-SPIN DOUBLE');
    expect(clearName(clear({ lines: 1, spin: 'mini', spinPiece: 'S' }))).toBe('S-SPIN MINI SINGLE');
    expect(clearName(clear({ lines: 0, spin: 'full', spinPiece: 'T' }))).toBe('T-SPIN');
  });

  it('줄도 스핀도 없으면 띄우지 않는다', () => {
    expect(popupFor(clear({}), 'T', 0)).toBeNull();
  });

  it('B2B·콤보·PC·서지를 함께 띄운다', () => {
    const p = popupFor(clear({ lines: 4, b2b: 2, combo: 3, perfectClear: true, surge: [1, 1, 2] }), 'I', 0);
    expect(p?.lines.map((l) => l.text)).toEqual(['SURGE 4', 'QUAD', 'B2B ×2', '3 COMBO', 'PERFECT CLEAR']);
  });
});
