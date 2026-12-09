import { pathText } from '../../analysis/puzzle';
import { addResult, loadRecords, saveRecords } from '../../levels/records';
import { TSPIN_LEVELS, tspinLevel, type TSpinLevel } from '../../levels/tspin';
import { ruleText, starsFor, TIER_NAMES, type LevelResult } from '../../levels/types';
import { goalName, TSpinSession, type TSpinJudgement } from '../../modes/tspin';
import { Runner } from '../../runtime/runner';
import { controlForKey, keyCombo, keyLabel, type Control, type Settings } from '../../settings';
import type { SpinKind } from '../../core/types';
import { h } from '../dom';
import { Fx } from '../fx';
import { Renderer, type Overlay, type Popup } from '../renderer';
import { PIECE_COLORS, UI } from '../theme';
import type { Screen, ScreenContext } from './types';

const COLOR = '#c0459a';
const OK_COLOR = '#5bb544';

export function tspinSlug(l: TSpinLevel): string {
  return l.no === 0 ? 'master' : String(l.no);
}

/** #tspin = 레벨 고르기, #tspin/<번호|master> = 그 레벨 */
export function tspinFromHash(hash: string): { level: TSpinLevel | null } | null {
  const m = /^#tspin(?:\/(.+))?$/.exec(hash);
  if (!m) return null;
  if (!m[1]) return { level: null };
  const level = tspinLevel(m[1] === 'master' ? 'tspin-master' : `tspin-${m[1]}`);
  return level ? { level } : { level: null };
}

const levelName = (l: TSpinLevel) => (l.no === 0 ? '마스터' : `레벨 ${l.no}`);
const tierName = (l: TSpinLevel) => (l.tier === 'master' ? 'MASTER' : TIER_NAMES[l.tier]);
const starText = (n: number, of = 3) => '★'.repeat(n) + '☆'.repeat(Math.max(0, of - n));
const pct = (v: number) => `${Math.round(v * 100)}%`;

function formatTime(ms: number): string {
  const total = Math.max(0, ms) / 1000;
  const m = Math.floor(total / 60);
  const s = total - m * 60;
  return `${m}:${s.toFixed(2).padStart(5, '0')}`;
}

function passText(l: TSpinLevel): string {
  const { count, timeLimitMs, failAt } = l.config;
  if (count === null) return '틀릴 때까지 계속';
  const parts = [`${count}판`];
  if (timeLimitMs) parts.push(`${timeLimitMs / 60000}분 안에`);
  if (failAt) parts.push(`실수 ${failAt}번이면 실패`);
  const rule = ruleText(l.stars[0]!);
  if (rule !== '끝까지') parts.push(rule);
  return parts.join(' · ');
}

// ───────────────────────── 레벨 고르기 ─────────────────────────

export function tspinLevelsScreen(): Screen {
  const records = loadRecords();
  const total = TSPIN_LEVELS.reduce((n, l) => n + (records[l.id]?.stars ?? 0), 0);
  const max = TSPIN_LEVELS.reduce((n, l) => n + l.stars.length, 0);
  const next = TSPIN_LEVELS.find((l) => l.no > 0 && (records[l.id]?.stars ?? 0) === 0);

  const back = () => (location.hash = '#c/training');
  const start = (l: TSpinLevel) => (location.hash = `#tspin/${tspinSlug(l)}`);

  const tile = (l: TSpinLevel) => {
    const r = records[l.id];
    const best =
      l.no === 0
        ? r?.bestCount
          ? `최고 ${r.bestCount}블록`
          : '기록 없음'
        : r?.bestAccuracy != null
          ? `최고 ${pct(r.bestAccuracy)} · ${r.bestPps!.toFixed(2)} PPS`
          : r?.plays
            ? `${r.plays}번 도전`
            : '기록 없음';
    return h(
      'button',
      {
        class: `level-tile${l === next ? ' next' : ''}${l.no === 0 ? ' master' : ''}${(r?.stars ?? 0) > 0 ? ' cleared' : ''}`,
        onclick: () => start(l),
      },
      h(
        'span',
        { class: 'level-top' },
        h('span', { class: 'level-tier' }, tierName(l)),
        l === next ? h('span', { class: 'level-next' }, '추천') : null,
        l.no === 0 ? null : h('span', { class: 'level-stars' }, starText(r?.stars ?? 0)),
      ),
      h('span', { class: 'level-no' }, l.no === 0 ? '∞' : String(l.no).padStart(2, '0')),
      h('span', { class: 'level-title' }, l.title),
      h('span', { class: 'level-desc' }, l.desc),
      h('span', { class: 'level-pass' }, l.no === 0 ? passText(l) : `★1  ${passText(l)}`),
      h('span', { class: 'level-best' }, best),
    );
  };

  const grid = h('nav', { class: 'levels-grid', 'aria-label': 'T-스핀 레벨' }, ...TSPIN_LEVELS.map(tile));
  const el = h(
    'div',
    { class: 'menu levels-page', style: `--c: ${COLOR}` },
    h(
      'div',
      { class: 'page-bar' },
      h('button', { class: 'btn ghost', onclick: back }, '← 수련', h('kbd', {}, 'Esc')),
      h('h1', { class: 'page-title' }, 'T-스핀', h('small', {}, 'T-SPIN')),
      h('span', { class: 'levels-total' }, `★ ${total} / ${max}`),
    ),
    h(
      'p',
      { class: 'note levels-note' },
      '판마다 목표 T-스핀을 해내세요. 목표가 아닌 줄 삭제, 다른 T-스핀, 남은 블록으로 목표를 못 만드는 자리는 실수로 세고 그 블록을 되돌립니다. ',
      '모든 판은 풀 수 있는지 미리 검사했습니다.',
    ),
    grid,
    h('p', { class: 'menu-keys' }, h('kbd', {}, '←'), h('kbd', {}, '→'), h('kbd', {}, '↑'), h('kbd', {}, '↓'), ' 고르기 ', h('kbd', {}, 'Enter'), ' 시작'),
  );

  function onKey(e: KeyboardEvent) {
    if (e.code === 'Escape' || e.code === 'Backspace') {
      e.preventDefault();
      back();
      return;
    }
    const tiles = [...grid.querySelectorAll<HTMLElement>('.level-tile')];
    const i = tiles.indexOf(document.activeElement as HTMLElement);
    const cols = Math.max(1, tiles.filter((t) => t.offsetTop === tiles[0]!.offsetTop).length);
    const move: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -cols, ArrowDown: cols };
    const d = move[e.key];
    if (d === undefined) return;
    e.preventDefault();
    const target = i < 0 ? 0 : Math.max(0, Math.min(tiles.length - 1, i + d));
    tiles[target]?.focus();
  }

  return {
    el,
    mount() {
      window.addEventListener('keydown', onKey);
      const focus = next ?? TSPIN_LEVELS[0]!;
      grid.querySelectorAll<HTMLElement>('.level-tile')[TSPIN_LEVELS.indexOf(focus)]?.focus();
    },
    destroy() {
      window.removeEventListener('keydown', onKey);
    },
  };
}

// ───────────────────────── 플레이 ─────────────────────────

/** 실제로 한 것의 이름 */
function didName(spin: SpinKind, lines: number): string {
  if (spin === 'none') return `${lines}줄 삭제`;
  return goalName({ kind: spin, lines });
}

export function tspinPlayScreen(ctx: ScreenContext, level: TSpinLevel): Screen {
  const settings: Settings = ctx.settings();
  // 홀드는 판마다 정한다 (엔진은 켜 두고, 홀드 없는 판에서는 키를 막음)
  const rules = { ...settings.rules, holdEnabled: true };
  const session = new TSpinSession(level.config, (Math.random() * 2 ** 31) | 0, rules);
  const runner = new Runner({ handling: settings.handling, makeGame: () => session.game(rules) });
  const popups: Popup[] = [];
  const fx = new Fx();
  if (import.meta.env.DEV) Object.assign(window, { __runner: runner, __tspin: session });
  let finishedAt: number | null = null;
  let flash: { color: string; at: number } | undefined;
  const { config } = level;

  const idx = TSPIN_LEVELS.indexOf(level);
  const nextLevel = TSPIN_LEVELS[idx + 1];

  runner.on((e, run, prev) => {
    if (e.type !== 'place' || finishedAt !== null) return;
    const now = performance.now();
    const s = run.state;
    const { type, clear } = e.placement;
    const rest = s.active ? [s.active.type, ...s.queue] : [];
    const goal = session.goal;
    const j = session.judge(type, clear.spin, clear.lines, { board: s.board, rest, hold: s.hold });
    if (!j.ok) {
      if (!session.done) run.undo(now);
      showMistake(j, goal ? goalName(goal) : '', didName(type === 'T' ? clear.spin : 'none', clear.lines), now);
      if (session.done) finish(now);
      return;
    }
    fx.onPlace(e.placement, prev, now);
    if (j.goalHit) {
      popups.push({ lines: [{ text: `✔ ${didName(clear.spin, clear.lines)}`, color: OK_COLOR, size: 0.72 }], at: now });
      if (popups.length > 4) popups.shift();
    }
    if (j.finished) return finish(now);
    if (j.solved) {
      runner.replaceState(session.game(rules), now);
      say(h('b', { style: `color: ${OK_COLOR}` }, '✔'), ` ${session.solvedCount}판 풀었음 · `, intro());
    } else if (j.goalHit) say(h('b', { style: `color: ${OK_COLOR}` }, '✔'), ' 이어서 ', intro());
  });

  const REASON: Record<NonNullable<TSpinJudgement['reason']>, string> = {
    'wrong-clear': '목표가 아닌 줄 삭제',
    'wrong-spin': '다른 T-스핀',
    'dead-end': '막힌 자리',
  };

  function showMistake(j: TSpinJudgement, want: string, did: string, now: number) {
    const title = `✖ ${REASON[j.reason!]}`;
    popups.push({ lines: [{ text: title, color: UI.danger, size: 0.72 }], at: now });
    if (popups.length > 4) popups.shift();
    flash = { color: UI.danger, at: now };
    const detail =
      j.reason === 'dead-end'
        ? '이렇게 두면 남은 블록으로 목표를 만들 수 없어요'
        : config.hideGoal
          ? `${did} — 이 판에서 할 수 있는 다른 T-스핀이 있어요`
          : `${did} — 목표는 ${want}`;
    say(h('b', { style: `color: ${UI.danger}` }, '✖'), ` ${detail}`, session.done ? '' : ' · 같은 블록으로 다시');
  }

  function intro(): string {
    const goal = session.goal;
    const target = config.hideGoal ? '알맞은 T-스핀을 찾아서' : goal ? `목표: ${goalName(goal)}` : '';
    const parts = [target];
    const left = session.current.goals.length - session.goalIndex;
    if (left > 1) parts.push(`(T-스핀 ${left}번)`);
    if (session.current.puzzle.hold) parts.push('· 홀드 가능');
    if (session.current.mirror) parts.push('· 거울');
    if (config.hint) {
      const t = session.solution.find((st) => st.type === 'T');
      if (t) parts.push(`· 입력 힌트: ${pathText(t.placement.path)} (↓ = 바닥까지 소프트 드롭, 끝에 하드 드롭)`);
    }
    return parts.join(' ');
  }

  function say(...parts: (Node | string)[]) {
    lastLine.replaceChildren(...parts);
  }

  // ───── 화면 ─────
  const canvas = h('canvas', { 'aria-label': '게임 판' });
  const renderer = new Renderer(canvas);
  const hints = h('div', { class: 'hints' });
  const lastLine = h('div', { class: 'finesse-last' }, intro());
  const resultBox = h('div', { class: 'result', hidden: true });
  const stage = h('div', { class: 'stage' }, canvas, resultBox);
  const toList = () => (location.hash = '#tspin');
  const restart = () => {
    if (location.hash === `#tspin/${tspinSlug(level)}`) ctx.reload();
    else location.hash = `#tspin/${tspinSlug(level)}`;
  };
  const toolbar = h(
    'div',
    { class: 'toolbar' },
    h('span', { class: 'mode-tag', style: `background: ${COLOR}; color: #fff` }, `T-스핀 ${levelName(level)}`),
    h('span', { class: 'toolbar-title' }, level.title),
    h('button', { class: 'btn ghost', onclick: () => restart() }, '다시', h('kbd', {}, keyLabel(settings.keys.reset[0] ?? ''))),
    h('button', { class: 'btn ghost', onclick: () => toList() }, '레벨 목록', h('kbd', {}, 'Esc')),
  );
  const el = h('div', { class: 'play' }, stage, h('div', { class: 'play-foot' }, toolbar, lastLine, hints));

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
  }

  function fit() {
    const rect = stage.getBoundingClientRect();
    renderer.fit(Math.max(240, rect.width), Math.max(240, rect.height));
  }

  // ───── 끝 ─────
  function finish(now: number) {
    finishedAt = now;
    const timeMs = runner.elapsed(now);
    const result = session.result(timeMs);
    // 실패하면 별 없음 (마스터는 기록만)
    const stars = result.completed ? starsFor(result, level.stars) : 0;
    const { records, improved } = addResult(loadRecords(), level.id, result, stars, Date.now());
    saveRecords(records);
    showResult(result, stars, improved, records[level.id]!.bestCount);
  }

  function showResult(r: LevelResult, stars: number, improved: string[], bestCount: number) {
    const master = level.no === 0;
    const passed = master || stars > 0;
    const title = master ? `${session.solvedCount}판` : session.failed ? '실패' : passed ? '통과' : '아쉬움';
    const stat = (k: string, v: string, up = false) => h('div', { class: `result-stat${up ? ' up' : ''}` }, h('small', {}, k), h('b', {}, v));
    const goNext = passed && nextLevel && !master;
    resultBox.replaceChildren(
      h('div', { class: 'result-head' }, h('span', {}, `T-스핀 ${levelName(level)}`), h('b', { class: passed ? 'ok' : 'bad' }, title)),
      master ? h('div', { class: 'result-stars' }, `최고 ${bestCount}블록`) : h('div', { class: 'result-stars' }, starText(stars)),
      h(
        'div',
        { class: 'result-grid' },
        stat('푼 판', String(session.solvedCount)),
        stat('정확도', pct(r.accuracy), improved.includes('accuracy')),
        stat('PPS', r.pps.toFixed(2), improved.includes('pps')),
        stat('시간', formatTime(r.timeMs)),
        stat('실수', String(r.mistakes)),
      ),
      master
        ? ''
        : h(
            'ul',
            { class: 'result-rules' },
            h('li', { class: r.completed ? 'got' : '' }, passText(level)),
            ...level.stars.map((rule, i) => h('li', { class: i < stars ? 'got' : '' }, `${'★'.repeat(i + 1)} ${ruleText(rule) || '끝까지'}`)),
          ),
      h(
        'div',
        { class: 'result-actions' },
        goNext
          ? h('button', { class: 'btn primary', onclick: () => (location.hash = `#tspin/${tspinSlug(nextLevel)}`) }, `다음: ${levelName(nextLevel)}`, h('kbd', {}, 'Enter'))
          : h('button', { class: 'btn primary', onclick: restart }, '다시', h('kbd', {}, 'Enter')),
        goNext ? h('button', { class: 'btn', onclick: restart }, '다시', h('kbd', {}, keyLabel(settings.keys.reset[0] ?? ''))) : null,
        h('button', { class: 'btn', onclick: toList }, '레벨 목록', h('kbd', {}, 'Esc')),
      ),
    );
    resultBox.hidden = false;
    resultBox.querySelector<HTMLElement>('.btn.primary')?.focus();
  }

  // ───── 입력 ─────
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.code === 'Escape') {
      e.preventDefault();
      toList();
      return;
    }
    if (finishedAt !== null) {
      if (e.code === 'Enter' || e.code === 'NumpadEnter') {
        e.preventDefault();
        resultBox.querySelector<HTMLElement>('.btn.primary')?.click();
      } else if (controlForKey(settings.keys, keyCombo(e)) === 'reset') {
        e.preventDefault();
        restart();
      }
      return;
    }
    const c = controlForKey(settings.keys, keyCombo(e));
    if (!c) return;
    e.preventDefault();
    if (e.repeat) return;
    if (c === 'reset') return restart();
    // 되돌리기는 막는다 (틀린 블록은 저절로 되돌아가고, 맞은 블록을 되돌리면 판정이 어긋남)
    if (c === 'undo') return;
    if (c === 'hold' && !session.current.puzzle.hold) return;
    runner.press(c, performance.now());
  };
  const onKeyUp = (e: KeyboardEvent) => {
    const c = controlForKey(settings.keys, keyCombo(e)) ?? controlForKey(settings.keys, e.code);
    if (!c) return;
    e.preventDefault();
    runner.release(c, performance.now());
  };
  const onBlur = () => runner.releaseAll(performance.now());
  const resize = new ResizeObserver(() => fit());

  // ───── 반복 ─────
  let raf = 0;
  const loop = () => {
    const now = performance.now();
    if (finishedAt === null) {
      runner.update(now);
      if (config.timeLimitMs && runner.elapsed(now) >= config.timeLimitMs && finishedAt === null) {
        session.timeUp();
        say(h('b', { style: `color: ${UI.danger}` }, '✖'), ' 시간 초과');
        finish(now);
      }
    }
    const elapsed = finishedAt !== null ? runner.elapsed(finishedAt) : runner.elapsed(now);
    const sec = elapsed / 1000;
    const overlays: Overlay[] = [];
    if (config.hint && finishedAt === null && session.goalIndex === 0 && runner.state.active?.type === 'T') {
      overlays.push({ cells: session.current.tCells, color: PIECE_COLORS.T, style: 'outline' });
    }
    const correct = session.pieces - session.mistakes;
    const goal = session.goal;
    renderer.draw({
      state: runner.state,
      ghost: settings.ghost,
      grid: settings.grid,
      overlays,
      popups,
      hud: {
        time: config.timeLimitMs ? formatTime(config.timeLimitMs - elapsed) : formatTime(elapsed),
        pps: sec > 0 ? (correct / sec).toFixed(2) : '0.00',
        apm: '',
        right: ['정확도', session.pieces ? pct(correct / session.pieces) : '—'],
        pieces: session.pieces,
        lines: 0,
        attack: 0,
        kpp: '',
        b2b: -1,
        combo: -1,
        rows: [
          ['목표', config.hideGoal ? '?' : goal ? goalName(goal) : '—'],
          ['푼 판', config.count === null ? String(session.solvedCount) : `${session.solvedCount}/${config.count}`],
          ['실수', config.failAt ? `${session.mistakes}/${config.failAt}` : String(session.mistakes)],
        ],
      },
      fx,
      flash,
      now,
    });
    raf = requestAnimationFrame(loop);
  };

  return {
    el,
    mount() {
      renderHints();
      resize.observe(stage);
      fit();
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
      window.addEventListener('blur', onBlur);
      raf = requestAnimationFrame(loop);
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
