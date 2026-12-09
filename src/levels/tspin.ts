import type { TSpinConfig } from '../modes/tspin';
import type { LevelDef, StarRule } from './types';

export type TSpinLevel = LevelDef<TSpinConfig>;

/** 생각해서 푸는 퍼즐이라 속도 기준은 낮게 */
const STARS: StarRule[] = [{ accuracy: 0.75 }, { accuracy: 0.9, pps: 0.4 }, { accuracy: 1, pps: 0.8 }];
const STARS_BUILD: StarRule[] = [{ accuracy: 0.7 }, { accuracy: 0.85, pps: 0.6 }, { accuracy: 1, pps: 1 }];

const B0: [number, number] = [0, 0];

/** DESIGN.md 5.3 */
export const TSPIN_LEVELS: TSpinLevel[] = [
  {
    id: 'tspin-1', track: 'tspin', no: 1, tier: 'intro',
    title: 'TSD 넣기', desc: '완성된 슬롯에 T를 넣기. T 자리와 입력 힌트를 보여 줌',
    stars: STARS,
    config: { pool: [{ tag: 'tsd', build: B0 }], count: 6, mirror: false, garbage: 0, hint: true },
  },
  {
    id: 'tspin-2', track: 'tspin', no: 2, tier: 'intro',
    title: 'TSD — 힌트 없이', desc: '힌트 없이, 좌우가 뒤집힌 판도 섞임',
    stars: STARS,
    config: { pool: [{ tag: 'tsd', build: B0 }], count: 8, mirror: true, garbage: 1, hint: false },
  },
  {
    id: 'tspin-3', track: 'tspin', no: 3, tier: 'intro',
    title: 'TSS · 미니 구분', desc: '한 줄을 지우는 T-스핀 싱글과 미니 싱글',
    stars: STARS,
    config: { pool: [{ tag: 'tss', build: B0 }, { tag: 'mini', build: B0 }], count: 8, mirror: true, garbage: 1, hint: false },
  },
  {
    id: 'tspin-4', track: 'tspin', no: 4, tier: 'beginner',
    title: 'TSD 슬롯 완성 (1개)', desc: '지붕이 될 블록 하나를 놓고 T 넣기',
    stars: STARS_BUILD,
    config: { pool: [{ tag: 'tsd', build: [1, 1] }], count: 6, mirror: true, garbage: 1, hint: false },
  },
  {
    id: 'tspin-5', track: 'tspin', no: 5, tier: 'beginner',
    title: 'TSD 슬롯 완성 (2~3개)', desc: '블록 2~3개로 슬롯을 만든 뒤 T 넣기',
    stars: STARS_BUILD,
    config: { pool: [{ tag: 'tsd', build: [2, 3] }], count: 6, mirror: true, garbage: 1, hint: false },
  },
  {
    id: 'tspin-6', track: 'tspin', no: 6, tier: 'beginner',
    title: '미니로 줄 정리', desc: '벽 옆·바닥에서 T-스핀 미니로 한 줄 지우기',
    stars: STARS,
    config: { pool: [{ tag: 'mini' }], count: 6, mirror: true, garbage: 2, hint: false },
  },
  {
    id: 'tspin-7', track: 'tspin', no: 7, tier: 'intermediate',
    title: 'TST 기본 슬롯', desc: '세 줄을 지우는 T-스핀 트리플',
    stars: STARS,
    config: { pool: [{ tag: 'tst', build: B0 }], count: 6, mirror: true, garbage: 1, hint: false },
  },
  {
    id: 'tspin-8', track: 'tspin', no: 8, tier: 'intermediate',
    title: 'TST 슬롯 완성', desc: '벽 쪽 지붕을 쌓아 TST 자리 만들기',
    stars: STARS_BUILD,
    config: { pool: [{ tag: 'tst', build: [1, 3] }], count: 6, mirror: true, garbage: 1, hint: false },
  },
  {
    id: 'tspin-9', track: 'tspin', no: 9, tier: 'intermediate',
    title: '킥으로 넣기', desc: 'TST 킥처럼 크게 밀려 들어가야 하는 T',
    stars: STARS,
    config: { pool: [{ tag: 'kick', build: B0 }], count: 6, mirror: true, garbage: 1, hint: false },
  },
  {
    id: 'tspin-10', track: 'tspin', no: 10, tier: 'advanced',
    title: 'STSD', desc: '세운 T를 아래로 두 칸 밀어 넣는 T-스핀 더블',
    stars: STARS,
    config: { pool: [{ tag: 'stsd' }], count: 6, mirror: true, garbage: 2, hint: false },
  },
  {
    id: 'tspin-11', track: 'tspin', no: 11, tier: 'advanced',
    title: '판마다 판단', desc: '목표 없이, 판을 보고 맞는 T-스핀 찾기',
    stars: STARS,
    config: {
      pool: [{ tag: 'tsd', build: B0 }, { tag: 'tss', build: B0 }, { tag: 'tst', build: B0 }, { tag: 'mini' }, { tag: 'stsd' }],
      count: 10, mirror: true, garbage: 2, hint: false, hideGoal: true,
    },
  },
  {
    id: 'tspin-12', track: 'tspin', no: 12, tier: 'advanced',
    title: 'DT 연속', desc: 'TSD로 두 줄 지우고, 드러난 자리에 TST',
    stars: STARS,
    config: { pool: [{ tag: 'dt' }], count: 4, mirror: true, garbage: 1, hint: false },
  },
  {
    id: 'tspin-13', track: 'tspin', no: 13, tier: 'expert',
    title: '실전 판 · 제한 시간', desc: '여러 모양을 섞어 10판을 2분 안에',
    stars: STARS_BUILD,
    config: {
      pool: [{ tag: 'tsd', build: [0, 1] }, { tag: 'tss', build: [0, 1] }, { tag: 'tst', build: B0 }, { tag: 'mini' }, { tag: 'stsd' }],
      count: 10, mirror: true, garbage: 3, hint: false, timeLimitMs: 120_000,
    },
  },
  {
    id: 'tspin-14', track: 'tspin', no: 14, tier: 'expert',
    title: 'B2B 5연속', desc: '한 번도 틀리지 않고 T-스핀 5번 (틀리면 B2B가 끊긴 것으로 실패)',
    stars: [{}, { pps: 0.6 }, { pps: 1 }],
    config: {
      pool: [{ tag: 'tsd', build: [0, 2] }, { tag: 'tss', build: [0, 1] }, { tag: 'tst', build: [0, 2] }, { tag: 'stsd' }],
      count: 5, mirror: true, garbage: 3, hint: false, failAt: 1,
    },
  },
  {
    id: 'tspin-master', track: 'tspin', no: 0, tier: 'master',
    title: 'T-스핀 마스터', desc: '끝없이 이어지는 판, 한 번 틀리면 끝. 푼 판 수 기록',
    stars: [],
    config: {
      pool: [{ tag: 'tsd', build: [0, 3] }, { tag: 'tss', build: [0, 3] }, { tag: 'tst', build: [0, 3] }, { tag: 'mini' }, { tag: 'stsd' }, { tag: 'dt' }],
      count: null, mirror: true, garbage: 3, hint: false, failAt: 1,
    },
  },
];

export function tspinLevel(id: string): TSpinLevel | undefined {
  return TSPIN_LEVELS.find((l) => l.id === id);
}
