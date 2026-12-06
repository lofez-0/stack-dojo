import { BOARD_WIDTH } from '../core/types';
import type { Art } from '../tracks';
import { BlockPainter } from './blocks';
import { alpha, PIECE_COLORS, UI } from './theme';

/** 메뉴 그림은 모두 같은 크기로: 10칸 × 8줄, 그림은 아래에 붙인다 */
export const ART_ROWS = 8;

const painter = new BlockPainter();

const colorOf = (ch: string): string => PIECE_COLORS[ch.toUpperCase() as keyof typeof PIECE_COLORS] ?? PIECE_COLORS.X;

/**
 * 미니 판 그림을 canvas에 그린다.
 * 대문자 = 네온 블록, 소문자 = 목표 자리(빛나는 테두리), '.' = 빈칸.
 */
export function drawArt(canvas: HTMLCanvasElement, art: Art, cell: number, accent: string): void {
  const dpr = window.devicePixelRatio || 1;
  const w = BOARD_WIDTH * cell;
  const h = ART_ROWS * cell;
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  const ctx = canvas.getContext('2d')!;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  painter.setDpr(dpr);

  // 바탕 + 격자
  ctx.fillStyle = UI.boardBg;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = UI.gridLine;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = 1; x < BOARD_WIDTH; x++) {
    ctx.moveTo(x * cell + 0.5, 0);
    ctx.lineTo(x * cell + 0.5, h);
  }
  for (let y = 1; y < ART_ROWS; y++) {
    ctx.moveTo(0, y * cell + 0.5);
    ctx.lineTo(w, y * cell + 0.5);
  }
  ctx.stroke();

  // 아래쪽에 붙여서 격자 위치 정하기
  const offset = ART_ROWS - art.rows.length;
  const at = (x: number, y: number): string => {
    const row = art.rows[y - offset];
    return row?.[x] ?? '.';
  };
  const isTarget = (ch: string) => ch !== '.' && ch === ch.toLowerCase() && ch !== ch.toUpperCase();

  // 목표 자리: 옅은 칠 + 바깥 테두리만 빛나게
  for (let y = 0; y < ART_ROWS; y++) {
    for (let x = 0; x < BOARD_WIDTH; x++) {
      const ch = at(x, y);
      if (!isTarget(ch)) continue;
      const color = colorOf(ch);
      ctx.fillStyle = alpha(color, 0.32);
      ctx.fillRect(x * cell, y * cell, cell, cell);
      ctx.save();
      ctx.strokeStyle = color;
      ctx.shadowColor = color;
      ctx.shadowBlur = cell * 0.5;
      ctx.lineWidth = Math.max(2, cell * 0.14);
      ctx.beginPath();
      const edge = (nx: number, ny: number) => at(nx, ny) !== ch;
      const l = x * cell + 1;
      const r = (x + 1) * cell - 1;
      const t = y * cell + 1;
      const b = (y + 1) * cell - 1;
      if (edge(x, y - 1)) (ctx.moveTo(l, t), ctx.lineTo(r, t));
      if (edge(x, y + 1)) (ctx.moveTo(l, b), ctx.lineTo(r, b));
      if (edge(x - 1, y)) (ctx.moveTo(l, t), ctx.lineTo(l, b));
      if (edge(x + 1, y)) (ctx.moveTo(r, t), ctx.lineTo(r, b));
      ctx.stroke();
      ctx.restore();
    }
  }

  // 블록
  for (let y = 0; y < ART_ROWS; y++) {
    for (let x = 0; x < BOARD_WIDTH; x++) {
      const ch = at(x, y);
      if (ch === '.' || isTarget(ch)) continue;
      painter.draw(ctx, x * cell, y * cell, colorOf(ch), ch === 'X' ? 0.85 : 1, cell);
    }
  }

  // 판 테두리: 위는 열리고 양옆·아래만 (게임 판과 같은 모양)
  ctx.save();
  ctx.strokeStyle = alpha(accent, 0.55);
  ctx.shadowColor = accent;
  ctx.shadowBlur = 8;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(1, 0);
  ctx.lineTo(1, h - 1);
  ctx.lineTo(w - 1, h - 1);
  ctx.lineTo(w - 1, 0);
  ctx.stroke();
  ctx.restore();

  if (art.caption) {
    const font = getComputedStyle(document.body).fontFamily;
    ctx.save();
    ctx.font = `800 ${Math.round(cell * 0.78)}px ${font}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = UI.text;
    ctx.shadowColor = accent;
    ctx.shadowBlur = 10;
    ctx.fillText(art.caption, cell * 0.35, cell * 0.25);
    ctx.restore();
  }
}
