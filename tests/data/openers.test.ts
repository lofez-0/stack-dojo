import { describe, expect, it } from 'vitest';
import { OPENER_GROUPS, OPENERS } from '../../src/data/openers';

const PIECES = 'IOTSZJL';

/** 같은 글자가 이어진 덩어리들의 크기 (4방향 연결) */
function groupSizes(rows: string[], ch: string): number[] {
  const seen = new Set<string>();
  const sizes: number[] = [];
  rows.forEach((row, y) =>
    [...row].forEach((c, x) => {
      if (c !== ch || seen.has(`${x},${y}`)) return;
      let n = 0;
      const stack = [[x, y]];
      seen.add(`${x},${y}`);
      while (stack.length) {
        const [cx, cy] = stack.pop()!;
        n++;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = cx! + dx!;
          const ny = cy! + dy!;
          if (rows[ny]?.[nx] === ch && !seen.has(`${nx},${ny}`)) {
            seen.add(`${nx},${ny}`);
            stack.push([nx, ny]);
          }
        }
      }
      sizes.push(n);
    }),
  );
  return sizes;
}

describe('오프너 목록', () => {
  it('수십 개가 있고 id가 겹치지 않는다', () => {
    expect(OPENERS.length).toBeGreaterThanOrEqual(30);
    expect(new Set(OPENERS.map((o) => o.id)).size).toBe(OPENERS.length);
  });

  it('묶음과 난이도가 정해진 값 안에 있다', () => {
    const groups = new Set(OPENER_GROUPS.map((g) => g.id));
    for (const o of OPENERS) {
      expect(groups.has(o.group), o.id).toBe(true);
      expect(o.difficulty, o.id).toBeGreaterThanOrEqual(1);
      expect(o.difficulty, o.id).toBeLessThanOrEqual(5);
    }
  });

  it.each(OPENERS.map((o) => [o.id, o] as const))('%s: 판 그림이 규칙에 맞다', (_id, o) => {
    expect(o.rows.length).toBeGreaterThan(0);
    expect(o.rows.length).toBeLessThanOrEqual(8);
    for (const row of o.rows) {
      expect(row).toHaveLength(10);
      // X = 줄이 지워지고 남은 조각 (회색, 블록 검사에서 뺌)
      expect(row).toMatch(/^[IOTSZJLXiotszjl.]+$/);
    }
    // 블록 글자는 4칸 단위, 같은 글자 덩어리도 4칸 단위 (붙어 있는 같은 블록 여러 개는 8, 12…)
    for (const ch of PIECES) {
      const total = o.rows.join('').split(ch).length - 1;
      expect(total % 4, `${ch} 칸 수`).toBe(0);
      for (const size of groupSizes(o.rows, ch)) expect(size % 4, `${ch} 덩어리`).toBe(0);
    }
    // 스핀 자리(소문자)는 없거나 블록 하나 크기
    for (const ch of PIECES.toLowerCase()) {
      const n = o.rows.join('').split(ch).length - 1;
      expect([0, 4], `${ch} 자리`).toContain(n);
    }
  });
});
