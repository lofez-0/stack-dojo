/**
 * fumen (v115) 디코더.
 * fumen은 블록 판을 주소 한 줄에 담는 형식이다 (https://harddrop.com/fumen/).
 * 판(23줄 + 아래 쓰레기 줄 1줄)은 앞 페이지와의 차이로, 페이지마다 놓은 블록·주석·플래그가 이어진다.
 */
import type { PieceType } from '../core/types';

export const FUMEN_WIDTH = 10;
/** 보이는 판 높이 (쓰레기 줄 제외) */
export const FUMEN_HEIGHT = 23;
const BLOCKS = (FUMEN_HEIGHT + 1) * FUMEN_WIDTH;

const ENCODE_TABLE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const COMMENT_TABLE =
  ' !"#$%&\'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`abcdefghijklmnopqrstuvwxyz{|}~';

/** 칸 글자: 빈칸 '.', 블록 I O T S Z J L, 회색 X */
export type FumenCell = '.' | PieceType | 'X';
/** fumen 안의 블록 번호 순서 */
const CELL_BY_NUMBER: FumenCell[] = ['.', 'I', 'L', 'O', 'Z', 'T', 'J', 'S', 'X'];

export type FumenRotation = 'spawn' | 'right' | 'reverse' | 'left';
const ROTATION_BY_NUMBER: FumenRotation[] = ['reverse', 'right', 'spawn', 'left'];

/** 블록 하나: 기준 칸 (x, y)와 회전. y는 바닥 0부터 위로 */
export interface FumenPiece {
  type: PieceType;
  rotation: FumenRotation;
  x: number;
  y: number;
}

export interface FumenPage {
  /** 이 페이지의 판 (놓을 블록은 아직 안 들어감) */
  field: FumenField;
  /** 이 페이지에서 놓는 블록 */
  operation: FumenPiece | null;
  comment: string;
  /** 다음 페이지로 갈 때 블록을 고정하고 줄을 지우는지 */
  lock: boolean;
  rise: boolean;
  mirror: boolean;
}

/** 블록 칸 (기준 칸에서의 차이, 생성 방향, y는 위로) */
const SHAPE: Record<PieceType, [number, number][]> = {
  I: [[0, 0], [-1, 0], [1, 0], [2, 0]],
  T: [[0, 0], [-1, 0], [1, 0], [0, 1]],
  O: [[0, 0], [1, 0], [0, 1], [1, 1]],
  L: [[0, 0], [-1, 0], [1, 0], [1, 1]],
  J: [[0, 0], [-1, 0], [1, 0], [-1, 1]],
  S: [[0, 0], [-1, 0], [0, 1], [1, 1]],
  Z: [[0, 0], [1, 0], [0, 1], [-1, 1]],
};

/** 블록이 차지하는 칸 */
export function fumenPieceCells(p: FumenPiece): { x: number; y: number }[] {
  return SHAPE[p.type].map(([dx, dy]) => {
    const [rx, ry] =
      p.rotation === 'spawn' ? [dx, dy] : p.rotation === 'right' ? [dy, -dx] : p.rotation === 'reverse' ? [-dx, -dy] : [-dy, dx];
    return { x: p.x + rx, y: p.y + ry };
  });
}

/** 23줄 판 + 아래 쓰레기 줄. y = -1이 쓰레기 줄 */
export class FumenField {
  private cells: Int8Array;

  constructor(cells?: Int8Array) {
    this.cells = cells ? cells.slice() : new Int8Array(BLOCKS);
  }

  private index(x: number, y: number): number {
    return (y + 1) * FUMEN_WIDTH + x;
  }

  get(x: number, y: number): FumenCell {
    if (x < 0 || x >= FUMEN_WIDTH || y < -1 || y >= FUMEN_HEIGHT) return '.';
    return CELL_BY_NUMBER[this.cells[this.index(x, y)]!] ?? '.';
  }

  /** fumen 블록 번호를 더한다 (판은 앞 페이지와의 차이로 적혀 있다) */
  addNumber(x: number, y: number, n: number): void {
    this.cells[this.index(x, y)]! += n;
  }

  setNumber(x: number, y: number, n: number): void {
    this.cells[this.index(x, y)] = n;
  }

  copy(): FumenField {
    return new FumenField(this.cells);
  }

  /** 블록을 판에 넣는다 */
  put(p: FumenPiece): void {
    const n = CELL_BY_NUMBER.indexOf(p.type);
    for (const c of fumenPieceCells(p)) {
      if (c.x >= 0 && c.x < FUMEN_WIDTH && c.y >= 0 && c.y < FUMEN_HEIGHT) this.setNumber(c.x, c.y, n);
    }
  }

  /** 꽉 찬 줄을 지우고 위 줄을 내린다 (쓰레기 줄은 그대로) */
  clearLines(): number {
    let write = 0;
    let cleared = 0;
    for (let y = 0; y < FUMEN_HEIGHT; y++) {
      let full = true;
      for (let x = 0; x < FUMEN_WIDTH; x++) if (this.cells[this.index(x, y)] === 0) full = false;
      if (full) {
        cleared++;
        continue;
      }
      if (write !== y) for (let x = 0; x < FUMEN_WIDTH; x++) this.setNumber(x, write, this.cells[this.index(x, y)]!);
      write++;
    }
    for (let y = write; y < FUMEN_HEIGHT; y++) for (let x = 0; x < FUMEN_WIDTH; x++) this.setNumber(x, y, 0);
    return cleared;
  }

  /** 쓰레기 줄을 판 바닥으로 올린다 */
  rise(): void {
    for (let y = FUMEN_HEIGHT - 1; y >= 0; y--) {
      for (let x = 0; x < FUMEN_WIDTH; x++) this.setNumber(x, y, this.cells[this.index(x, y - 1)]!);
    }
    for (let x = 0; x < FUMEN_WIDTH; x++) this.setNumber(x, -1, 0);
  }

  /** 좌우 뒤집기 (보이는 판만) */
  mirror(): void {
    for (let y = 0; y < FUMEN_HEIGHT; y++) {
      const row = Array.from({ length: FUMEN_WIDTH }, (_, x) => this.cells[this.index(x, y)]!);
      row.reverse().forEach((v, x) => this.setNumber(x, y, v));
    }
  }

  /** 블록이 있는 가장 높은 줄 + 1 */
  height(): number {
    for (let y = FUMEN_HEIGHT - 1; y >= 0; y--) {
      for (let x = 0; x < FUMEN_WIDTH; x++) if (this.cells[this.index(x, y)] !== 0) return y + 1;
    }
    return 0;
  }

  /** 위쪽 줄이 먼저인 문자 격자 (블록이 있는 줄까지, 쓰레기 줄 제외) */
  rows(minHeight = 0): string[] {
    const out: string[] = [];
    for (let y = Math.max(this.height(), minHeight) - 1; y >= 0; y--) {
      let row = '';
      for (let x = 0; x < FUMEN_WIDTH; x++) row += this.get(x, y);
      out.push(row);
    }
    return out;
  }
}

/** 64진 글자를 앞에서부터 읽는다 (여러 글자는 작은 자리부터) */
class Reader {
  private pos = 0;
  constructor(private readonly data: string) {}

  get done(): boolean {
    return this.pos >= this.data.length;
  }

  poll(n: number): number {
    let v = 0;
    for (let i = 0; i < n; i++) {
      const ch = this.data[this.pos++];
      const d = ch === undefined ? -1 : ENCODE_TABLE.indexOf(ch);
      if (d < 0) throw new Error(`fumen: 잘못된 글자 (${this.pos})`);
      v += d * 64 ** i;
    }
    return v;
  }
}

/** escape()로 감싼 주석 글을 되돌린다 (%XX, %uXXXX) */
function unescapeComment(s: string): string {
  return s.replace(/%u([0-9a-fA-F]{4})|%([0-9a-fA-F]{2})/g, (_, u: string | undefined, b: string | undefined) =>
    String.fromCharCode(parseInt(u ?? b!, 16)),
  );
}

/** "v115@…" 문자열 → 페이지 목록. 앞뒤 주소(https://…?)가 붙어 있어도 된다 */
export function decodeFumen(text: string): FumenPage[] {
  const m = /v115@([A-Za-z0-9+/?]+)/.exec(text);
  if (!m) throw new Error('fumen: v115 데이터가 없음');
  const r = new Reader(m[1]!.replace(/\?/g, ''));

  const pages: FumenPage[] = [];
  let prev = new FumenField();
  let repeat = 0;
  let comment = '';

  while (!r.done) {
    // 판: 앞 페이지와의 차이 (변화 없음이 이어지면 반복 횟수로 줄임)
    const field = prev.copy();
    if (repeat > 0) {
      repeat--;
    } else {
      let index = 0;
      let changed = true;
      while (index < BLOCKS) {
        const v = r.poll(2);
        const diff = Math.floor(v / BLOCKS);
        const count = (v % BLOCKS) + 1;
        if (diff === 8 && count === BLOCKS) changed = false;
        for (let i = 0; i < count; i++, index++) {
          field.addNumber(index % FUMEN_WIDTH, FUMEN_HEIGHT - Math.floor(index / FUMEN_WIDTH) - 1, diff - 8);
        }
      }
      if (!changed) repeat = r.poll(1);
    }

    // 동작: 블록 종류 · 회전 · 위치 · 플래그
    let v = r.poll(3);
    const typeNo = v % 8;
    v = Math.floor(v / 8);
    const rotation = ROTATION_BY_NUMBER[v % 4]!;
    v = Math.floor(v / 4);
    const pos = v % BLOCKS;
    v = Math.floor(v / BLOCKS);
    const rise = v % 2 === 1;
    v = Math.floor(v / 2);
    const mirror = v % 2 === 1;
    v = Math.floor(v / 2);
    v = Math.floor(v / 2); // 색칠 플래그 (v115에서는 쓰지 않음)
    const hasComment = v % 2 === 1;
    v = Math.floor(v / 2);
    const lock = v % 2 === 0;

    let operation: FumenPiece | null = null;
    const cell = CELL_BY_NUMBER[typeNo]!;
    if (cell !== '.' && cell !== 'X') {
      let x = pos % FUMEN_WIDTH;
      let y = FUMEN_HEIGHT - Math.floor(pos / FUMEN_WIDTH) - 1;
      // fumen은 O·I·S·Z의 기준 칸을 회전에 따라 다르게 잡는다
      if (cell === 'O' && rotation === 'left') {
        x += 1;
        y -= 1;
      } else if (cell === 'O' && rotation === 'reverse') x += 1;
      else if (cell === 'O' && rotation === 'spawn') y -= 1;
      else if (cell === 'I' && rotation === 'reverse') x += 1;
      else if (cell === 'I' && rotation === 'left') y -= 1;
      else if (cell === 'S' && rotation === 'spawn') y -= 1;
      else if (cell === 'S' && rotation === 'right') x -= 1;
      else if (cell === 'Z' && rotation === 'spawn') y -= 1;
      else if (cell === 'Z' && rotation === 'left') x += 1;
      operation = { type: cell, rotation, x, y };
    }

    // 주석: 바뀔 때만 적혀 있고, 아니면 앞 페이지 주석을 이어 쓴다
    if (hasComment) {
      const length = r.poll(2);
      let flat = '';
      for (let i = 0; i < Math.floor((length + 3) / 4); i++) {
        let c = r.poll(5);
        for (let j = 0; j < 4; j++) {
          flat += COMMENT_TABLE[c % (COMMENT_TABLE.length + 1)] ?? '';
          c = Math.floor(c / (COMMENT_TABLE.length + 1));
        }
      }
      comment = unescapeComment(flat.slice(0, length));
    }

    pages.push({ field: field.copy(), operation, comment, lock, rise, mirror });

    // 다음 페이지의 판
    if (lock) {
      if (operation) field.put(operation);
      field.clearLines();
      if (rise) field.rise();
      if (mirror) field.mirror();
    }
    prev = field;
  }
  return pages;
}

/** 페이지 판에 그 페이지의 블록까지 넣은 그림 (fumen 화면에 보이는 모습) */
export function pageRows(page: FumenPage, minHeight = 0): string[] {
  const f = page.field.copy();
  if (page.operation) f.put(page.operation);
  return f.rows(minHeight);
}
