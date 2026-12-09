/**
 * 오프너 판 그림에서 T-스핀 퍼즐을 만들어 src/content/tspin-puzzles.ts에 쓴다.
 * 평소에는 건너뛰고, 다시 만들 때만 (PowerShell):
 *   $env:GEN_TSPIN=1; npx vitest run tests/content/tspin-gen.test.ts
 */
import { it } from 'vitest';
import { parsePuzzleRows, solvePuzzle, type SpinGoal } from '../../src/analysis/puzzle';
import { reachablePlacements } from '../../src/analysis/reach';
import type { PuzzleTag, TSpinPuzzle } from '../../src/content/tspin';
import { DEFAULT_RULES, type PieceType, type Point } from '../../src/core';
import { OPENERS } from '../../src/data/openers';
import { findBuildPlacements, parseOpener } from '../../src/modes/opener';

const rules = DEFAULT_RULES;
const env = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env ?? {};

/** 판 그림에서 이 칸들을 소문자로 */
function lower(rows: string[], cells: Point[]): string[] {
  const grid = rows.map((r) => [...r]);
  for (const c of cells) {
    const row = grid[rows.length - 1 - c.y]!;
    row[c.x] = row[c.x]!.toLowerCase();
  }
  return grid.map((r) => r.join(''));
}

const near = (a: Point[], b: Point[]) => a.some((p) => b.some((q) => Math.abs(p.x - q.x) <= 1 && Math.abs(p.y - q.y) <= 1));

it.skipIf(!env.GEN_TSPIN)('T-스핀 퍼즐 만들기', async () => {
  const out: TSpinPuzzle[] = [];
  const solved = (rows: string[], queue: PieceType[], hold: boolean, goals: SpinGoal[]) => {
    const { board, prefer } = parsePuzzleRows(rows);
    return solvePuzzle({ board, queue, hold, goals }, rules, { prefer, budget: 4000 }).result === 'solved';
  };
  for (const o of OPENERS) {
    const spec = parseOpener(o.rows);
    if (!spec.slot || spec.slot.type !== 'T') continue;
    const { board } = parsePuzzleRows(o.rows);
    const hits = reachablePlacements(board, 'T', rules).filter((r) => r.key === spec.slot!.key && r.spin !== 'none');
    const r = hits.find((h) => h.spin === 'full') ?? hits[0];
    if (!r) continue;
    const goal: SpinGoal = { kind: r.spin as 'full' | 'mini', lines: r.lines };
    const tags: PuzzleTag[] = [];
    if (goal.kind === 'full') tags.push(r.lines === 1 ? 'tss' : r.lines === 2 ? 'tsd' : 'tst');
    if (r.piece.lastKick === 4) tags.push('kick');
    if (!tags.length) continue;
    out.push({ id: o.id, rows: o.rows, queue: ['T'], hold: false, goals: [goal], tags, build: 0, source: o.id });

    // DT: TSD 뒤에 같은 판에서 TST
    if (goal.kind === 'full' && goal.lines === 2) {
      const dt: SpinGoal[] = [goal, { kind: 'full', lines: 3 }];
      if (solved(o.rows, ['T', 'T'], false, dt)) out.push({ id: `${o.id}-dt`, rows: o.rows, queue: ['T', 'T'], hold: false, goals: dt, tags: ['dt'], build: 0, source: o.id });
    }

    // 슬롯 완성: 마지막에 쌓은 블록 1~3개를 빼고, 그 블록들 + T를 큐로
    const placed = findBuildPlacements(spec, rules);
    if (!placed) continue;
    for (const k of [1, 2, 3]) {
      if (placed.length <= k) break;
      const last = placed.slice(-k);
      // 빼는 블록 중 하나는 T 자리에 붙어 있어야 "슬롯 완성"이다
      if (!last.some((p) => near(p.cells, spec.slot!.cells))) continue;
      const rows = lower(o.rows, last.flatMap((p) => p.cells));
      const queue = [...last.map((p) => p.type), 'T'] as PieceType[];
      if (!solved(rows, queue, true, [goal])) continue;
      out.push({ id: `${o.id}-b${k}`, rows, queue, hold: true, goals: [goal], tags: tags.filter((t) => t !== 'kick'), build: k, source: o.id });
    }
  }

  const q = (s: string) => `'${s.replace(/'/g, "\'")}'`;
  const line = (p: TSpinPuzzle) =>
    `  { id: ${q(p.id)}, rows: [${p.rows.map(q).join(', ')}], queue: [${p.queue.map(q).join(', ')}], hold: ${p.hold}, ` +
    `goals: [${p.goals.map((g) => `{ kind: ${q(g.kind)}, lines: ${g.lines} }`).join(', ')}], tags: [${p.tags.map(q).join(', ')}], build: ${p.build}, source: ${q(p.source!)} },`;
  const text = [
    '// 이 파일은 tests/content/tspin-gen.test.ts가 오프너 판 그림에서 만든다. 손으로 고치지 말 것.',
    "import type { TSpinPuzzle } from './tspin';",
    '',
    'export const GENERATED_TSPIN_PUZZLES: TSpinPuzzle[] = [',
    ...out.map(line),
    '];',
    '',
  ].join('\n');
  const fs = await import(/* @vite-ignore */ 'node:fs' as string);
  fs.writeFileSync('src/content/tspin-puzzles.ts', text);
}, 600000);
