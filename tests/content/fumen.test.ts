import { describe, expect, it } from 'vitest';
import { decodeFumen, fumenPieceCells, pageRows, type FumenPage } from '../../src/content/fumen';
import { OPENERS } from '../../src/data/openers';

/** 앱 그림이 fumen 첫 가방 위에 다음 단계까지 더 그린 오프너 (출처: openers-catalog.md) */
const EXTENDED = new Set(['mko', 'c-spin', 'gamushiro']);

/**
 * 출처 fumen이 J·L 색을 바꿔 칠한 오프너. 그 색대로면 J가 L 모양이라 실제로 놓을 수 없어서
 * 앱은 모양에 맞게 색을 고쳤다 (I 가로·위 변형을 위아래로 뒤집은 그림이라 생긴 실수로 보인다).
 */
const RECOLORED: Record<string, Record<string, string>> = { 'pco-flat-i-bottom': { J: 'L', L: 'J' } };

/** 아래쪽을 맞춘 두 그림의 칸 (위쪽 줄이 먼저인 격자에서 아래부터 y) */
function cellAt(rows: string[], x: number, y: number): string {
  return rows[rows.length - 1 - y]?.[x] ?? '.';
}

/**
 * fumen 칸 f와 앱 칸 a가 맞는지.
 * 앱 소문자 = 스핀 자리 → fumen에서는 비었거나(쌓은 뒤) 그 블록(스핀한 뒤).
 * fumen 회색 X → 앱에서 색을 다시 입힌 블록 (출처가 첫 가방을 회색으로 그림).
 */
function same(f: string, a: string): boolean {
  if (a >= 'a' && a <= 'z') return f === '.' || f === a.toUpperCase();
  if (f === 'X') return a !== '.';
  return f === a;
}

function exact(app: string[], fumen: string[]): boolean {
  const h = Math.max(app.length, fumen.length);
  for (let y = 0; y < h; y++) for (let x = 0; x < 10; x++) if (!same(cellAt(fumen, x, y), cellAt(app, x, y))) return false;
  return true;
}

/** fumen의 블록이 모두 앱 그림의 같은 자리·같은 블록에 있다 */
function contained(app: string[], fumen: string[]): boolean {
  for (let y = 0; y < fumen.length; y++) {
    for (let x = 0; x < 10; x++) {
      const f = cellAt(fumen, x, y);
      if (f !== '.' && !same(f, cellAt(app, x, y))) return false;
    }
  }
  return true;
}

describe('fumen 디코더', () => {
  it('빈 판 한 페이지', () => {
    const pages = decodeFumen('v115@vhAAgH');
    expect(pages).toHaveLength(1);
    expect(pageRows(pages[0]!)).toEqual([]);
    expect(pages[0]!.operation).toBeNull();
  });

  it('주소째 넣어도 읽고, 47글자마다 끼운 ?는 건너뛴다', () => {
    const tki = OPENERS.find((o) => o.id === 'tki-3')!.fumens![0]!;
    expect(tki).toContain('?');
    const a = decodeFumen(tki);
    const b = decodeFumen(`https://harddrop.com/fumen/?${tki}`);
    expect(b.map((p) => pageRows(p))).toEqual(a.map((p) => pageRows(p)));
  });

  it('페이지를 넘길 때 꽉 찬 줄을 지운다 (TKI-3 TSD 뒤)', () => {
    const pages = decodeFumen(OPENERS.find((o) => o.id === 'tki-3')!.fumens![0]!);
    expect(pageRows(pages[1]!)).toEqual(['L..ZZ.S...', 'LTTTZZSSOO', 'LLTIIIISOO']);
    expect(pageRows(pages[2]!)).toEqual(['L..ZZ.S...']);
  });

  it('주석을 읽는다 (일본어 포함)', () => {
    const pages = decodeFumen(OPENERS.find((o) => o.id === 'mr-tspin-std')!.fumens![0]!);
    expect(pages[1]!.comment).toBe('1順目　TSS');
  });

  it('블록 칸: 회전마다 기준 칸 둘레 (T 생성 방향은 위로 볼록)', () => {
    const cells = (rotation: 'spawn' | 'right' | 'reverse' | 'left') =>
      fumenPieceCells({ type: 'T', rotation, x: 4, y: 1 })
        .map((c) => `${c.x},${c.y}`)
        .sort();
    expect(cells('spawn')).toEqual(['3,1', '4,1', '4,2', '5,1']);
    expect(cells('right')).toEqual(['4,0', '4,1', '4,2', '5,1']);
    expect(cells('reverse')).toEqual(['3,1', '4,0', '4,1', '5,1']);
    expect(cells('left')).toEqual(['3,1', '4,0', '4,1', '4,2']);
  });
});

describe('오프너 판 그림 = 출처 fumen', () => {
  const withFumen = OPENERS.filter((o) => o.fumens?.length);

  it('fumen 원문이 있는 오프너가 25개 이상', () => {
    expect(withFumen.length).toBeGreaterThanOrEqual(25);
  });

  it.each(withFumen.map((o) => [o.id, o] as const))('%s', (id, o) => {
    const pages: FumenPage[] = o.fumens!.flatMap((f) => decodeFumen(f));
    const swap = RECOLORED[id] ?? {};
    const rendered = pages.map((p) => pageRows(p).map((r) => [...r].map((c) => swap[c] ?? c).join('')));
    if (EXTENDED.has(id)) {
      expect(rendered.some((r) => r.length > 0 && contained(o.rows, r)), '첫 가방이 앱 그림 안에 그대로').toBe(true);
    } else {
      expect(rendered.some((r) => exact(o.rows, r)), `어느 페이지와도 같지 않음\n${o.rows.join('\n')}`).toBe(true);
    }
  });
});
