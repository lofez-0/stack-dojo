import { DEFAULT_RULES, type RuleConfig } from './core/types';

/** 손 감각 설정. TETR.IO와 같은 단위(프레임 = 1/60초)라 값을 그대로 옮겨 올 수 있다. */
export interface Handling {
  /** 자동 반복이 시작되기까지 (프레임) */
  das: number;
  /** 자동 반복 간격 (프레임, 0 = 벽까지 즉시) */
  arr: number;
  /** 소프트 드롭 배수 (41 = 즉시) */
  sdf: number;
  /** 회전·생성 뒤 자동 반복을 잠깐 멈추는 시간 (프레임) */
  dcd: number;
}

export const HANDLING_RANGE: Record<keyof Handling, { min: number; max: number; step: number }> = {
  das: { min: 1, max: 20, step: 0.1 },
  arr: { min: 0, max: 5, step: 0.1 },
  sdf: { min: 5, max: 41, step: 1 },
  dcd: { min: 0, max: 20, step: 0.1 },
};

export const DEFAULT_HANDLING: Handling = { das: 10, arr: 2, sdf: 6, dcd: 0 };

export const SDF_INSTANT = 41;
export const FRAME_MS = 1000 / 60;

export const CONTROLS = [
  'left',
  'right',
  'softDrop',
  'hardDrop',
  'rotateCCW',
  'rotateCW',
  'rotate180',
  'hold',
  'undo',
  'reset',
] as const;
export type Control = (typeof CONTROLS)[number];

export const CONTROL_LABELS: Record<Control, string> = {
  left: '왼쪽',
  right: '오른쪽',
  softDrop: '소프트 드롭',
  hardDrop: '하드 드롭',
  rotateCCW: '반시계 회전',
  rotateCW: '시계 회전',
  rotate180: '180도 회전',
  hold: '홀드',
  undo: '되돌리기',
  reset: '다시 시작',
};

/** 키 이름은 KeyboardEvent.code. 조합키는 "Ctrl+KeyZ"처럼 쓴다. */
export type KeyBinds = Record<Control, string[]>;

/** TETR.IO 기본(GUIDELINE) 배치. Ctrl은 되돌리기(Ctrl+Z)와 겹쳐서 회전에서 뺐다. */
export const DEFAULT_KEYS: KeyBinds = {
  left: ['ArrowLeft'],
  right: ['ArrowRight'],
  softDrop: ['ArrowDown'],
  hardDrop: ['Space'],
  rotateCCW: ['KeyZ'],
  rotateCW: ['ArrowUp', 'KeyX'],
  rotate180: ['KeyA'],
  hold: ['ShiftLeft', 'ShiftRight', 'KeyC'],
  undo: ['Ctrl+KeyZ'],
  reset: ['KeyR'],
};

export interface Settings {
  handling: Handling;
  keys: KeyBinds;
  rules: RuleConfig;
  /** 고스트(떨어질 자리) 표시 */
  ghost: boolean;
  /** 판 격자선 진하기 0~1 */
  grid: number;
}

export const DEFAULT_SETTINGS: Settings = {
  handling: DEFAULT_HANDLING,
  keys: DEFAULT_KEYS,
  rules: DEFAULT_RULES,
  ghost: true,
  grid: 0.4,
};

const STORAGE_KEY = 'stack-dojo:settings:v1';

/** 저장된 값과 기본값을 합친다 (새로 생긴 설정 항목도 기본값으로 채워진다) */
export function mergeSettings(saved: Partial<Settings> | null | undefined): Settings {
  const s = saved ?? {};
  return {
    handling: { ...DEFAULT_HANDLING, ...s.handling },
    keys: { ...DEFAULT_KEYS, ...s.keys },
    rules: { ...DEFAULT_RULES, ...s.rules },
    ghost: s.ghost ?? DEFAULT_SETTINGS.ghost,
    grid: s.grid ?? DEFAULT_SETTINGS.grid,
  };
}

export function loadSettings(storage: Storage | undefined = globalThis.localStorage): Settings {
  try {
    const raw = storage?.getItem(STORAGE_KEY);
    return mergeSettings(raw ? (JSON.parse(raw) as Partial<Settings>) : null);
  } catch {
    return mergeSettings(null);
  }
}

export function saveSettings(settings: Settings, storage: Storage | undefined = globalThis.localStorage): void {
  storage?.setItem(STORAGE_KEY, JSON.stringify(settings));
}

/** 키 이벤트를 바인딩 문자열로: 조합키가 있으면 "Ctrl+KeyZ", 없으면 "KeyZ" */
export function keyCombo(e: { code: string; ctrlKey: boolean; metaKey: boolean; altKey: boolean }): string {
  const isModifier = /^(Control|Meta|Alt|Shift)(Left|Right)$/.test(e.code);
  if (isModifier) return e.code;
  const mods = [e.ctrlKey || e.metaKey ? 'Ctrl' : '', e.altKey ? 'Alt' : ''].filter(Boolean);
  return [...mods, e.code].join('+');
}

/** 키 → 동작. 조합키 바인딩을 먼저 찾고, 없으면 조합키를 뗀 키로 찾는다. */
export function controlForKey(keys: KeyBinds, combo: string): Control | null {
  const find = (k: string) => CONTROLS.find((c) => keys[c].includes(k)) ?? null;
  const exact = find(combo);
  if (exact) return exact;
  const plain = combo.split('+').pop()!;
  // 조합키를 누른 채 다른 동작 키를 누른 경우(예: Ctrl을 누른 채 이동)는 그 동작으로 본다
  return plain !== combo ? find(plain) : null;
}

/** 키 이름을 사람이 읽기 좋게 */
export function keyLabel(code: string): string {
  return code
    .split('+')
    .map((k) =>
      k
        .replace(/^Key/, '')
        .replace(/^Digit/, '')
        .replace(/^Arrow(Left|Right|Up|Down)$/, (_, d: string) => ({ Left: '←', Right: '→', Up: '↑', Down: '↓' })[d] ?? d)
        .replace(/^(Shift|Control|Alt|Meta)(Left|Right)$/, (_, m: string, side: string) => `${m === 'Control' ? 'Ctrl' : m}${side === 'Left' ? '(L)' : '(R)'}`)
        .replace(/^Numpad/, 'Num '),
    )
    .join(' + ');
}
