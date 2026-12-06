import { alpha, shade } from './theme';

/** 네온 블록 한 칸을 그리는 도구. 색·크기별로 한 번 그려 두고 재사용한다. */
export class BlockPainter {
  private sprites = new Map<string, HTMLCanvasElement>();
  private dpr = 1;

  /** 화면 배율이 바뀌면 다시 그린다 */
  setDpr(dpr: number): void {
    if (dpr !== this.dpr) this.sprites.clear();
    this.dpr = dpr;
  }

  clear(): void {
    this.sprites.clear();
  }

  /** (x, y) = 칸 왼쪽 위, c = 칸 크기(px) */
  draw(ctx: CanvasRenderingContext2D, x: number, y: number, color: string, a: number, c: number): void {
    const key = `${color}|${c}`;
    let sprite = this.sprites.get(key);
    if (!sprite) {
      sprite = this.make(color, c);
      this.sprites.set(key, sprite);
    }
    const pad = Math.ceil(c * 0.5);
    ctx.globalAlpha = a;
    ctx.drawImage(sprite, x - pad, y - pad, c + pad * 2, c + pad * 2);
    ctx.globalAlpha = 1;
  }

  private make(color: string, c: number): HTMLCanvasElement {
    const hex = color.startsWith('#') ? color : '#888888';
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
    g.fillStyle = alpha(hex, 0.45);
    g.fillRect(pad + 1, pad + 1, c - 2, c - 2);
    g.shadowBlur = 0;
    // 몸통: 위가 밝은 유리
    const body = g.createLinearGradient(0, pad, 0, pad + c);
    body.addColorStop(0, shade(hex, 0.28));
    body.addColorStop(0.55, color);
    body.addColorStop(1, shade(hex, -0.3));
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
}
