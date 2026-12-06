import { newGame } from '../../core/game';
import { Runner } from '../../runtime/runner';
import { controlForKey, keyCombo, keyLabel, type Control, type Settings } from '../../settings';
import { h } from '../dom';
import { popupFor } from '../labels';
import { Renderer, type Popup } from '../renderer';
import type { ScreenContext, Screen } from './types';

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
  let flash: { color: string; at: number } | undefined;

  runner.on((e) => {
    if (e.type !== 'place') return;
    const p = popupFor(e.placement.clear, e.placement.type, performance.now());
    if (p) popups.push(p);
    if (popups.length > 6) popups.shift();
  });

  // ───── 화면 ─────
  const canvas = h('canvas', { 'aria-label': '게임 판' });
  const renderer = new Renderer(canvas);
  const hints = h('div', { class: 'hints' });

  const stat = (k: string, wide = false) => {
    const v = h('div', { class: 'v' }, '0');
    return { el: h('div', { class: `stat${wide ? ' wide' : ''}` }, h('div', { class: 'k' }, k), v), v };
  };
  const S = {
    time: stat('시간', true),
    pieces: stat('블록'),
    pps: stat('PPS'),
    lines: stat('줄'),
    attack: stat('공격'),
    apm: stat('APM'),
    kpp: stat('KPP'),
    b2b: stat('B2B'),
    combo: stat('최대 콤보'),
  };

  const undoBtn = h('button', { class: 'btn', onclick: () => press('undo') }, '되돌리기', h('small', {}, ''));
  const resetBtn = h('button', { class: 'btn', onclick: () => press('reset') }, '다시 시작', h('small', {}, ''));

  const side = h(
    'aside',
    { class: 'side' },
    h('div', { class: 'card' }, h('h4', {}, '자유 연습'), h('div', { class: 'stats' }, Object.values(S).map((s) => s.el))),
    h('div', { class: 'card actions' }, undoBtn, resetBtn),
  );
  const stage = h('div', { class: 'stage' }, canvas, hints);
  const el = h('div', { class: 'play' }, stage, side);

  function renderHints() {
    const k = (c: Control) => settings.keys[c].slice(0, 2).map((key) => h('kbd', {}, keyLabel(key)));
    const item = (label: string, ...cs: Control[]) => h('span', {}, ...cs.flatMap(k), label);
    hints.replaceChildren(
      item('이동', 'left', 'right'),
      item('소프트', 'softDrop'),
      item('하드', 'hardDrop'),
      item('회전', 'rotateCCW', 'rotateCW', 'rotate180'),
      item('홀드', 'hold'),
      item('되돌리기', 'undo'),
      item('다시', 'reset'),
    );
    undoBtn.querySelector('small')!.textContent = keyLabel(settings.keys.undo[0] ?? '');
    resetBtn.querySelector('small')!.textContent = keyLabel(settings.keys.reset[0] ?? '');
  }

  function fit() {
    const rect = stage.getBoundingClientRect();
    renderer.fit(Math.max(200, rect.width), Math.max(200, window.innerHeight - rect.top - 70));
  }

  // ───── 입력 ─────
  function press(c: Control) {
    const now = performance.now();
    if (c === 'reset') popups.length = 0;
    if (c === 'undo' && !runner.canUndo()) {
      flash = { color: '#5d6475', at: now };
      return;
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
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  window.addEventListener('resize', fit);

  // ───── 반복 ─────
  let raf = 0;
  let lastStats = 0;
  const loop = () => {
    const now = performance.now();
    if (ctx.modalOpen()) runner.skipTime(now);
    else runner.update(now);
    renderer.draw({
      state: runner.state,
      ghost: settings.ghost,
      grid: settings.grid,
      popups,
      flash,
      now,
    });
    if (now - lastStats > 50) {
      lastStats = now;
      const st = runner.state.stats;
      const sec = runner.elapsed(now) / 1000;
      S.time.v.textContent = formatTime(runner.elapsed(now));
      S.pieces.v.textContent = String(st.pieces);
      S.pps.v.textContent = sec > 0 ? (st.pieces / sec).toFixed(2) : '0.00';
      S.lines.v.textContent = String(st.lines);
      S.attack.v.textContent = String(st.attack);
      S.apm.v.textContent = sec > 0 ? ((st.attack / sec) * 60).toFixed(1) : '0.0';
      S.kpp.v.textContent = st.pieces > 0 ? (runner.keyPresses / st.pieces).toFixed(2) : '0.00';
      S.b2b.v.textContent = runner.state.b2b > 0 ? `×${runner.state.b2b}` : '-';
      S.combo.v.textContent = String(Math.max(0, runner.maxCombo));
      undoBtn.disabled = !runner.canUndo();
    }
    raf = requestAnimationFrame(loop);
  };

  return {
    el,
    mount() {
      renderHints();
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
        runner.restart(performance.now());
      }
    },
    pause() {
      runner.releaseAll(performance.now());
    },
    destroy() {
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('resize', fit);
    },
  };
}
