import { dropY, previews } from '../core/game';
import { pieceCells } from '../core/pieces';
import { BOARD_WIDTH, VISIBLE_HEIGHT, type GameState, type PieceType, type Point } from '../core/types';
import { cellColor, PIECE_COLORS, shade, UI } from './theme';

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

export interface View {
  state: GameState;
  ghost: boolean;
  grid: number;
  overlays?: Overlay[];
  popups?: Popup[];
  now: number;
  /** 판 테두리 강조 (정답·오답 피드백) */
  flash?: { color: string; at: number };
}

/** 셀 단위 배치 */
const LAYOUT = {
  side: 5.2,
  gap: 0.7,
  /** 보이는 판 위로 더 그리는 줄 (생성 자리) */
  above: 2.5,
  width: 5.2 + 0.7 + BOARD_WIDTH + 0.7 + 5.2,
  height: VISIBLE_HEIGHT + 2.5 + 0.6,
};

const POPUP_MS = 1600;

export class Renderer {
  private readonly ctx: CanvasRenderingContext2D;
  private readonly font: string;
  private cell = 30;

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext('2d')!;
    this.font = getComputedStyle(document.body).fontFamily;
  }

  /** 주어진 영역에 맞춰 칸 크기를 정한다 */
  fit(maxWidth: number, maxHeight: number): void {
    const cell = Math.max(12, Math.floor(Math.min(maxWidth / LAYOUT.width, maxHeight / LAYOUT.height)));
    const dpr = window.devicePixelRatio || 1;
    this.cell = cell;
    const w = Math.round(LAYOUT.width * cell);
    const h = Math.round(LAYOUT.height * cell);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  get cellSize(): number {
    return this.cell;
  }

  draw(view: View): void {
    const { ctx } = this;
    const c = this.cell;
    ctx.clearRect(0, 0, LAYOUT.width * c, LAYOUT.height * c);

    const bx = (LAYOUT.side + LAYOUT.gap) * c;
    const by = LAYOUT.above * c;
    this.drawBoard(view, bx, by);
    this.drawHold(view.state, 0, by);
    this.drawNext(view.state, bx + (BOARD_WIDTH + LAYOUT.gap) * c, by);
    this.drawPopups(view, 0, by + 6.2 * c);
  }

  // ───────── 판 ─────────

  private drawBoard(view: View, bx: number, by: number): void {
    const { ctx } = this;
    const c = this.cell;
    const { state } = view;
    const W = BOARD_WIDTH * c;
    const H = VISIBLE_HEIGHT * c;

    // 바탕과 격자
    ctx.fillStyle = UI.boardBg;
    ctx.fillRect(bx, by, W, H);
    if (view.grid > 0) {
      ctx.strokeStyle = UI.gridLine;
      ctx.globalAlpha = view.grid;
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
    const topRow = VISIBLE_HEIGHT + Math.ceil(LAYOUT.above);

    // 쌓인 블록
    for (let y = 0; y < topRow; y++) {
      for (let x = 0; x < BOARD_WIDTH; x++) {
        const v = state.board[y * BOARD_WIDTH + x] ?? 0;
        if (!v) continue;
        const px = toPx({ x, y });
        this.block(px.x, px.y, cellColor(v), y >= VISIBLE_HEIGHT ? 0.5 : 1);
      }
    }

    // 목표·힌트
    for (const o of view.overlays ?? []) {
      for (const p of o.cells) {
        const px = toPx(p);
        if (o.style === 'fill') {
          ctx.globalAlpha = o.alpha ?? 0.28;
          ctx.fillStyle = o.color;
          ctx.fillRect(px.x + 1, px.y + 1, c - 2, c - 2);
          ctx.globalAlpha = 1;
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
        for (const cell of pieceCells(p.type, p.rot, p.x, gy)) {
          const px = toPx(cell);
          ctx.globalAlpha = 0.22;
          ctx.fillStyle = color;
          ctx.fillRect(px.x + 1, px.y + 1, c - 2, c - 2);
          ctx.globalAlpha = 0.55;
          ctx.strokeStyle = color;
          ctx.lineWidth = 1.5;
          ctx.strokeRect(px.x + 1.5, px.y + 1.5, c - 3, c - 3);
          ctx.globalAlpha = 1;
        }
      }
      for (const cell of pieceCells(p.type, p.rot, p.x, p.y)) {
        const px = toPx(cell);
        this.block(px.x, px.y, color, 1);
      }
    }

    // 판 테두리 (아래·양옆), 피드백이 있으면 그 색으로 잠깐 빛남
    let edge = UI.boardEdge;
    let edgeWidth = 2;
    if (view.flash) {
      const t = (view.now - view.flash.at) / 450;
      if (t < 1) {
        edge = view.flash.color;
        edgeWidth = 2 + 3 * (1 - t);
      }
    }
    ctx.strokeStyle = edge;
    ctx.lineWidth = edgeWidth;
    ctx.beginPath();
    ctx.moveTo(bx - 1, by - c * 0.3);
    ctx.lineTo(bx - 1, by + H + 1);
    ctx.lineTo(bx + W + 1, by + H + 1);
    ctx.lineTo(bx + W + 1, by - c * 0.3);
    ctx.stroke();

    if (state.over) {
      ctx.fillStyle = 'rgba(10, 12, 18, 0.72)';
      ctx.fillRect(bx, by, W, H);
      this.text('GAME OVER', bx + W / 2, by + H / 2, UI.danger, c * 1.1, 'center');
    }
  }

  /** 블록 한 칸: 위쪽이 밝은 면 + 어두운 아랫단 */
  private block(x: number, y: number, color: string, alpha: number): void {
    const { ctx } = this;
    const c = this.cell;
    const inset = Math.max(1, c * 0.12);
    ctx.globalAlpha = alpha;
    ctx.fillStyle = shade(color, -0.25);
    ctx.fillRect(x, y, c, c);
    const g = ctx.createLinearGradient(x, y, x, y + c);
    g.addColorStop(0, shade(color, 0.22));
    g.addColorStop(1, color);
    ctx.fillStyle = g;
    ctx.fillRect(x + 1, y + 1, c - 2, c - inset - 1);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(x + 1, y + 1, c - 2, Math.max(1, c * 0.08));
    ctx.globalAlpha = 1;
  }

  // ───────── 옆 패널 ─────────

  private label(text: string, x: number, y: number): void {
    this.text(text, x, y, UI.panelText, this.cell * 0.5, 'left', '700');
  }

  private drawHold(state: GameState, x: number, y: number): void {
    const c = this.cell;
    this.label('HOLD', x + c * 0.3, y + c * 0.55);
    this.panel(x, y + c * 0.9, LAYOUT.side * c, 3.4 * c);
    if (state.hold) {
      this.mini(state.hold, x + (LAYOUT.side * c) / 2, y + c * 2.6, c * 0.82, state.holdUsed ? 0.35 : 1);
    }
  }

  private drawNext(state: GameState, x: number, y: number): void {
    const c = this.cell;
    const list = previews(state);
    this.label('NEXT', x + c * 0.3, y + c * 0.55);
    this.panel(x, y + c * 0.9, LAYOUT.side * c, Math.max(3.4, list.length * 2.8 + 0.6) * c);
    list.forEach((type, i) => {
      const scale = i === 0 ? 0.82 : 0.7;
      this.mini(type, x + (LAYOUT.side * c) / 2, y + c * (2.6 + i * 2.8), c * scale, 1);
    });
  }

  private panel(x: number, y: number, w: number, h: number): void {
    const { ctx } = this;
    ctx.fillStyle = 'rgba(255,255,255,0.035)';
    ctx.strokeStyle = 'rgba(255,255,255,0.07)';
    ctx.lineWidth = 1;
    this.roundRect(x, y, w, h, this.cell * 0.25);
    ctx.fill();
    ctx.stroke();
  }

  /** 미리보기용 작은 블록 (중심 좌표 기준) */
  private mini(type: PieceType, cx: number, cy: number, size: number, alpha: number): void {
    const cells = pieceCells(type, 0, 0, 0);
    const xs = cells.map((p) => p.x);
    const ys = cells.map((p) => p.y);
    const w = Math.max(...xs) - Math.min(...xs) + 1;
    const h = Math.max(...ys) - Math.min(...ys) + 1;
    const ox = cx - (w * size) / 2;
    const oy = cy - (h * size) / 2;
    const saved = this.cell;
    this.cell = size;
    for (const p of cells) {
      this.block(ox + (p.x - Math.min(...xs)) * size, oy + (Math.max(...ys) - p.y) * size, PIECE_COLORS[type], alpha);
    }
    this.cell = saved;
  }

  private drawPopups(view: View, x: number, y: number): void {
    const c = this.cell;
    let offset = 0;
    for (const popup of [...(view.popups ?? [])].reverse().slice(0, 3)) {
      const age = view.now - popup.at;
      if (age > POPUP_MS) continue;
      const alpha = age < POPUP_MS * 0.7 ? 1 : 1 - (age - POPUP_MS * 0.7) / (POPUP_MS * 0.3);
      const rise = Math.min(1, age / 120);
      this.ctx.globalAlpha = alpha * rise;
      for (const line of popup.lines) {
        const size = c * (line.size ?? 0.62);
        this.text(line.text, x + LAYOUT.side * c - c * 0.2, y + offset + size, line.color, size, 'right', '800');
        offset += size * 1.25;
      }
      offset += c * 0.4;
      this.ctx.globalAlpha = 1;
    }
  }

  // ───────── 도구 ─────────

  private text(t: string, x: number, y: number, color: string, size: number, align: CanvasTextAlign, weight = '700'): void {
    const { ctx } = this;
    ctx.fillStyle = color;
    ctx.font = `${weight} ${Math.round(size)}px ${this.font}`;
    ctx.textAlign = align;
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(t, x, y);
  }

  private roundRect(x: number, y: number, w: number, h: number, r: number): void {
    const { ctx } = this;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
}
