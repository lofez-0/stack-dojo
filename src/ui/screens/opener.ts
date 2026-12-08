import { OPENERS, type Opener } from '../../data/openers';
import { OPENER_LEVELS, openerLevel, openerLevelRecordId, type OpenerLevel } from '../../levels/openers';
import { addResult, loadRecords, saveRecords, type Records } from '../../levels/records';
import { ruleText, starsFor, TIER_NAMES, type LevelResult, type StarRule } from '../../levels/types';
import { OPENER_STAGES, OpenerSession, STAGE_NAMES, type OpenerJudgement, type OpenerOrder, type OpenerStage } from '../../modes/opener';
import { Runner } from '../../runtime/runner';
import { controlForKey, keyCombo, keyLabel, type Control, type Settings } from '../../settings';
import { h } from '../dom';
import { Fx } from '../fx';
import { Renderer, type Overlay, type Popup } from '../renderer';
import { PIECE_COLORS, UI } from '../theme';
import type { Screen, ScreenContext } from './types';

const COLOR = '#e07c2b';
const OK_COLOR = '#5bb544';
/** 숨김 단계에서 틀렸을 때 목표를 잠깐 보여 주는 시간 */
const PEEK_MS = 1200;

/** 오프너 하나 연습의 별 기준: 끝까지 → 실수 없이 → 실수 없이 빠르게 */
export const OPENER_STARS: StarRule[] = [{}, { maxMistakes: 0 }, { maxMistakes: 0, pps: 1.5 }];

/** 기록 키: 오프너·단계마다 따로 */
export const openerRecordId = (id: string, stage: OpenerStage) => `opener:${id}:${stage}`;

const parseStage = (s: string | undefined): OpenerStage | null => (OPENER_STAGES.includes(s as OpenerStage) ? (s as OpenerStage) : null);

/** #opener/<id>[/<단계>] */
export function openerFromHash(hash: string): { opener: Opener; stage: OpenerStage | null } | null {
  const m = /^#opener\/([\w-]+)(?:\/(\w+))?$/.exec(hash);
  const opener = m && OPENERS.find((o) => o.id === m[1]);
  return opener ? { opener, stage: parseStage(m[2]) } : null;
}

/** #openers = 레벨 고르기, #openers/<번호>[/<단계>] = 그 레벨 (잠긴 레벨이면 고르기 화면) */
export function openerLevelFromHash(hash: string): { level: OpenerLevel | null; stage: OpenerStage | null } | null {
  const m = /^#openers(?:\/(\d+)(?:\/(\w+))?)?$/.exec(hash);
  if (!m) return null;
  const level = m[1] ? openerLevel(Number(m[1])) : undefined;
  if (!level || level.config.locked) return { level: null, stage: null };
  return { level, stage: parseStage(m[2]) };
}

/** ★1을 아직 못 받은 첫 단계 */
function firstOpenStage(records: Records, idFor: (s: OpenerStage) => string): OpenerStage {
  return OPENER_STAGES.find((s) => (records[idFor(s)]?.stars ?? 0) === 0) ?? 'hide';
}

// 오프너 하나 연습의 거울·순서 선택은 오프너가 바뀌어도 유지한다
const OPTS_KEY = 'stack-dojo:opener:v1';
interface OpenerOptions {
  mirror: boolean;
  order: OpenerOrder;
}
function loadOptions(): OpenerOptions {
  try {
    const raw = JSON.parse(localStorage.getItem(OPTS_KEY) ?? '{}') as Partial<OpenerOptions>;
    return { mirror: raw.mirror === true, order: raw.order === 'random' ? 'random' : 'fixed' };
  } catch {
    return { mirror: false, order: 'fixed' };
  }
}
function saveOptions(o: OpenerOptions) {
  try {
    localStorage.setItem(OPTS_KEY, JSON.stringify(o));
  } catch {
    // 저장 못 해도 이번 판은 그대로
  }
}

const starText = (n: number, of = 3) => '★'.repeat(n) + '☆'.repeat(Math.max(0, of - n));
const pct = (v: number) => `${Math.round(v * 100)}%`;

function formatTime(ms: number): string {
  const total = ms / 1000;
  const m = Math.floor(total / 60);
  const s = total - m * 60;
  return `${m}:${s.toFixed(2).padStart(5, '0')}`;
}

const REASON: Record<NonNullable<OpenerJudgement['reason']>, [string, string]> = {
  'wrong-place': ['✖ 다른 자리', '목표 모양과 다른 곳에 놓았습니다'],
  'dead-end': ['✖ 막다른 순서', '그 자리는 맞지만, 남은 블록으로는 끝까지 못 쌓습니다'],
  'wrong-slot': ['✖ 스핀 자리 아님', '마지막 블록은 스핀 자리에 넣어야 합니다'],
};

// ───────────────────────── 플레이 계획 ─────────────────────────

/** 한 번 플레이할 내용: 오프너 하나 연습이든 레벨이든 같은 화면으로 */
interface Plan {
  tag: string;
  title: string;
  sub?: string;
  /** 차례로 쌓을 판 */
  rounds: { opener: Opener; mirror: boolean }[];
  order: OpenerOrder;
  finish: boolean;
  stage: OpenerStage;
  /** 이번 플레이의 별 기준 (starsFor). 하나뿐이면 통과·실패만 */
  stars: StarRule[];
  recordId: string;
  hashFor(stage: OpenerStage): string;
  back: { label: string; hash: string };
  /** 숨김 단계까지 통과했을 때 갈 곳 */
  after?: { label: string; hash: string };
  /** 오프너 하나 연습에서만: 순서·거울 고르기 */
  options?: OpenerOptions;
}

export function openerPlayScreen(ctx: ScreenContext, opener: Opener, stageArg: OpenerStage | null): Screen {
  const opts = loadOptions();
  const idFor = (s: OpenerStage) => openerRecordId(opener.id, s);
  const stage = stageArg ?? firstOpenStage(loadRecords(), idFor);
  return playScreen(ctx, {
    tag: '빌드',
    title: opener.name,
    sub: opener.ko,
    rounds: [{ opener, mirror: opts.mirror }],
    order: opts.order,
    finish: true,
    stage,
    stars: OPENER_STARS,
    recordId: idFor(stage),
    hashFor: (s) => `#opener/${opener.id}/${s}`,
    back: { label: '목록', hash: '#c/builds' },
    options: opts,
  });
}

export function openerLevelPlayScreen(ctx: ScreenContext, level: OpenerLevel, stageArg: OpenerStage | null): Screen {
  const idFor = (s: OpenerStage) => openerLevelRecordId(level, s);
  const stage = stageArg ?? firstOpenStage(loadRecords(), idFor);
  const { config } = level;
  const rounds = config.openers.flatMap((id) => {
    const opener = OPENERS.find((o) => o.id === id)!;
    return config.mirror === 'both' ? [{ opener, mirror: false }, { opener, mirror: true }] : [{ opener, mirror: false }];
  });
  const next = OPENER_LEVELS[OPENER_LEVELS.indexOf(level) + 1];
  return playScreen(ctx, {
    tag: `오프너 ${level.no}`,
    title: level.title,
    rounds,
    order: config.order,
    finish: config.finish,
    stage,
    stars: [level.stars[OPENER_STAGES.indexOf(stage)]!],
    recordId: idFor(stage),
    hashFor: (s) => `#openers/${level.no}/${s}`,
    back: { label: '레벨 목록', hash: '#openers' },
    after: next && !next.config.locked ? { label: `다음: 레벨 ${next.no}`, hash: `#openers/${next.no}` } : undefined,
  });
}

// ───────────────────────── 플레이 화면 ─────────────────────────

function playScreen(ctx: ScreenContext, plan: Plan): Screen {
  const settings: Settings = ctx.settings();
  // 무작위 순서는 홀드로 풀 수 있는 순서만 나오므로 홀드는 항상 켠다
  const rules = { ...settings.rules, holdEnabled: true };
  const { stage } = plan;
  const makeSession = (i: number) =>
    new OpenerSession(plan.rounds[i]!.opener.rows, {
      order: plan.order,
      mirror: plan.rounds[i]!.mirror,
      finish: plan.finish,
      seed: (Math.random() * 2 ** 31) | 0,
      rules,
    });
  let round = 0;
  let session = makeSession(0);
  /** 끝낸 판들의 합계 */
  const before = { pieces: 0, mistakes: 0 };
  const runner = new Runner({ handling: settings.handling, makeGame: () => session.game(rules) });
  const popups: Popup[] = [];
  const fx = new Fx();
  if (import.meta.env.DEV) Object.assign(window, { __runner: runner, __opener: () => session });
  let finishedAt: number | null = null;
  let flash: { color: string; at: number } | undefined;
  let peekAt = -Infinity;

  const totals = () => {
    const pieces = before.pieces + session.pieces;
    const mistakes = before.mistakes + session.mistakes;
    return { pieces, mistakes, correct: pieces - mistakes };
  };

  runner.on((e, run, prev) => {
    if (e.type !== 'place' || finishedAt !== null) return;
    const now = performance.now();
    const s = run.state;
    const rest = s.active ? [s.active.type, ...s.queue] : [];
    const j = session.judge(e.placement.type, e.placement.cells, rest, s.hold, rules);
    if (!j.ok) {
      run.undo(now);
      showMistake(j, now);
      return;
    }
    fx.onPlace(e.placement, prev, now);
    if (j.built && !j.done) say(h('b', { style: `color: ${OK_COLOR}` }, '✔ 다 쌓음'), ` — 이제 ${session.spec.slot!.type}를 스핀 자리에`);
    if (!session.done) return;
    if (round + 1 < plan.rounds.length) nextRound(now);
    else finish(now);
  });

  function nextRound(now: number) {
    before.pieces += session.pieces;
    before.mistakes += session.mistakes;
    round++;
    session = makeSession(round);
    runner.replaceState(session.game(rules), now);
    popups.push({ lines: [{ text: `✔ ${round}판 완성`, color: OK_COLOR, size: 0.72 }], at: now });
    if (popups.length > 4) popups.shift();
    say(h('b', { style: `color: ${OK_COLOR}` }, '✔'), ` 다음 판: ${roundName()}`);
  }

  function showMistake(j: OpenerJudgement, now: number) {
    const [title, detail] = REASON[j.reason!];
    popups.push({ lines: [{ text: title, color: UI.danger, size: 0.72 }], at: now });
    if (popups.length > 4) popups.shift();
    flash = { color: UI.danger, at: now };
    peekAt = now;
    say(h('b', { style: `color: ${UI.danger}` }, '✖'), ` ${detail} · 같은 블록으로 다시`);
  }

  function say(...parts: (Node | string)[]) {
    lastLine.replaceChildren(...parts);
  }

  function roundName(): string {
    const r = plan.rounds[round]!;
    return `${r.opener.name}${r.opener.ko ? ` (${r.opener.ko})` : ''}${r.mirror ? ' · 거울' : ''}`;
  }

  // ───── 화면 ─────
  const canvas = h('canvas', { 'aria-label': '게임 판' });
  const renderer = new Renderer(canvas);
  const hints = h('div', { class: 'hints' });
  const lastLine = h('div', { class: 'finesse-last' }, stageIntro());
  const resultBox = h('div', { class: 'result', hidden: true });
  const stageEl = h('div', { class: 'stage' }, canvas, resultBox);

  const toBack = () => (location.hash = plan.back.hash);
  const restart = () => {
    if (location.hash === plan.hashFor(stage)) ctx.reload();
    else location.hash = plan.hashFor(stage);
  };
  const setOpts = (next: Partial<OpenerOptions>) => {
    saveOptions({ ...plan.options!, ...next });
    restart();
  };

  const seg = <T extends string>(items: [T, string][], cur: T, pick: (v: T) => void, label: string) =>
    h(
      'span',
      { class: 'seg', role: 'group', 'aria-label': label },
      ...items.map(([v, text]) =>
        h('button', { class: `btn ghost${v === cur ? ' on' : ''}`, 'aria-pressed': String(v === cur), onclick: () => v !== cur && pick(v) }, text),
      ),
    );

  const o = plan.options;
  const toolbar = h(
    'div',
    { class: 'toolbar' },
    h('span', { class: 'mode-tag', style: `background: ${COLOR}; color: #111` }, plan.tag),
    h('span', { class: 'toolbar-title' }, plan.title, plan.sub ? h('small', { class: 'toolbar-sub' }, ` ${plan.sub}`) : ''),
    seg(OPENER_STAGES.map((s) => [s, STAGE_NAMES[s]]), stage, (s) => (location.hash = plan.hashFor(s)), '단계'),
    o ? seg([['fixed', '정해진 순서'], ['random', '무작위']] as [OpenerOrder, string][], o.order, (order) => setOpts({ order }), '블록 순서') : null,
    o ? seg([['no', '그대로'], ['yes', '거울']] as ['no' | 'yes', string][], o.mirror ? 'yes' : 'no', (m) => setOpts({ mirror: m === 'yes' }), '좌우') : null,
    h('button', { class: 'btn ghost', onclick: () => restart() }, '다시', h('kbd', {}, keyLabel(settings.keys.reset[0] ?? ''))),
    h('button', { class: 'btn ghost', onclick: () => toBack() }, plan.back.label, h('kbd', {}, 'Esc')),
  );
  const el = h('div', { class: 'play' }, stageEl, h('div', { class: 'play-foot' }, toolbar, lastLine, hints));

  function stageIntro(): string {
    const first = plan.rounds.length > 1 ? `${plan.rounds.length}판 중 첫 판: ${roundName()}. ` : '';
    if (stage === 'show') return `${first}칠해진 모양대로 쌓으세요. 틀린 자리에 놓으면 그 블록을 다시 놓습니다.`;
    if (stage === 'fade') return `${first}흐린 모양을 보고 쌓으세요.`;
    return `${first}모양 없이 쌓으세요. 틀리면 목표가 잠깐 보입니다.`;
  }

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
    const rect = stageEl.getBoundingClientRect();
    renderer.fit(Math.max(240, rect.width), Math.max(240, rect.height));
  }

  /** 단계에 따라 목표 모양을 얼마나 보여 줄지 */
  function overlays(now: number): Overlay[] {
    if (finishedAt !== null) return [];
    const peeking = now - peekAt < PEEK_MS;
    const strength = stage === 'show' ? 0.34 : stage === 'fade' ? 0.11 : peeking ? 0.3 : 0;
    const out: Overlay[] = [];
    if (strength > 0) {
      for (const t of session.remainingTargets()) out.push({ cells: t.cells, color: PIECE_COLORS[t.type], style: 'fill', alpha: strength });
    }
    const slot = session.spec.slot;
    // 스핀 자리: 보기·흐리게는 늘, 숨김은 다 쌓은 뒤나 틀렸을 때
    if (slot && (stage !== 'hide' || !session.building || peeking)) {
      out.push({ cells: slot.cells, color: PIECE_COLORS[slot.type], style: 'outline', alpha: stage === 'fade' && session.building ? 0.4 : 0.9 });
    }
    return out;
  }

  // ───── 끝 ─────
  function finish(now: number) {
    finishedAt = now;
    say(h('b', { style: `color: ${OK_COLOR}` }, '✔ 완성'));
    const timeMs = runner.elapsed(now);
    const t = totals();
    const result: LevelResult = {
      completed: true,
      pieces: t.pieces,
      correct: t.correct,
      mistakes: t.mistakes,
      accuracy: t.pieces ? t.correct / t.pieces : 0,
      pps: timeMs > 0 ? t.correct / (timeMs / 1000) : 0,
      timeMs,
    };
    const stars = starsFor(result, plan.stars);
    const { records, improved } = addResult(loadRecords(), plan.recordId, result, stars, Date.now());
    saveRecords(records);
    showResult(result, stars, improved);
  }

  function showResult(r: LevelResult, stars: number, improved: string[]) {
    const next = OPENER_STAGES[OPENER_STAGES.indexOf(stage) + 1];
    const passed = stars > 0;
    const forward = passed ? (next ? { label: `다음: ${STAGE_NAMES[next]}`, hash: plan.hashFor(next) } : plan.after) : undefined;
    // 레벨은 단계 하나 = 별 하나라서 통과·실패로 보여 준다
    const passFail = plan.stars.length === 1;
    const verdict = passFail ? (passed ? '통과' : '다시') : r.mistakes === 0 ? '완벽' : '완성';
    const verdictClass = passFail ? (passed ? 'ok' : 'bad') : r.mistakes === 0 ? 'ok' : '';
    const stat = (k: string, v: string, up = false) => h('div', { class: `result-stat${up ? ' up' : ''}` }, h('small', {}, k), h('b', {}, v));
    resultBox.replaceChildren(
      h('div', { class: 'result-head' }, h('span', {}, `${plan.title} · ${STAGE_NAMES[stage]}`), h('b', { class: verdictClass }, verdict)),
      h('div', { class: 'result-stars' }, passFail ? `${STAGE_NAMES[stage]} ${passed ? '★' : '☆'}` : starText(stars)),
      h(
        'div',
        { class: 'result-grid' },
        stat('정확도', pct(r.accuracy), improved.includes('accuracy')),
        stat('PPS', r.pps.toFixed(2), improved.includes('pps')),
        stat('시간', formatTime(r.timeMs)),
        stat('실수', String(r.mistakes)),
      ),
      h(
        'ul',
        { class: 'result-rules' },
        ...plan.stars.map((rule, i) => h('li', { class: i < stars ? 'got' : '' }, `${passFail ? '통과' : '★'.repeat(i + 1)} ${ruleText(rule)}`)),
      ),
      h(
        'div',
        { class: 'result-actions' },
        forward
          ? h('button', { class: 'btn primary', onclick: () => (location.hash = forward.hash) }, forward.label, h('kbd', {}, 'Enter'))
          : h('button', { class: 'btn primary', onclick: restart }, '다시', h('kbd', {}, 'Enter')),
        forward ? h('button', { class: 'btn', onclick: restart }, '다시', h('kbd', {}, keyLabel(settings.keys.reset[0] ?? ''))) : null,
        h('button', { class: 'btn', onclick: toBack }, plan.back.label, h('kbd', {}, 'Esc')),
      ),
    );
    resultBox.hidden = false;
    resultBox.querySelector<HTMLElement>('.btn.primary')?.focus();
  }

  // ───── 입력 ─────
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.code === 'Escape') {
      e.preventDefault();
      toBack();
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
    // 되돌리기는 판정이 대신한다 (틀린 블록은 자동으로 되돌아온다)
    if (c === 'undo') return;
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
    const t = totals();
    const rows: [string, string][] = [['단계', STAGE_NAMES[stage]]];
    if (plan.rounds.length > 1) rows.push(['판', `${round + 1}/${plan.rounds.length}`]);
    rows.push(['진행', `${session.pieces - session.mistakes}/${session.queue.length}`], ['실수', String(t.mistakes)]);
    renderer.draw({
      state: runner.state,
      ghost: settings.ghost,
      grid: settings.grid,
      overlays: overlays(now),
      popups,
      hud: {
        time: formatTime(elapsed),
        pps: sec > 0 ? (t.correct / sec).toFixed(2) : '0.00',
        apm: '',
        right: ['정확도', t.pieces ? pct(t.correct / t.pieces) : '—'],
        pieces: t.pieces,
        lines: 0,
        attack: 0,
        kpp: '',
        b2b: -1,
        combo: -1,
        rows,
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
      resize.observe(stageEl);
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

// ───────────────────────── 레벨 고르기 ─────────────────────────

export function openerLevelsScreen(): Screen {
  const records = loadRecords();
  const passed = (l: OpenerLevel) => OPENER_STAGES.filter((s) => (records[openerLevelRecordId(l, s)]?.stars ?? 0) > 0).length;
  const open = OPENER_LEVELS.filter((l) => !l.config.locked);
  const total = open.reduce((n, l) => n + passed(l), 0);
  // 추천: 보기 단계도 아직 못 넘은 첫 레벨
  const next = open.find((l) => passed(l) === 0);
  const back = () => (location.hash = '#c/training');

  const tile = (l: OpenerLevel) => {
    const locked = l.config.locked;
    const n = passed(l);
    const names = l.config.openers.map((id) => OPENERS.find((o) => o.id === id)!).map((o) => o.ko ?? o.name);
    const how = `${l.config.order === 'random' ? '무작위 순서' : '정해진 순서'}${l.config.mirror === 'both' ? ' · 거울도' : ''}`;
    return h(
      'button',
      {
        class: `level-tile${l === next ? ' next' : ''}${locked ? ' locked' : ''}${n > 0 ? ' cleared' : ''}`,
        'aria-disabled': locked ? 'true' : 'false',
        onclick: () => {
          if (!locked) location.hash = `#openers/${l.no}`;
        },
      },
      h(
        'span',
        { class: 'level-top' },
        h('span', { class: 'level-tier' }, l.tier === 'master' ? 'MASTER' : TIER_NAMES[l.tier]),
        l === next ? h('span', { class: 'level-next' }, '추천') : null,
        locked ? null : h('span', { class: 'level-stars' }, starText(n)),
      ),
      h('span', { class: 'level-no' }, String(l.no).padStart(2, '0')),
      h('span', { class: 'level-title' }, l.title),
      h('span', { class: 'level-desc' }, l.desc),
      h('span', { class: 'level-pass', title: names.join(' · ') }, locked ? '준비 중' : names.length > 1 ? `${names.length}가지 · ${how}` : how),
      h('span', { class: 'level-best' }, locked ?? OPENER_STAGES.map((s, i) => `${STAGE_NAMES[s]} ${i < n ? '✔' : '·'}`).join('  ')),
    );
  };

  const grid = h('nav', { class: 'levels-grid', 'aria-label': '오프너 레벨' }, ...OPENER_LEVELS.map(tile));
  const el = h(
    'div',
    { class: 'menu levels-page', style: `--c: ${COLOR}` },
    h(
      'div',
      { class: 'page-bar' },
      h('button', { class: 'btn ghost', onclick: back }, '← 수련', h('kbd', {}, 'Esc')),
      h('h1', { class: 'page-title' }, '오프너', h('small', {}, 'OPENERS')),
      h('span', { class: 'levels-total' }, `★ ${total} / ${open.length * OPENER_STAGES.length}`),
    ),
    h(
      'p',
      { class: 'note levels-note' },
      '레벨마다 보기 → 흐리게 → 숨김 3단계, 별 하나 = 단계 하나 통과 (보기는 실수 2번 이하, 흐리게 1번 이하, 숨김은 실수 없이). ',
      '오프너 하나만 따로 연습하려면 메뉴의 빌드에서 고르세요.',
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
    tiles[i < 0 ? 0 : Math.max(0, Math.min(tiles.length - 1, i + d))]?.focus();
  }

  return {
    el,
    mount() {
      window.addEventListener('keydown', onKey);
      grid.querySelectorAll<HTMLElement>('.level-tile')[OPENER_LEVELS.indexOf(next ?? OPENER_LEVELS[0]!)]?.focus();
    },
    destroy() {
      window.removeEventListener('keydown', onKey);
    },
  };
}
