import { finesseText } from '../../analysis/finesse';
import { FINESSE_LEVELS, finesseLevel, type FinesseLevel } from '../../levels/finesse';
import { addResult, loadRecords, saveRecords } from '../../levels/records';
import { ruleText, starsFor, TIER_NAMES, type LevelResult } from '../../levels/types';
import { FinesseSession, type FinesseJudgement } from '../../modes/finesse';
import { Runner } from '../../runtime/runner';
import { controlForKey, keyCombo, keyLabel, type Control, type Settings } from '../../settings';
import { h } from '../dom';
import { Fx } from '../fx';
import { Renderer, type Popup } from '../renderer';
import { PIECE_COLORS, UI } from '../theme';
import type { Screen, ScreenContext } from './types';

const COLOR = '#9c4fd0';
const OK_COLOR = '#5bb544';

/** 주소 조각: 레벨 번호 또는 master */
export function levelSlug(l: FinesseLevel): string {
  return l.no === 0 ? 'master' : String(l.no);
}

export function levelFromSlug(slug: string | null): FinesseLevel | undefined {
  if (!slug) return undefined;
  return finesseLevel(slug === 'master' ? 'finesse-master' : `finesse-${slug}`);
}

const levelName = (l: FinesseLevel) => (l.no === 0 ? '마스터' : `레벨 ${l.no}`);
const tierName = (l: FinesseLevel) => (l.tier === 'master' ? 'MASTER' : TIER_NAMES[l.tier]);
const starText = (n: number, of = 3) => '★'.repeat(n) + '☆'.repeat(Math.max(0, of - n));
const pct = (v: number) => `${Math.round(v * 100)}%`;

function formatTime(ms: number): string {
  const total = ms / 1000;
  const m = Math.floor(total / 60);
  const s = total - m * 60;
  return `${m}:${s.toFixed(2).padStart(5, '0')}`;
}

/** ★1 조건 한 줄 (개수 포함) */
function passText(l: FinesseLevel): string {
  const { count } = l.config;
  if (l.no === 0) return '틀릴 때까지 계속';
  return `${count}개 · ${ruleText(l.stars[0]!)}`;
}

// ───────────────────────── 레벨 고르기 ─────────────────────────

export function finesseLevelsScreen(ctx: ScreenContext): Screen {
  const records = loadRecords();
  const settings = ctx.settings();
  const total = FINESSE_LEVELS.reduce((n, l) => n + (records[l.id]?.stars ?? 0), 0);
  const max = FINESSE_LEVELS.reduce((n, l) => n + l.stars.length, 0);
  // 추천: ★1을 아직 못 받은 첫 레벨
  const next = FINESSE_LEVELS.find((l) => l.no > 0 && (records[l.id]?.stars ?? 0) === 0);

  const back = () => (location.hash = '#c/training');
  const start = (l: FinesseLevel) => (location.hash = `#finesse/${levelSlug(l)}`);

  const tile = (l: FinesseLevel) => {
    const r = records[l.id];
    const best =
      l.no === 0
        ? r?.bestCount
          ? `최고 ${r.bestCount}개`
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

  const grid = h('nav', { class: 'levels-grid', 'aria-label': '파이네스 레벨' }, ...FINESSE_LEVELS.map(tile));
  const el = h(
    'div',
    { class: 'menu levels-page', style: `--c: ${COLOR}` },
    h(
      'div',
      { class: 'page-bar' },
      h('button', { class: 'btn ghost', onclick: back }, '← 수련', h('kbd', {}, 'Esc')),
      h('h1', { class: 'page-title' }, '파이네스', h('small', {}, 'FINESSE')),
      h('span', { class: 'levels-total' }, `★ ${total} / ${max}`),
    ),
    h(
      'p',
      { class: 'note levels-note' },
      '보라색 점선 자리에 가장 적은 입력으로 놓으세요. 하드 드롭은 세지 않고, 끝까지 누르고 있기(DAS)는 한 번으로 셉니다. ',
      `180도 회전: ${settings.rules.allow180 ? '켬' : '끔'} (설정에서 바꿈, 레벨 6은 항상 켬)`,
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
    // 한 줄에 몇 개인지: 첫 줄과 같은 높이에 있는 타일 수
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
      const focus = next ?? FINESSE_LEVELS[0]!;
      grid.querySelectorAll<HTMLElement>('.level-tile')[FINESSE_LEVELS.indexOf(focus)]?.focus();
    },
    destroy() {
      window.removeEventListener('keydown', onKey);
    },
  };
}

// ───────────────────────── 플레이 ─────────────────────────

export function finessePlayScreen(ctx: ScreenContext, level: FinesseLevel): Screen {
  const settings: Settings = ctx.settings();
  const session = new FinesseSession(level, (Math.random() * 2 ** 31) | 0, settings.rules.allow180);
  const runner = new Runner({ handling: settings.handling, makeGame: () => session.game(settings.rules) });
  const popups: Popup[] = [];
  const fx = new Fx();
  // 개발 서버에서만: 콘솔에서 목표·판정을 볼 수 있게
  if (import.meta.env.DEV) Object.assign(window, { __runner: runner, __finesse: session });
  let taskAt = performance.now();
  let finishedAt: number | null = null;
  let flash: { color: string; at: number } | undefined;

  const idx = FINESSE_LEVELS.indexOf(level);
  const nextLevel = FINESSE_LEVELS[idx + 1];

  runner.on((e, run, prev) => {
    if (e.type !== 'place' || session.done) return;
    const now = performance.now();
    fx.onPlace(e.placement, prev, now);
    const j = session.judge(e.placement.cells, run.placedInputs);
    showJudgement(j, now);
    if (session.done) finish(now);
    else {
      runner.replaceState(session.game(settings.rules), now);
      taskAt = now;
    }
  });

  function showJudgement(j: FinesseJudgement, now: number) {
    const best = `최소 ${j.optimal.length}번  ${finesseText(j.optimal)}`;
    const lines: Popup['lines'] = j.ok
      ? [{ text: '✔ 정확', color: OK_COLOR, size: 0.72 }]
      : [
          { text: j.onTarget ? `✖ 입력 ${j.inputs}번` : '✖ 다른 자리', color: UI.danger, size: 0.72 },
          { text: best, color: UI.text, size: 0.5 },
        ];
    popups.push({ lines, at: now });
    if (popups.length > 4) popups.shift();
    if (!j.ok) flash = { color: UI.danger, at: now };
    lastLine.replaceChildren(
      h('b', { style: `color: ${j.ok ? OK_COLOR : UI.danger}` }, j.ok ? '✔' : '✖'),
      j.onTarget ? ` 입력 ${j.inputs}번 · ` : ' 다른 자리에 놓음 · ',
      `최소 ${j.optimal.length}번 `,
      h('span', { class: 'finesse-path' }, finesseText(j.optimal)),
      !j.ok && level.config.retry ? ' — 같은 자리를 다시' : '',
    );
  }

  // ───── 화면 ─────
  const canvas = h('canvas', { 'aria-label': '게임 판' });
  const renderer = new Renderer(canvas);
  const hints = h('div', { class: 'hints' });
  const lastLine = h('div', { class: 'finesse-last' }, '목표 자리(점선)에 최소 입력으로 놓으세요');
  const resultBox = h('div', { class: 'result', hidden: true });
  const stage = h('div', { class: 'stage' }, canvas, resultBox);
  const restartBtn = h('button', { class: 'btn ghost', onclick: () => restart() }, '다시', h('kbd', {}, keyLabel(settings.keys.reset[0] ?? '')));
  const listBtn = h('button', { class: 'btn ghost', onclick: () => toList() }, '레벨 목록', h('kbd', {}, 'Esc'));
  const toolbar = h(
    'div',
    { class: 'toolbar' },
    h('span', { class: 'mode-tag', style: `background: ${COLOR}; color: #fff` }, `파이네스 ${levelName(level)}`),
    h('span', { class: 'toolbar-title' }, level.title),
    restartBtn,
    listBtn,
  );
  const el = h('div', { class: 'play' }, stage, h('div', { class: 'play-foot' }, toolbar, lastLine, hints));

  function renderHints() {
    const k = (c: Control) => settings.keys[c].slice(0, 2).map((key) => h('kbd', {}, keyLabel(key)));
    const item = (label: string, ...cs: Control[]) => h('span', {}, ...cs.flatMap(k), label);
    hints.replaceChildren(item('이동', 'left', 'right'), item('하드', 'hardDrop'), item('회전', 'rotateCCW', 'rotateCW', 'rotate180'));
  }

  function fit() {
    const rect = stage.getBoundingClientRect();
    renderer.fit(Math.max(240, rect.width), Math.max(240, rect.height));
  }

  const toList = () => (location.hash = '#finesse');
  const restart = () => {
    // 새 시드로 같은 레벨을 처음부터 (화면을 다시 만든다)
    if (location.hash === `#finesse/${levelSlug(level)}`) ctx.reload();
    else location.hash = `#finesse/${levelSlug(level)}`;
  };

  // ───── 끝 ─────
  function finish(now: number) {
    finishedAt = now;
    const timeMs = runner.elapsed(now);
    const result = session.result(timeMs);
    const stars = starsFor(result, level.stars);
    const { records, improved } = addResult(loadRecords(), level.id, result, stars, Date.now());
    saveRecords(records);
    showResult(result, stars, improved, records[level.id]!.bestCount);
  }

  function showResult(r: LevelResult, stars: number, improved: string[], bestCount: number) {
    const master = level.no === 0;
    const passed = master || stars > 0;
    const title = master ? `${r.correct}개` : session.failed ? '실패' : passed ? '통과' : '아쉬움';
    const stat = (k: string, v: string, up = false) => h('div', { class: `result-stat${up ? ' up' : ''}` }, h('small', {}, k), h('b', {}, v));
    const goNext = passed && nextLevel && !master;
    resultBox.replaceChildren(
      h('div', { class: 'result-head' }, h('span', {}, `파이네스 ${levelName(level)}`), h('b', { class: passed ? 'ok' : 'bad' }, title)),
      master ? h('div', { class: 'result-stars' }, `최고 ${bestCount}개`) : h('div', { class: 'result-stars' }, starText(stars)),
      h(
        'div',
        { class: 'result-grid' },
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
            ...level.stars.map((rule, i) => h('li', { class: i < stars ? 'got' : '' }, `${'★'.repeat(i + 1)} ${ruleText(rule)}`)),
          ),
      h(
        'div',
        { class: 'result-actions' },
        goNext
          ? h('button', { class: 'btn primary', onclick: () => (location.hash = `#finesse/${levelSlug(nextLevel)}`) }, `다음: ${levelName(nextLevel)}`, h('kbd', {}, 'Enter'))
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
    if (c === 'undo' || c === 'hold') return;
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
    if (finishedAt === null) runner.update(now);
    const elapsed = finishedAt !== null ? runner.elapsed(finishedAt) : runner.elapsed(now);
    const sec = elapsed / 1000;
    const { target } = session.task;
    const peek = level.config.peekMs;
    const showTarget = finishedAt === null && (peek === undefined || now - taskAt < peek);
    const count = session.count;
    renderer.draw({
      state: runner.state,
      ghost: settings.ghost,
      grid: settings.grid,
      overlays: showTarget ? [{ cells: target.cells, color: PIECE_COLORS[target.type], style: 'outline' }] : [],
      popups,
      hud: {
        time: formatTime(elapsed),
        pps: sec > 0 ? (session.pieces / sec).toFixed(2) : '0.00',
        apm: '',
        right: ['정확도', session.pieces ? pct(session.correct / session.pieces) : '—'],
        pieces: session.pieces,
        lines: 0,
        attack: 0,
        kpp: '',
        b2b: -1,
        combo: -1,
        rows: [
          ['진행', count === null ? String(session.pieces) : `${session.pieces}/${count}`],
          ['정확', String(session.correct)],
          ['실수', level.config.failAt && count !== null ? `${session.mistakes}/${level.config.failAt}` : String(session.mistakes)],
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
      taskAt = performance.now();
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
