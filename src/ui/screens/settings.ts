import {
  CONTROL_LABELS,
  CONTROLS,
  DEFAULT_SETTINGS,
  HANDLING_RANGE,
  keyCombo,
  keyLabel,
  type Control,
  type Handling,
  type Settings,
} from '../../settings';
import { h } from '../dom';
import type { Screen, ScreenContext } from './types';

const HANDLING_INFO: Record<keyof Handling, [name: string, help: string, unit: string]> = {
  das: ['DAS', '누르고 있으면 자동 반복이 시작되기까지', 'F'],
  arr: ['ARR', '자동 반복 간격 (0 = 벽까지 즉시)', 'F'],
  sdf: ['SDF', '소프트 드롭 속도 배수 (41 = 즉시)', '×'],
  dcd: ['DCD', '회전·새 블록 뒤 자동 반복을 멈추는 시간', 'F'],
};

type SectionId = 'handling' | 'keys' | 'rules' | 'display';

/** 어떤 묶음을 펼쳐 두었는지 (페이지를 다시 열어도 유지) */
const OPEN_KEY = 'stack-dojo:settings-open:v1';
function loadOpen(): Set<SectionId> {
  try {
    const raw = JSON.parse(localStorage.getItem(OPEN_KEY) ?? 'null') as SectionId[] | null;
    if (Array.isArray(raw)) return new Set(raw);
  } catch {
    /* 저장된 값이 깨졌으면 기본값 */
  }
  return new Set<SectionId>(['handling']);
}

/**
 * 설정 페이지: 묶음마다 접고 펴는 막대.
 * 바꾸면 바로 저장된다 (ctx.updateSettings).
 */
export function settingsScreen(ctx: ScreenContext): Screen {
  let settings = structuredClone(ctx.settings());
  let listening: Control | null = null;
  const open = loadOpen();

  /** rerender=false면 다시 그리지 않는다 (슬라이더를 끄는 중에 다시 그리면 드래그가 끊긴다) */
  const update = (next: Settings, rerender = true) => {
    settings = next;
    ctx.updateSettings(structuredClone(settings));
    if (rerender) render();
    else renderSummaries();
  };

  const list = h('div', { class: 'acc-list' });
  const el = h(
    'div',
    { class: 'menu settings-page' },
    h(
      'div',
      { class: 'page-bar' },
      h('button', { class: 'btn ghost', onclick: () => ctx.back() }, '← 뒤로', h('kbd', {}, 'Esc')),
      h('h1', { class: 'page-title' }, '설정', h('small', {}, 'CONFIG')),
    ),
    list,
    h(
      'div',
      { class: 'page-foot' },
      h('span', { class: 'page-note' }, '바꾸는 즉시 저장됩니다. 규칙을 바꾸면 다음 게임부터 적용됩니다.'),
      h('button', { class: 'btn', onclick: () => update(structuredClone(DEFAULT_SETTINGS)) }, '기본값으로 되돌리기'),
    ),
  );

  // ───── 행 만들기 ─────
  function handlingRow(key: keyof Handling) {
    const [name, help, unit] = HANDLING_INFO[key];
    const range = HANDLING_RANGE[key];
    const value = settings.handling[key];
    const slider = h('input', { type: 'range', min: range.min, max: range.max, step: range.step, value });
    const num = h('input', { type: 'number', min: range.min, max: range.max, step: range.step, value });
    const set = (v: number) => {
      const clamped = Math.min(range.max, Math.max(range.min, Math.round(v / range.step) * range.step));
      const fixed = Number(clamped.toFixed(1));
      slider.value = String(fixed);
      num.value = String(fixed);
      update({ ...settings, handling: { ...settings.handling, [key]: fixed } }, false);
    };
    slider.addEventListener('input', () => set(Number(slider.value)));
    num.addEventListener('change', () => set(Number(num.value)));
    return h('div', { class: 'row' }, h('label', {}, `${name} (${unit})`, h('small', {}, help)), slider, num);
  }

  function keyRow(control: Control) {
    const chips = settings.keys[control].map((k) =>
      h(
        'span',
        { class: 'chip' },
        keyLabel(k),
        h(
          'button',
          {
            'aria-label': `${keyLabel(k)} 지우기`,
            onclick: () => update({ ...settings, keys: { ...settings.keys, [control]: settings.keys[control].filter((x) => x !== k) } }),
          },
          '×',
        ),
      ),
    );
    if (listening === control) chips.push(h('span', { class: 'chip listening' }, '키를 누르세요… (Esc 취소)'));
    return h(
      'div',
      { class: 'row keys' },
      h('label', {}, CONTROL_LABELS[control]),
      h('div', { class: 'chips' }, chips),
      h(
        'button',
        {
          class: 'btn',
          onclick: () => {
            listening = control;
            render();
          },
        },
        '+ 키 추가',
      ),
    );
  }

  function selectRow<T extends string | number>(label: string, help: string, value: T, options: [T, string][], set: (v: T) => void) {
    const sel = h('select', {}, options.map(([v, name]) => h('option', { value: String(v), selected: v === value }, name)));
    sel.addEventListener('change', () => {
      const raw = sel.value;
      set((typeof value === 'number' ? Number(raw) : raw) as T);
    });
    return h('div', { class: 'row' }, h('label', {}, label, h('small', {}, help)), sel, h('span'));
  }

  // ───── 묶음 ─────
  const summaries: Record<SectionId, HTMLElement> = {
    handling: h('span', { class: 'acc-sum' }),
    keys: h('span', { class: 'acc-sum' }),
    rules: h('span', { class: 'acc-sum' }),
    display: h('span', { class: 'acc-sum' }),
  };

  /** 접혀 있어도 지금 값이 보이게 막대 오른쪽에 요약 */
  function renderSummaries() {
    const hd = settings.handling;
    summaries.handling.textContent = `DAS ${hd.das} · ARR ${hd.arr} · SDF ${hd.sdf} · DCD ${hd.dcd}`;
    summaries.keys.textContent = `하드 ${keyLabel(settings.keys.hardDrop[0] ?? '')} · 홀드 ${keyLabel(settings.keys.hold[0] ?? '')} · 회전 ${keyLabel(settings.keys.rotateCCW[0] ?? '')}/${keyLabel(settings.keys.rotateCW[0] ?? '')}`;
    summaries.rules.textContent = `${settings.rules.spinRule === 'all-mini' ? '올 스핀' : 'T-스핀만'} · 180° ${settings.rules.allow180 ? '켬' : '끔'} · 미리보기 ${settings.rules.previews}`;
    summaries.display.textContent = `고스트 ${settings.ghost ? '켬' : '끔'} · 격자 ${settings.grid === 0 ? '없음' : settings.grid < 1 ? '옅게' : '진하게'}`;
  }

  function section(id: SectionId, title: string, en: string, body: () => (Node | Node[])[]) {
    const isOpen = open.has(id);
    const head = h(
      'button',
      {
        class: 'acc-head',
        'aria-expanded': isOpen ? 'true' : 'false',
        'data-sec': id,
        onclick: () => {
          if (open.has(id)) open.delete(id);
          else open.add(id);
          localStorage.setItem(OPEN_KEY, JSON.stringify([...open]));
          render(id);
        },
      },
      h('span', { class: 'acc-arrow', 'aria-hidden': 'true' }, isOpen ? '▾' : '▸'),
      h('span', { class: 'acc-title' }, title, h('small', {}, en)),
      summaries[id],
    );
    return h('section', { class: `acc${isOpen ? ' open' : ''}` }, head, isOpen ? h('div', { class: 'acc-body' }, ...body().flat()) : null);
  }

  function render(focusSec?: SectionId) {
    renderSummaries();
    list.replaceChildren(
      section('handling', '핸들링', 'HANDLING', () => [
        h('p', { class: 'note' }, 'TETR.IO 설정과 같은 단위(F = 1/60초)라 값을 그대로 옮겨 오면 됩니다.'),
        (Object.keys(HANDLING_INFO) as (keyof Handling)[]).map(handlingRow),
      ]),
      section('keys', '키 배치', 'CONTROLS', () => CONTROLS.map(keyRow)),
      section('rules', '규칙', 'GAMEPLAY', () => [
        selectRow('스핀 규칙', 'TETR.IO 대전 기본은 올 스핀(미니)', settings.rules.spinRule, [
          ['all-mini', '올 스핀 (T 외 블록은 미니)'],
          ['T-only', 'T-스핀만'],
        ], (v) => update({ ...settings, rules: { ...settings.rules, spinRule: v } })),
        selectRow('180도 회전', '', settings.rules.allow180 ? 'on' : 'off', [
          ['on', '켜기'],
          ['off', '끄기'],
        ], (v) => update({ ...settings, rules: { ...settings.rules, allow180: v === 'on' } })),
        selectRow('미리보기', '다음 블록 개수', settings.rules.previews, [1, 2, 3, 4, 5, 6].map((n) => [n, `${n}개`] as [number, string]), (v) =>
          update({ ...settings, rules: { ...settings.rules, previews: v } })),
      ]),
      section('display', '화면', 'VIDEO', () => [
        selectRow('고스트', '블록이 떨어질 자리 표시', settings.ghost ? 'on' : 'off', [
          ['on', '켜기'],
          ['off', '끄기'],
        ], (v) => update({ ...settings, ghost: v === 'on' })),
        selectRow('격자선', '', String(settings.grid), [
          ['0', '없음'],
          ['0.4', '옅게'],
          ['1', '진하게'],
        ], (v) => update({ ...settings, grid: Number(v) })),
      ]),
    );
    if (focusSec) list.querySelector<HTMLElement>(`.acc-head[data-sec="${focusSec}"]`)?.focus();
  }

  // ───── 키보드 ─────
  function onKey(e: KeyboardEvent) {
    if (listening) {
      e.preventDefault();
      e.stopPropagation();
      if (e.code === 'Escape') {
        listening = null;
        render();
        return;
      }
      const combo = keyCombo(e);
      const keys = { ...settings.keys };
      // 다른 동작에 같은 키가 있으면 옮긴다
      for (const c of CONTROLS) keys[c] = keys[c].filter((k) => k !== combo);
      keys[listening] = [...keys[listening], combo];
      listening = null;
      update({ ...settings, keys });
      return;
    }
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (e.code === 'Escape') {
      e.preventDefault();
      ctx.back();
    } else if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && tag !== 'INPUT' && tag !== 'SELECT') {
      // 막대 사이 이동
      const heads = [...list.querySelectorAll<HTMLElement>('.acc-head')];
      const i = heads.indexOf(document.activeElement as HTMLElement);
      if (i < 0 && document.activeElement !== document.body) return;
      e.preventDefault();
      const next = i < 0 ? 0 : Math.min(heads.length - 1, Math.max(0, i + (e.key === 'ArrowUp' ? -1 : 1)));
      heads[next]?.focus();
    }
  }

  return {
    el,
    mount() {
      render();
      window.addEventListener('keydown', onKey, true);
      list.querySelector<HTMLElement>('.acc-head')?.focus();
    },
    destroy() {
      window.removeEventListener('keydown', onKey, true);
    },
  };
}
