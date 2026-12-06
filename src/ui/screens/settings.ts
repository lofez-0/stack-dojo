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

const HANDLING_INFO: Record<keyof Handling, [name: string, help: string, unit: string]> = {
  das: ['DAS', '누르고 있으면 자동 반복이 시작되기까지', 'F'],
  arr: ['ARR', '자동 반복 간격 (0 = 벽까지 즉시)', 'F'],
  sdf: ['SDF', '소프트 드롭 속도 배수 (41 = 즉시)', '×'],
  dcd: ['DCD', '회전·새 블록 뒤 자동 반복을 멈추는 시간', 'F'],
};

/**
 * 설정 창. 바뀔 때마다 onChange로 새 설정을 넘긴다 (저장은 부르는 쪽에서).
 * 닫으면 onClose.
 */
export function openSettings(initial: Settings, onChange: (s: Settings) => void, onClose: () => void): () => void {
  let settings = structuredClone(initial);
  let listening: Control | null = null;

  /** rerender=false면 다시 그리지 않는다 (슬라이더를 끄는 중에 다시 그리면 드래그가 끊긴다) */
  const update = (next: Settings, rerender = true) => {
    settings = next;
    onChange(structuredClone(settings));
    if (rerender) render();
  };

  const body = h('div');
  const modal = h('div', { class: 'modal', role: 'dialog', 'aria-label': '설정' });
  const back = h('div', { class: 'modal-back' }, modal);

  const close = () => {
    window.removeEventListener('keydown', onKey, true);
    back.remove();
    onClose();
  };

  back.addEventListener('mousedown', (e) => {
    if (e.target === back) close();
  });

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
    if (e.code === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      close();
    }
  }
  window.addEventListener('keydown', onKey, true);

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
        h('button', {
          'aria-label': `${keyLabel(k)} 지우기`,
          onclick: () => update({ ...settings, keys: { ...settings.keys, [control]: settings.keys[control].filter((x) => x !== k) } }),
        }, '×'),
      ),
    );
    if (listening === control) chips.push(h('span', { class: 'chip listening' }, '키를 누르세요… (Esc 취소)'));
    return h(
      'div',
      { class: 'row keys' },
      h('label', {}, CONTROL_LABELS[control]),
      h('div', { class: 'chips' }, chips),
      h('button', {
        class: 'btn',
        onclick: () => {
          listening = control;
          render();
        },
      }, '+ 키 추가'),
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

  function render() {
    body.replaceChildren(
      h(
        'section',
        {},
        h('h3', {}, '핸들링'),
        h('p', { class: 'note' }, 'TETR.IO 설정과 같은 단위(F = 1/60초)라 값을 그대로 옮겨 오면 됩니다.'),
        (Object.keys(HANDLING_INFO) as (keyof Handling)[]).map(handlingRow),
      ),
      h('section', {}, h('h3', {}, '키 배치'), CONTROLS.map(keyRow)),
      h(
        'section',
        {},
        h('h3', {}, '규칙'),
        h('p', { class: 'note' }, '규칙을 바꾸면 게임을 새로 시작합니다.'),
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
      ),
      h(
        'section',
        {},
        h('h3', {}, '화면'),
        selectRow('고스트', '블록이 떨어질 자리 표시', settings.ghost ? 'on' : 'off', [
          ['on', '켜기'],
          ['off', '끄기'],
        ], (v) => update({ ...settings, ghost: v === 'on' })),
        selectRow('격자선', '', String(settings.grid), [
          ['0', '없음'],
          ['0.4', '옅게'],
          ['1', '진하게'],
        ], (v) => update({ ...settings, grid: Number(v) })),
      ),
    );
  }

  modal.append(
    h('div', { class: 'modal-head' }, h('h2', {}, '설정'), h('button', { class: 'btn', onclick: close }, '닫기 (Esc)')),
    body,
    h(
      'div',
      { class: 'modal-foot' },
      h('button', { class: 'btn', onclick: () => update(structuredClone(DEFAULT_SETTINGS)) }, '기본값으로 되돌리기'),
      h('button', { class: 'btn primary', onclick: close }, '완료'),
    ),
  );
  render();
  document.body.append(back);
  return close;
}
