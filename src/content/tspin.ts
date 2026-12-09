import type { SpinGoal } from '../analysis/puzzle';
import type { PieceType } from '../core/types';
import { GENERATED_TSPIN_PUZZLES } from './tspin-puzzles';

/** 퍼즐 묶음 (레벨이 이 태그로 퍼즐을 고른다) */
export type PuzzleTag = 'tsd' | 'tss' | 'tst' | 'mini' | 'kick' | 'stsd' | 'dt';

/**
 * T-스핀 퍼즐 하나.
 * 판 그림: 대문자·X = 채운 칸, '.' = 빈칸, 소문자 = 비었지만 큐의 그 블록이 들어갈 자리 (풀이 힌트).
 */
export interface TSpinPuzzle {
  id: string;
  rows: string[];
  /** 고정 큐 (지금 블록이 맨 앞) */
  queue: PieceType[];
  hold: boolean;
  /** 차례로 해낼 T-스핀 */
  goals: SpinGoal[];
  tags: PuzzleTag[];
  /** T 전에 놓아 슬롯을 완성할 블록 수 (0 = 슬롯이 이미 완성) */
  build: number;
  /** 판을 가져온 오프너 id */
  source?: string;
}

const T: PieceType[] = ['T'];
const MINI1: SpinGoal[] = [{ kind: 'mini', lines: 1 }];
const TSD: SpinGoal[] = [{ kind: 'full', lines: 2 }];

/** 손으로 그린 퍼즐 (오프너 자료에 없는 모양). 모두 테스트에서 탐색으로 확인한다 */
export const HAND_PUZZLES: TSpinPuzzle[] = [
  // 바닥 미니: 한쪽 앞 모서리가 비어 있어 미니, 아래 줄만 지운다
  { id: 'mini-floor-1', rows: ['X.tXXXXXXX', 'XtttXXXXXX'], queue: T, hold: false, goals: MINI1, tags: ['mini'], build: 0 },
  { id: 'mini-floor-2', rows: ['XXXXX.tXXX', 'XXXXXtttXX'], queue: T, hold: false, goals: MINI1, tags: ['mini'], build: 0 },
  { id: 'mini-floor-3', rows: ['XX....XXXX', 'XXXX.tXXXX', 'XXXXtttXXX'], queue: T, hold: false, goals: MINI1, tags: ['mini'], build: 0 },
  { id: 'mini-floor-4', rows: ['XXX.......', 'XXX.tXXXXX', 'XXXtttXXXX'], queue: T, hold: false, goals: MINI1, tags: ['mini'], build: 0 },
  // 벽 미니: 세운 T를 벽에 붙여 돌려 넣는다
  // 벽 옆: 그냥 떨어뜨리면 안 들어가고, 마지막에 돌려야 들어간다
  { id: 'mini-wall-1', rows: ['X.........', 'tttXXXXXXX', '.tXXXXXXXX'], queue: T, hold: false, goals: MINI1, tags: ['mini'], build: 0 },
  { id: 'mini-wall-2', rows: ['.tX.......', 'tttXXXXXXX', 'XX.XXXXXXX'], queue: T, hold: false, goals: MINI1, tags: ['mini'], build: 0 },
  // STSD·핀: 세운 T가 TST 킥(아래로 두 칸)으로 들어가 두 줄을 지운다
  { id: 'stsd-1', rows: ['XXXXXX....', 'XXXXX.....', 'XXXXXtX...', 'XXXXXttXXX', 'XXXXXtXXXX'], queue: T, hold: false, goals: TSD, tags: ['stsd', 'kick'], build: 0 },
  { id: 'stsd-2', rows: ['XXXXXX....', 'XXXXX.....', 'XXXXXtXX..', 'XXXXXttXXX', 'XXXXXtXXXX'], queue: T, hold: false, goals: TSD, tags: ['stsd', 'kick'], build: 0 },
  { id: 'stsd-3', rows: ['XXXXXX....', 'XXXX......', 'XXXXXtX..X', 'XXXXXttXXX', 'XXXXXtXXXX'], queue: T, hold: false, goals: TSD, tags: ['stsd', 'kick'], build: 0 },
];

export const TSPIN_PUZZLES: TSpinPuzzle[] = [...HAND_PUZZLES, ...GENERATED_TSPIN_PUZZLES];

export function puzzlesWith(tag: PuzzleTag, build?: (n: number) => boolean): TSpinPuzzle[] {
  return TSPIN_PUZZLES.filter((p) => p.tags.includes(tag) && (build ? build(p.build) : true));
}
