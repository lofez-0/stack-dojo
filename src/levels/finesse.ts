import type { PieceType } from '../core/types';
import type { LevelDef } from './types';

/** 파이네스 레벨 설정 */
export interface FinesseConfig {
  /** 나오는 블록 (이 안에서 가방 섞기) */
  pieces: PieceType[];
  /** 놓을 블록 수, null = 끝없음 (마스터) */
  count: number | null;
  /** 틀리면 같은 목표를 다시 (입문·초급) */
  retry: boolean;
  /** 180도 회전이 있어야 가장 짧은 자리만 */
  only180?: boolean;
  /** 이미 쌓인 낮은 판 위에 목표 */
  stack?: boolean;
  /** 목표가 보이는 시간 (ms). 없으면 계속 보임 */
  peekMs?: number;
  /** 이 횟수만큼 틀리면 그 자리에서 실패 */
  failAt?: number;
}

export type FinesseLevel = LevelDef<FinesseConfig>;

const ALL: PieceType[] = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];

/** DESIGN.md 5.2. ★1은 설계 문서의 통과 조건, ★2·★3은 더 빠르고 정확하게 */
export const FINESSE_LEVELS: FinesseLevel[] = [
  {
    id: 'finesse-1', track: 'finesse', no: 1, tier: 'intro',
    title: 'O 블록', desc: '빈 판, O만. 목표 자리에 최소 입력으로',
    config: { pieces: ['O'], count: 20, retry: true },
    stars: [{ accuracy: 0.9 }, { accuracy: 0.95, pps: 0.5 }, { accuracy: 1, pps: 1 }],
  },
  {
    id: 'finesse-2', track: 'finesse', no: 2, tier: 'intro',
    title: 'I 블록', desc: 'O에 I를 더해 세로·가로 자리',
    config: { pieces: ['O', 'I'], count: 20, retry: true },
    stars: [{ accuracy: 0.9 }, { accuracy: 0.95, pps: 0.5 }, { accuracy: 1, pps: 1 }],
  },
  {
    id: 'finesse-3', track: 'finesse', no: 3, tier: 'beginner',
    title: 'T · L · J', desc: '네 방향으로 도는 블록, 회전 방향 고르기',
    config: { pieces: ['T', 'L', 'J'], count: 30, retry: true },
    stars: [{ accuracy: 0.9 }, { accuracy: 0.95, pps: 0.7 }, { accuracy: 1, pps: 1.2 }],
  },
  {
    id: 'finesse-4', track: 'finesse', no: 4, tier: 'beginner',
    title: 'S · Z', desc: '같은 모양이라도 회전 방향에 따라 입력이 다름',
    config: { pieces: ['S', 'Z'], count: 30, retry: true },
    stars: [{ accuracy: 0.9 }, { accuracy: 0.95, pps: 0.7 }, { accuracy: 1, pps: 1.2 }],
  },
  {
    id: 'finesse-5', track: 'finesse', no: 5, tier: 'beginner',
    title: '7종 전부', desc: '모든 블록이 섞여 나옴',
    config: { pieces: ALL, count: 50, retry: true },
    stars: [{ accuracy: 0.95 }, { accuracy: 0.98, pps: 1 }, { accuracy: 1, pps: 1.5 }],
  },
  {
    id: 'finesse-6', track: 'finesse', no: 6, tier: 'intermediate',
    title: '180도 회전', desc: '180도 회전을 써야 가장 짧은 자리만',
    config: { pieces: ['T', 'L', 'J'], count: 50, retry: true, only180: true },
    stars: [{ accuracy: 0.95 }, { accuracy: 0.98, pps: 1 }, { accuracy: 1, pps: 1.5 }],
  },
  {
    id: 'finesse-7', track: 'finesse', no: 7, tier: 'intermediate',
    title: '연속 목표', desc: '틀려도 멈추지 않고 다음 목표로',
    config: { pieces: ALL, count: 50, retry: false },
    stars: [{ accuracy: 0.95, pps: 1 }, { accuracy: 0.98, pps: 1.5 }, { accuracy: 1, pps: 2 }],
  },
  {
    id: 'finesse-8', track: 'finesse', no: 8, tier: 'intermediate',
    title: '연속 목표 · 빠르게', desc: '같은 연속 목표를 1.5 PPS로',
    config: { pieces: ALL, count: 50, retry: false },
    stars: [{ accuracy: 0.95, pps: 1.5 }, { accuracy: 0.98, pps: 2 }, { accuracy: 1, pps: 2.5 }],
  },
  {
    id: 'finesse-9', track: 'finesse', no: 9, tier: 'advanced',
    title: '실수 3번', desc: '연속 목표, 3번 틀리면 실패',
    config: { pieces: ALL, count: 50, retry: false, failAt: 3 },
    stars: [{ pps: 2 }, { maxMistakes: 1, pps: 2.5 }, { maxMistakes: 0, pps: 3 }],
  },
  {
    id: 'finesse-10', track: 'finesse', no: 10, tier: 'advanced',
    title: '쌓인 판', desc: '낮게 쌓인 판 위의 목표',
    config: { pieces: ALL, count: 50, retry: false, stack: true },
    stars: [{ accuracy: 0.95, pps: 2 }, { accuracy: 0.98, pps: 2.5 }, { accuracy: 1, pps: 3 }],
  },
  {
    id: 'finesse-11', track: 'finesse', no: 11, tier: 'expert',
    title: '0.5초 목표', desc: '쌓인 판, 목표가 0.5초만 보임',
    config: { pieces: ALL, count: 50, retry: false, stack: true, peekMs: 500 },
    stars: [{ accuracy: 0.95, pps: 2.5 }, { accuracy: 0.98, pps: 3 }, { accuracy: 1, pps: 3.5 }],
  },
  {
    id: 'finesse-12', track: 'finesse', no: 12, tier: 'expert',
    title: '100개 무실수', desc: '100개 연속, 한 번이라도 틀리면 실패',
    config: { pieces: ALL, count: 100, retry: false, failAt: 1 },
    stars: [{ pps: 2.5 }, { pps: 3 }, { pps: 3.5 }],
  },
  {
    id: 'finesse-master', track: 'finesse', no: 0, tier: 'master',
    title: '마스터', desc: '끝없는 연속 목표, 틀리면 끝. 최고 개수 기록',
    config: { pieces: ALL, count: null, retry: false, failAt: 1 },
    stars: [],
  },
];

export function finesseLevel(id: string): FinesseLevel | undefined {
  return FINESSE_LEVELS.find((l) => l.id === id);
}
