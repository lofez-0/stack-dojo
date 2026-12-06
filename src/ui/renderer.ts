import { stackHeight } from '../core/board';
import { dropY, previews } from '../core/game';
import { pieceCells } from '../core/pieces';
import { BOARD_WIDTH, VISIBLE_HEIGHT, type GameState, type PieceType, type Point } from '../core/types';
import type { Fx } from './fx';
import { alpha, cellColor, PIECE_COLORS, shade, UI } from './theme';

/** 판 위에 겹쳐 그릴 목표·힌트 칸 */
export interface Overlay {
  cells: Point[];
  color: string;
  /** fill: 반투명 칠, outline: 테두리만 */
  style: 'fill' | 'outline';
  alpha?: number;
}

/** 클리어할 때 왼쪽에 잠깐 뜨는 글 */
export interface Popup {
  lines: { text: string; color: string; size?: number }[];
  at: number;
}

/** 판 둘레에 그리는 숫자들 */
export interface Hud {
  time: string;
  pps: string;
  apm: string;
  pieces: number;
  lines: number;
  attack: number;
  kpp: string;
  b2b: number;
  combo: number;
}

export interface View {
  state: GameState;
  ghost: boolean;
  grid: number;
  overlays?: Overlay[];
  popups?: Popup[];
  hud?: Hud;
  fx?: Fx;
  now: number;
  /** 판 테두리 강조 (정답·오답 피드백) */
  flash?: { color: string; at: number };
}

/** 셀 단위 배치 */
const SIDE = 6;
const GAP = 0.8;
const ABOVE = 2.6;
const BELOW = 2.8;
const LAYOUT = {
  width: SIDE + GAP + BOARD_WIDTH + GAP + SIDE,
  height: ABOVE + VISIBLE_HEIGHT + BELOW,
};

const POPUP_MS = 1700;
const DANGER_HEIGHT = 15;

const easeOutBack = (t: number) => {
  const c = 1.9;
  return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2;
};

export class Renderer {
  private readonly ctx: CanvasRenderingContext2D;
  private readonly font: string;
  private cell = 30;
  private dpr = 1;
  /** 색·크기별 네온 블록 그림 */
  private sprites = new Map<string, HTMLCanvasElement>();

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext('2d')!;
    this.font = getComputedStyle(document.body).fontFamily;
  }

  /** 주어진 영역에 맞춰 칸 크기를 정한다 */
  fit(maxWidth: number, maxHeight: number): void {
    const cell = Math.max(12, Math.floor(Math.min(maxWidth / LAYOUT.width, maxHeight / LAYOUT.height)));
    this.dpr = window.devicePixelRatio || 1;
    if (cell !== this.cell) this.sprites.clear();
    this.cell = cell;
    const w = Math.round(LAYOUT.width * cell);
    const h = Math.round(LAYOUT.height * cell);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.canvas.width = Math.round(w * this.dpr);
    this.canvas.height = Math.round(h * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  get cellSize(): number {
    return this.cell;
  }

  draw(view: View): void {
    const { ctx } = this;
    const c = this.cell;
    view.fx?.prune(view.now);
    ctx.clearRect(0, 0, LAYOUT.width * c, LAYOUT.height * c);

    const shake = view.fx?.offset(view.now) ?? { x: 0, y: 0 };
    ctx.save();
    ctx.translate(shake.x, shake.y);

    const bx = (SIDE + GAP) * c;
    const by = ABOVE * c;
    this.drawBoard(view, bx, by);
    this.drawHold(view.state, 0, by);
    this.drawNext(view.state, bx + (BOARD_WIDTH + GAP) * c, by);
    this.drawPopups(view, 0, by + 5.4 * c);
    if (view.hud) this.drawHud(view.hud, bx, by);
    ctx.restore();

    this.drawBigTexts(view, bx, by);
  }

  // ───────── 판 ─────────

  private drawBoard(view: View, bx: number, by: number): void {
    const { ctx } = this;
    const c = this.cell;
    const { state, fx, now } = view;
    const W = BOARD_WIDTH * c;
    const H = VISIBLE_HEIGHT * c;
    const danger = stackHeight(state.board) >= DANGER_HEIGHT && !state.over;

    // 바탕
    ctx.fillStyle = UI.boardBg;
    ctx.fillRect(bx, by, W, H);
    const shine = ctx.createLinearGradient(0, by, 0, by + H);
    shine.addColorStop(0, 'rgba(120, 90, 255, 0.05)');
    shine.addColorStop(1, 'rgba(46, 230, 255, 0.06)');
    ctx.fillStyle = shine;
    ctx.fillRect(bx, by, W, H);

    // 스핀·4줄 때 판 전체가 그 색으로 은은하게 빛남
    for (const p of fx?.pulses ?? []) {
      const t = (now - p.at) / 600;
      ctx.fillStyle = alpha(p.color, 0.16 * p.power * (1 - t));
      ctx.fillRect(bx, by, W, H);
    }

    if (view.grid > 0) {
      ctx.strokeStyle = UI.gridLine;
      ctx.globalAlpha = Math.min(1, view.grid * 1.6);
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 1; x < BOARD_WIDTH; x++) {
        ctx.moveTo(bx + x * c + 0.5, by);
        ctx.lineTo(bx + x * c + 0.5, by + H);
      }
      for (let y = 1; y < VISIBLE_HEIGHT; y++) {
        ctx.moveTo(bx, by + y * c + 0.5);
        ctx.lineTo(bx + W, by + y * c + 0.5);
      }
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    const toPx = (p: Point) => ({ x: bx + p.x * c, y: by + (VISIBLE_HEIGHT - 1 - p.y) * c });
    const topRow = VISIBLE_HEIGHT + Math.ceil(ABOVE);

    // 하드 드롭 궤적
    for (const t of fx?.trails ?? []) {
      const k = 1 - (now - t.at) / 220;
      for (const x of t.xs) {
        const top = toPx({ x, y: t.from });
        const bottom = toPx({ x, y: t.to });
        const g = ctx.createLinearGradient(0, top.y, 0, bottom.y);
        g.addColorStop(0, alpha(t.color, 0));
        g.addColorStop(1, alpha(t.color, 0.35 * k));
        ctx.fillStyle = g;
        ctx.fillRect(top.x + c * 0.15, top.y, c * 0.7, bottom.y - top.y);
      }
    }

    // 쌓인 블록
    for (let y = 0; y < topRow; y++) {
      for (let x = 0; x < BOARD_WIDTH; x++) {
        const v = state.board[y * BOARD_WIDTH + x] ?? 0;
        if (!v) continue;
        const px = toPx({ x, y });
        this.block(px.x, px.y, cellColor(v), (y >= VISIBLE_HEIGHT ? 0.45 : 1) * (danger ? 0.75 : 1));
      }
    }

    // 막 놓인 블록이 잠깐 밝아짐
    for (const f of fx?.lockFlashes ?? []) {
      const k = 1 - (now - f.at) / 200;
      ctx.fillStyle = `rgba(255,255,255,${0.45 * k})`;
      for (const p of f.cells) {
        const px = toPx(p);
        ctx.fillRect(px.x, px.y, c, c);
      }
    }

    // 목표·힌트
    for (const o of view.overlays ?? []) {
      for (const p of o.cells) {
        const px = toPx(p);
        if (o.style === 'fill') {
          ctx.fillStyle = alpha(o.color, o.alpha ?? 0.28);
          ctx.fillRect(px.x + 1, px.y + 1, c - 2, c - 2);
        } else {
          ctx.globalAlpha = o.alpha ?? 0.9;
          ctx.strokeStyle = o.color;
          ctx.lineWidth = Math.max(2, c * 0.08);
          ctx.setLineDash([c * 0.22, c * 0.14]);
          ctx.strokeRect(px.x + 2, px.y + 2, c - 4, c - 4);
          ctx.setLineDash([]);
          ctx.globalAlpha = 1;
        }
      }
    }

    // 고스트와 현재 블록
    const p = state.active;
    if (p) {
      const color = PIECE_COLORS[p.type];
      if (view.ghost) {
        const gy = dropY(state.board, p);
        ctx.save();
        ctx.shadowColor = color;
        ctx.shadowBlur = c * 0.35;
        for (const cell of pieceCells(p.type, p.rot, p.x, gy)) {
          const px = toPx(cell);
          ctx.fillStyle = alpha(color, 0.12);
          ctx.fillRect(px.x + 1, px.y + 1, c - 2, c - 2);
          ctx.strokeStyle = alpha(color, 0.7);
          ctx.lineWidth = Math.max(1.5, c * 0.06);
          ctx.strokeRect(px.x + 2, px.y + 2, c - 4, c - 4);
        }
        ctx.restore();
      }
      for (const cell of pieceCells(p.type, p.rot, p.x, p.y)) {
        const px = toPx(cell);
        this.block(px.x, px.y, color, 1);
      }
    }

    // 줄 삭제 번쩍임: 가운데서 양옆으로 퍼짐
    for (const f of fx?.rowFlashes ?? []) {
      const t = (now - f.at) / 380;
      const spread = Math.min(1, t * 3);
      const k = 1 - t;
      for (const row of f.rows) {
        const py = toPx({ x: 0, y: row }).y;
        const half = (W / 2) * spread;
        ctx.save();
        ctx.shadowColor = f.color;
        ctx.shadowBlur = c * 0.8;
        ctx.fillStyle = alpha(f.color === '#ffffff' ? '#ffffff' : f.color, 0.75 * k);
        ctx.fillRect(bx + W / 2 - half, py + c * (0.5 - 0.5 * k), half * 2, c * k);
        ctx.restore();
      }
    }

    // 입자
    for (const pt of fx?.particles ?? []) {
      const t = (now - pt.born) / 1000;
      const k = 1 - (now - pt.born) / pt.life;
      const x = pt.x + pt.vx * t;
      const y = pt.y + pt.vy * t - 9 * t * t;
      const px = bx + x * c;
      const py = by + (VISIBLE_HEIGHT - y) * c;
      const s = pt.size * c * (0.6 + 0.4 * k);
      ctx.fillStyle = alpha(pt.color.startsWith('#') ? pt.color : '#ffffff', Math.max(0, k));
      ctx.fillRect(px - s / 2, py - s / 2, s, s);
    }

    // 테두리: 네온 선 (위험하면 빨갛게 맥박)
    let edgeA: string = UI.edgeA;
    let edgeB: string = UI.edgeB;
    let glow = 0.55;
    if (danger) {
      edgeA = edgeB = UI.danger;
      glow = 0.6 + 0.4 * Math.sin(now / 120);
    }
    if (view.flash) {
      const t = (now - view.flash.at) / 450;
      if (t < 1) {
        edgeA = edgeB = view.flash.color;
        glow = 1;
      }
    }
    const edge = ctx.createLinearGradient(bx, by + H, bx + W, by);
    edge.addColorStop(0, edgeA);
    edge.addColorStop(1, edgeB);
    ctx.save();
    ctx.strokeStyle = edge;
    ctx.lineWidth = Math.max(2, c * 0.09);
    ctx.shadowColor = edgeA;
    ctx.shadowBlur = c * 0.6 * glow;
    ctx.beginPath();
    ctx.moveTo(bx - 2, by - c * 0.4);
    ctx.lineTo(bx - 2, by + H + 2);
    ctx.lineTo(bx + W + 2, by + H + 2);
    ctx.lineTo(bx + W + 2, by - c * 0.4);
    ctx.stroke();
    ctx.restore();

    if (state.over) {
      ctx.fillStyle = 'rgba(6, 6, 14, 0.78)';
      ctx.fillRect(bx, by, W, H);
      this.glowText('GAME OVER', bx + W / 2, by + H / 2, UI.danger, c * 1.2, 'center');
      this.text('R 키로 다시 시작', bx + W / 2, by + H / 2 + c * 1.1, UI.panelText, c * 0.5, 'center', '600');
    }
  }

  /** 네온 블록 한 칸 (색·크기별로 한 번 그려 두고 재사용) */
  private block(x: number, y: number, color: string, a: number): void {
    const c = this.cell;
    const key = `${color}|${c}`;
    let sprite = this.sprites.get(key);
    if (!sprite) {
      sprite = this.makeSprite(color, c);
      this.sprites.set(key, sprite);
    }
    const pad = Math.ceil(c * 0.5);
    this.ctx.globalAlpha = a;
    this.ctx.drawImage(sprite, x - pad, y - pad, c + pad * 2, c + pad * 2);
    this.ctx.globalAlpha = 1;
  }

  private makeSprite(color: string, c: number): HTMLCanvasElement {
    const pad = Math.ceil(c * 0.5);
    const size = c + pad * 2;
    const cv = document.createElement('canvas');
    cv.width = Math.ceil(size * this.dpr);
    cv.height = Math.ceil(size * this.dpr);
    const g = cv.getContext('2d')!;
    g.scale(this.dpr, this.dpr);
    // 바깥 빛
    g.shadowColor = color;
    g.shadowBlur = c * 0.45;
    g.fillStyle = alpha(color.startsWith('#') ? color : '#888888', 0.45);
    g.fillRect(pad + 1, pad + 1, c - 2, c - 2);
    g.shadowBlur = 0;
    // 몸통: 위가 밝은 유리
    const body = g.createLinearGradient(0, pad, 0, pad + c);
    body.addColorStop(0, shade(color.startsWith('#') ? color : '#888888', 0.28));
    body.addColorStop(0.55, color);
    body.addColorStop(1, shade(color.startsWith('#') ? color : '#888888', -0.3));
    g.fillStyle = body;
    g.fillRect(pad + 1, pad + 1, c - 2, c - 2);
    // 안쪽 어두운 면 → 테두리만 밝게 보이는 네온관 느낌
    const inset = Math.max(2, c * 0.2);
    g.fillStyle = 'rgba(8, 6, 20, 0.28)';
    g.fillRect(pad + inset, pad + inset, c - inset * 2, c - inset * 2);
    // 윗면 반사
    g.fillStyle = 'rgba(255,255,255,0.35)';
    g.fillRect(pad + 1, pad + 1, c - 2, Math.max(1, c * 0.07));
    return cv;
  }

  // ───────── 옆 패널 ─────────

  private label(text: string, x: number, y: number, align: CanvasTextAlign = 'left'): void {
    this.text(text, x, y, UI.panelText, this.cell * 0.48, align, '800', 0.18);
  }

  private drawHold(state: GameState, x: number, y: number): void {
    const c = this.cell;
    const w = SIDE * c;
    this.label('HOLD', x + w - c * 0.1, y + c * 0.5, 'right');
    this.panel(x + c * 0.6, y + c * 0.85, w - c * 0.6, 3.6 * c);
    if (state.hold) {
      this.mini(state.hold, x + c * 0.6 + (w - c * 0.6) / 2, y + c * 2.65, c * 0.85, state.holdUsed ? 0.3 : 1);
    }
  }

  private drawNext(state: GameState, x: number, y: number): void {
    const c = this.cell;
    const w = SIDE * c;
    const list = previews(state);
    this.label('NEXT', x + c * 0.1, y + c * 0.5);
    this.panel(x, y + c * 0.85, w - c * 0.6, Math.max(3.6, list.length * 2.75 + 0.8) * c);
    list.forEach((type, i) => {
      const scale = i === 0 ? 0.85 : 0.7;
      this.mini(type, x + (w - c * 0.6) / 2, y + c * (2.65 + i * 2.75), c * scale, i === 0 ? 1 : 0.85);
    });
  }

  /** 직각 패널 + 모서리 꺾쇠 (오른쪽 위 청록, 왼쪽 아래 분홍) */
  private panel(x: number, y: number, w: number, h: number): void {
    const { ctx } = this;
    const k = this.cell * 0.45;
    ctx.save();
    ctx.fillStyle = 'rgba(10, 9, 24, 0.75)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = 'rgba(160, 150, 255, 0.16)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    ctx.lineWidth = 2;
    ctx.strokeStyle = UI.edgeA;
    ctx.beginPath();
    ctx.moveTo(x + w - k, y + 1);
    ctx.lineTo(x + w - 1, y + 1);
    ctx.lineTo(x + w - 1, y + k);
    ctx.stroke();
    ctx.strokeStyle = UI.edgeB;
    ctx.beginPath();
    ctx.moveTo(x + 1, y + h - k);
    ctx.lineTo(x + 1, y + h - 1);
    ctx.lineTo(x + k, y + h - 1);
    ctx.stroke();
    ctx.restore();
  }

  /** 미리보기용 작은 블록 (중심 좌표 기준) */
  private mini(type: PieceType, cx: number, cy: number, size: number, a: number): void {
    const cells = pieceCells(type, 0, 0, 0);
    const minX = Math.min(...cells.map((p) => p.x));
    const maxY = Math.max(...cells.map((p) => p.y));
    const w = Math.max(...cells.map((p) => p.x)) - minX + 1;
    const h = maxY - Math.min(...cells.map((p) => p.y)) + 1;
    const ox = cx - (w * size) / 2;
    const oy = cy - (h * size) / 2;
    const saved = this.cell;
    this.cell = Math.round(size);
    for (const p of cells) this.block(ox + (p.x - minX) * size, oy + (maxY - p.y) * size, PIECE_COLORS[type], a);
    this.cell = saved;
  }

  // ───────── 숫자 ─────────

  private drawHud(hud: Hud, bx: number, by: number): void {
    const c = this.cell;
    const W = BOARD_WIDTH * c;
    const H = VISIBLE_HEIGHT * c;
    const base = by + H + c * 1.9;

    // 판 아래: PPS · 시간 · APM
    this.glowText(hud.time, bx + W / 2, base, UI.text, c * 1.05, 'center');
    this.stat('PPS', hud.pps, bx + c * 0.1, base, 'left');
    this.stat('APM', hud.apm, bx + W - c * 0.1, base, 'right');

    // 왼쪽 아래: B2B · 콤보
    const lx = SIDE * c - c * 0.1;
    let ly = by + H - c * 0.2;
    if (hud.combo >= 1) {
      this.glowText(`${hud.combo}`, lx, ly, UI.text, c * 1.6, 'right');
      this.text('COMBO', lx, ly - c * 1.55, UI.panelText, c * 0.45, 'right', '800', 0.18);
      ly -= c * 2.4;
    }
    if (hud.b2b >= 1) {
      this.glowText(`×${hud.b2b}`, lx, ly, hud.b2b >= 4 ? UI.gold : UI.accent2, c * 1.35, 'right');
      this.text(hud.b2b >= 4 ? 'B2B · SURGE' : 'B2B', lx, ly - c * 1.35, UI.panelText, c * 0.45, 'right', '800', 0.18);
    }

    // 오른쪽 아래: 블록 · 줄 · 공격 · KPP
    const rx = bx + W + GAP * c;
    const rows: [string, string][] = [
      ['블록', String(hud.pieces)],
      ['줄', String(hud.lines)],
      ['공격', String(hud.attack)],
      ['KPP', hud.kpp],
    ];
    rows.forEach(([k, v], i) => {
      const y = by + H - c * 0.2 - (rows.length - 1 - i) * c * 1.15;
      this.text(k, rx + c * 0.1, y, UI.panelText, c * 0.42, 'left', '700');
      this.text(v, rx + (SIDE - 0.7) * c, y, UI.text, c * 0.62, 'right', '800');
    });
  }

  private stat(k: string, v: string, x: number, y: number, align: CanvasTextAlign): void {
    const c = this.cell;
    this.text(k, x, y - c * 0.75, UI.panelText, c * 0.42, align, '800', 0.18);
    this.text(v, x, y, UI.text, c * 0.72, align, '800');
  }

  private drawPopups(view: View, x: number, y: number): void {
    const c = this.cell;
    let offset = 0;
    const right = x + SIDE * c - c * 0.1;
    for (const popup of [...(view.popups ?? [])].reverse().slice(0, 3)) {
      const age = view.now - popup.at;
      if (age > POPUP_MS) continue;
      const a = age < POPUP_MS * 0.7 ? 1 : 1 - (age - POPUP_MS * 0.7) / (POPUP_MS * 0.3);
      const pop = easeOutBack(Math.min(1, age / 220));
      for (const line of popup.lines) {
        const size = c * (line.size ?? 0.62);
        const yy = y + offset + size;
        this.ctx.save();
        this.ctx.globalAlpha = a;
        this.ctx.translate(right, yy - size / 2);
        this.ctx.scale(pop, pop);
        this.glowText(line.text, 0, size / 2, line.color, size, 'right');
        this.ctx.restore();
        offset += size * 1.25;
      }
      offset += c * 0.45;
    }
  }

  private drawBigTexts(view: View, bx: number, by: number): void {
    const c = this.cell;
    for (const b of view.fx?.bigTexts ?? []) {
      const age = view.now - b.at;
      const t = Math.min(1, age / 350);
      const a = age > 1300 ? 1 - (age - 1300) / 500 : 1;
      this.ctx.save();
      this.ctx.globalAlpha = Math.max(0, a);
      this.ctx.translate(bx + (BOARD_WIDTH * c) / 2, by + VISIBLE_HEIGHT * c * 0.42);
      const s = 0.6 + 0.4 * easeOutBack(t);
      this.ctx.scale(s, s);
      this.glowText(b.text, 0, 0, b.color, c * 1.25, 'center');
      this.ctx.restore();
    }
  }

  // ───────── 도구 ─────────

  private glowText(t: string, x: number, y: number, color: string, size: number, align: CanvasTextAlign): void {
    const { ctx } = this;
    ctx.save();
    ctx.shadowColor = color;
    ctx.shadowBlur = size * 0.5;
    this.text(t, x, y, color, size, align, '900', 0.02);
    ctx.restore();
  }

  private text(t: string, x: number, y: number, color: string, size: number, align: CanvasTextAlign, weight = '700', spacing = 0): void {
    const { ctx } = this;
    ctx.fillStyle = color;
    ctx.font = `${weight} ${Math.round(size)}px ${this.font}`;
    ctx.textAlign = align;
    ctx.textBaseline = 'alphabetic';
    if ('letterSpacing' in ctx) (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = `${(size * spacing).toFixed(1)}px`;
    ctx.fillText(t, x, y);
  }
}
