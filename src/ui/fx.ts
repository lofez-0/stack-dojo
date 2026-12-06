import { pieceCells } from '../core/pieces';
import type { GameState, Placement } from '../core/types';
import { BOARD_WIDTH } from '../core/types';
import { PIECE_COLORS } from './theme';

/** 판 좌표(칸 단위, y는 아래부터) 위의 입자 */
export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  born: number;
  life: number;
}

export interface Trail {
  xs: number[];
  from: number;
  to: number;
  color: string;
  at: number;
}

export interface BigText {
  text: string;
  color: string;
  at: number;
}

const rand = (a: number, b: number) => a + Math.random() * (b - a);

/** 화면 효과 상태. 배치 이벤트를 받아 쌓고, 시간이 지나면 스스로 사라진다. */
export class Fx {
  particles: Particle[] = [];
  trails: Trail[] = [];
  rowFlashes: { rows: number[]; at: number; color: string }[] = [];
  lockFlashes: { cells: { x: number; y: number }[]; at: number }[] = [];
  bigTexts: BigText[] = [];
  pulses: { color: string; at: number; power: number }[] = [];
  private shakes: { at: number; power: number; dx: number; dy: number }[] = [];

  onPlace(p: Placement, prev: GameState, now: number): void {
    const color = PIECE_COLORS[p.type];
    const clear = p.clear;

    // 하드 드롭 궤적: 직전 위치에서 떨어진 거리
    const before = prev.active;
    if (before && before.y - p.y >= 2) {
      const xs = [...new Set(pieceCells(p.type, p.rot, p.x, p.y).map((c) => c.x))];
      const top = Math.max(...pieceCells(p.type, p.rot, p.x, before.y).map((c) => c.y));
      const bottom = Math.max(...p.cells.map((c) => c.y));
      this.trails.push({ xs, from: top, to: bottom, color, at: now });
      this.shake(now, 2.2, 0, 1);
    }
    this.lockFlashes.push({ cells: p.cells, at: now });

    if (clear.lines > 0) {
      const special = clear.spin !== 'none' || clear.lines >= 4;
      const flashColor = clear.spin !== 'none' ? PIECE_COLORS[clear.spinPiece ?? p.type] : special ? PIECE_COLORS.I : '#ffffff';
      this.rowFlashes.push({ rows: clear.clearedRows, at: now, color: flashColor });
      for (const row of clear.clearedRows) {
        const n = special ? 22 : 12;
        for (let i = 0; i < n; i++) {
          const x = rand(0, BOARD_WIDTH);
          this.particles.push({
            x,
            y: row + rand(0.2, 0.8),
            vx: (x - BOARD_WIDTH / 2) * rand(0.3, 0.9) + rand(-1.5, 1.5),
            vy: rand(2, special ? 11 : 6),
            color: Math.random() < 0.5 ? flashColor : color,
            size: rand(0.08, special ? 0.22 : 0.15),
            born: now,
            life: rand(450, special ? 1100 : 750),
          });
        }
      }
      if (special) {
        this.shake(now, clear.lines >= 3 || clear.spin === 'full' ? 7 : 4.5, rand(-1, 1), 1);
        this.pulses.push({ color: flashColor, at: now, power: clear.lines >= 4 || clear.spin === 'full' ? 1 : 0.6 });
      }
    } else if (clear.spin !== 'none') {
      this.pulses.push({ color: PIECE_COLORS[clear.spinPiece ?? p.type], at: now, power: 0.4 });
    }
    if (clear.perfectClear) {
      this.bigTexts.push({ text: 'PERFECT CLEAR', color: '#ffd23f', at: now });
      this.shake(now, 10, 0, 1);
    }
    if (clear.surge.length) this.shake(now, 9, rand(-1, 1), 0.5);
  }

  shake(now: number, power: number, dx: number, dy: number): void {
    this.shakes.push({ at: now, power, dx, dy });
  }

  /** 지금 판을 얼마나 밀어서 그릴지 (px) */
  offset(now: number): { x: number; y: number } {
    let x = 0;
    let y = 0;
    for (const s of this.shakes) {
      const t = (now - s.at) / 260;
      if (t >= 1) continue;
      const decay = (1 - t) ** 2;
      const wobble = Math.cos(t * Math.PI * 5);
      x += s.dx * s.power * decay * wobble;
      y += s.dy * s.power * decay * wobble;
    }
    return { x, y };
  }

  /** 다 끝난 효과 정리 */
  prune(now: number): void {
    this.particles = this.particles.filter((p) => now - p.born < p.life);
    this.trails = this.trails.filter((t) => now - t.at < 220);
    this.rowFlashes = this.rowFlashes.filter((f) => now - f.at < 380);
    this.lockFlashes = this.lockFlashes.filter((f) => now - f.at < 200);
    this.bigTexts = this.bigTexts.filter((b) => now - b.at < 1800);
    this.pulses = this.pulses.filter((p) => now - p.at < 600);
    this.shakes = this.shakes.filter((s) => now - s.at < 260);
  }

  clear(): void {
    this.particles = [];
    this.trails = [];
    this.rowFlashes = [];
    this.lockFlashes = [];
    this.bigTexts = [];
    this.pulses = [];
    this.shakes = [];
  }
}
