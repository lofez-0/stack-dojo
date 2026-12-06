import { PIECES, type PieceType } from './types';

/** mulberry32 한 단계: [0, 1) 난수와 다음 상태 */
export function nextRandom(state: number): [value: number, next: number] {
  const next = (state + 0x6d2b79f5) | 0;
  let t = next;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return [value, next];
}

/** 7종을 한 번씩 섞은 가방 하나 */
export function nextBag(state: number): [bag: PieceType[], next: number] {
  const bag: PieceType[] = [...PIECES];
  let s = state;
  for (let i = bag.length - 1; i > 0; i--) {
    const [r, n] = nextRandom(s);
    s = n;
    const j = Math.floor(r * (i + 1));
    [bag[i], bag[j]] = [bag[j]!, bag[i]!];
  }
  return [bag, s];
}

/** 큐가 min개 이상이 될 때까지 가방을 채운다 */
export function fillQueue(
  queue: PieceType[],
  state: number,
  min: number,
): [queue: PieceType[], next: number] {
  let q = queue;
  let s = state;
  while (q.length < min) {
    const [bag, n] = nextBag(s);
    q = [...q, ...bag];
    s = n;
  }
  return [q, s];
}
