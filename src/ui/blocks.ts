import { shade } from './theme';

/**
 * 블록 한 칸을 그리는 도구. 납작한 면 + 얇은 경사(위·왼쪽 밝게, 아래·오른쪽 어둡게).
 * 색·크기별로 한 번 그려 두고 재사용한다.
 */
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
    ctx.globalAlpha = a;
    ctx.drawImage(sprite, x, y, c, c);
    ctx.globalAlpha = 1;
  }

  private make(color: string, c: number): HTMLCanvasElement {
    const hex = color.startsWith('#') ? color : '#888888';
    const cv = document.createElement('canvas');
    cv.width = Math.ceil(c * this.dpr);
    cv.height = Math.ceil(c * this.dpr);
    const g = cv.getContext('2d')!;
    g.scale(this.dpr, this.dpr);
    const e = Math.max(1, Math.round(c * 0.12));
    // 면
    g.fillStyle = hex;
    g.fillRect(0, 0, c, c);
    // 위·왼쪽 밝은 경사
    g.fillStyle = shade(hex, 0.32);
    g.fillRect(0, 0, c, e);
    g.fillStyle = shade(hex, 0.16);
    g.fillRect(0, e, e, c - e);
    // 아래·오른쪽 어두운 경사
    g.fillStyle = shade(hex, -0.38);
    g.fillRect(0, c - e, c, e);
    g.fillStyle = shade(hex, -0.22);
    g.fillRect(c - e, e, e, c - e * 2);
    return cv;
  }
}
