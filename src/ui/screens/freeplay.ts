import { newGame } from '../../core/game';
import { Runner } from '../../runtime/runner';
import { controlForKey, keyCombo, keyLabel, type Control, type Settings } from '../../settings';
import { h } from '../dom';
import { Fx } from '../fx';
import { popupFor } from '../labels';
import { Renderer, type Hud, type Popup } from '../renderer';
import type { Screen, ScreenContext } from './types';

function formatTime(ms: number): string {
  const total = ms / 1000;
  const m = Math.floor(total / 60);
  const s = total - m * 60;
  return `${m}:${s.toFixed(2).padStart(5, '0')}`;
}

export function freePlayScreen(ctx: ScreenContext): Screen {
  let settings: Settings = ctx.settings();
  const makeGame = () => newGame({ seed: (Math.random() * 2 ** 31) | 0, rules: settings.rules });
  const runner = new Runner({ handling: settings.handling, makeGame });
  const popups: Popup[] = [];
  const fx = new Fx();
  // 개발 서버에서만: 콘솔에서 판을 만들어 효과를 확인할 수 있게
  if (import.meta.env.DEV) (window as unknown as { __runner?: Runner }).__runner = runner;
  let flash: { color: string; at: number } | undefined;

  runner.on((e, _r, prev) => {
    if (e.type !== 'place') return;
    const now = performance.now();
    fx.onPlace(e.placement, prev, now);
    const p = popupFor(e.placement.clear, e.placement.type, now);
    if (p) popups.push(p);
    if (popups.length > 6) popups.shift();
  });

  // ───── 화면 ─────
  const canvas = h('canvas', { 'aria-label': '게임 판' });
  const renderer = new Renderer(canvas);
  const hints = h('div', { class: 'hints' });

  const btn = (label: string, c: Control) => {
    const b = h('button', { class: 'btn ghost', onclick: () => press(c) }, label, h('kbd', {}, ''));
    return b;
  };
  const undoBtn = btn('되돌리기', 'undo');
  const resetBtn = btn('다시 시작', 'reset');
  const toolbar = h('div', { class: 'toolbar' }, h('span', { class: 'mode-tag' }, '자유 연습'), undoBtn, resetBtn);
  const stage = h('div', { class: 'stage' }, canvas);
  const el = h('div', { class: 'play' }, stage, h('div', { class: 'play-foot' }, toolbar, hints));

  function renderHints() {
    const k = (c: Control) => settings.keys[c].slice(0, 2).map((key) => h('kbd', {}, keyLabel(key)));
    const item = (label: string, ...cs: Control[]) => h('span', {}, ...cs.flatMap(k), label);
    hints.replaceChildren(
      item('이동', 'left', 'right'),
      item('소프트', 'softDrop'),
      item('하드', 'hardDrop'),
      item('회전', 'rotateCCW', 'rotateCW', 'rotate180'),
      item('홀드', 'hold'),
    );
    undoBtn.querySelector('kbd')!.textContent = keyLabel(settings.keys.undo[0] ?? '');
    resetBtn.querySelector('kbd')!.textContent = keyLabel(settings.keys.reset[0] ?? '');
  }

  function fit() {
    const rect = stage.getBoundingClientRect();
    renderer.fit(Math.max(240, rect.width), Math.max(240, rect.height));
  }

  // ───── 입력 ─────
  function press(c: Control) {
    const now = performance.now();
    if (c === 'reset') {
      popups.length = 0;
      fx.clear();
    }
    if (c === 'undo') {
      if (!runner.canUndo()) {
        flash = { color: '#5b6178', at: now };
        return;
      }
      fx.clear();
    }
    runner.press(c, now);
  }

  const onKeyDown = (e: KeyboardEvent) => {
    if (ctx.modalOpen()) return;
    const c = controlForKey(settings.keys, keyCombo(e));
    if (!c) return;
    e.preventDefault();
    if (e.repeat) return;
    press(c);
  };
  const onKeyUp = (e: KeyboardEvent) => {
    const c = controlForKey(settings.keys, keyCombo(e)) ?? controlForKey(settings.keys, e.code);
    if (!c) return;
    e.preventDefault();
    runner.release(c, performance.now());
  };
  const onBlur = () => runner.releaseAll(performance.now());
  const resize = new ResizeObserver(() => fit());
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);

  function hud(now: number): Hud {
    const st = runner.state.stats;
    const sec = runner.elapsed(now) / 1000;
    return {
      time: formatTime(runner.elapsed(now)),
      pps: sec > 0 ? (st.pieces / sec).toFixed(2) : '0.00',
      apm: sec > 0 ? ((st.attack / sec) * 60).toFixed(1) : '0.0',
      pieces: st.pieces,
      lines: st.lines,
      attack: st.attack,
      kpp: st.pieces > 0 ? (runner.keyPresses / st.pieces).toFixed(2) : '0.00',
      b2b: runner.state.b2b,
      combo: runner.state.combo,
    };
  }

  // ───── 반복 ─────
  let raf = 0;
  const loop = () => {
    const now = performance.now();
    if (ctx.modalOpen()) runner.skipTime(now);
    else runner.update(now);
    renderer.draw({
      state: runner.state,
      ghost: settings.ghost,
      grid: settings.grid,
      popups,
      hud: hud(now),
      fx,
      flash,
      now,
    });
    undoBtn.disabled = !runner.canUndo();
    raf = requestAnimationFrame(loop);
  };

  return {
    el,
    mount() {
      renderHints();
      resize.observe(stage);
      fit();
      raf = requestAnimationFrame(loop);
    },
    settingsChanged(next: Settings) {
      const rulesChanged = JSON.stringify(next.rules) !== JSON.stringify(settings.rules);
      settings = next;
      runner.handling = next.handling;
      renderHints();
      if (rulesChanged) {
        popups.length = 0;
        fx.clear();
        runner.restart(performance.now());
      }
    },
    pause() {
      runner.releaseAll(performance.now());
    },
    destroy() {
      cancelAnimationFrame(raf);
      resize.disconnect();
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    },
  };
}
