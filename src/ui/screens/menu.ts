import { CATEGORIES, type Art, type Category, type MenuItem } from '../../tracks';
import { drawArt } from '../art';
import { h } from '../dom';
import type { Screen, ScreenContext } from './types';

const CARD_CELL = 17;
const ROW_CELL = 11;

function artCanvas(art: Art, cell: number, color: string): HTMLCanvasElement {
  const cv = h('canvas', { class: 'art', 'aria-hidden': 'true' });
  drawArt(cv, art, cell, color);
  return cv;
}

/** 주소의 #c/<id> → 카테고리 */
export function categoryFromHash(hash: string): Category | null {
  const m = /^#c\/([\w-]+)$/.exec(hash);
  return (m && CATEGORIES.find((c) => c.id === m[1])) || null;
}

/**
 * 메인 메뉴: 처음엔 카테고리를 가로로 보여 주고,
 * 하나를 고르면 그 안의 항목을 그림과 함께 세로로 보여 준다.
 */
export function menuScreen(ctx: ScreenContext, initial: Category | null): Screen {
  const el = h('div', { class: 'menu' });
  let current: Category | null = null;

  // ───── 첫 화면: 가로 카테고리 ─────
  const cards = CATEGORIES.map((c, i) => {
    const open = c.items.filter((it) => it.screen).length;
    return h(
      'button',
      {
        class: 'cat-card',
        style: `--c: ${c.color}; --i: ${i}`,
        'data-cat': c.id,
        onclick: () => openCategory(c),
      },
      h('span', { class: 'cat-art' }, artCanvas(c.art, CARD_CELL, c.color)),
      h('span', { class: 'cat-en' }, c.en),
      h('span', { class: 'cat-name' }, c.name),
      h('span', { class: 'cat-desc' }, c.desc),
      h(
        'span',
        { class: 'cat-foot' },
        h('span', {}, `항목 ${c.items.length}`),
        h('span', { class: open ? 'cat-open' : 'cat-soon' }, open ? `열림 ${open}` : '준비 중'),
      ),
    );
  });
  const home = h(
    'div',
    { class: 'menu-home' },
    h(
      'header',
      { class: 'menu-hero' },
      h('div', { class: 'hero-mark' }, h('i'), h('i'), h('i'), h('i')),
      h('h1', {}, 'STACK', h('span', {}, 'DOJO')),
      h('p', {}, '파이네스부터 올 스핀까지, 레벨을 하나씩 올리는 블록 쌓기 수련장'),
    ),
    h('nav', { class: 'cat-grid', 'aria-label': '카테고리' }, ...cards),
    h('p', { class: 'menu-keys' }, h('kbd', {}, '←'), h('kbd', {}, '→'), ' 고르기 ', h('kbd', {}, 'Enter'), ' 들어가기'),
  );

  // ───── 카테고리 안: 세로 항목 목록 ─────
  function itemRow(c: Category, it: MenuItem, i: number): HTMLElement {
    const locked = it.screen === null;
    return h(
      'button',
      {
        class: `item-row${locked ? ' locked' : ''}`,
        style: `--c: ${c.color}; --i: ${i}`,
        'aria-disabled': locked ? 'true' : 'false',
        onclick: (e: Event) => {
          if (it.screen) ctx.go(it.screen);
          else nudge(e.currentTarget as HTMLElement);
        },
      },
      h('span', { class: 'item-art' }, artCanvas(it.art, ROW_CELL, c.color)),
      h(
        'span',
        { class: 'item-main' },
        h('span', { class: 'item-no' }, String(i + 1).padStart(2, '0')),
        h('span', { class: 'item-name' }, it.name),
        h('span', { class: 'item-desc' }, it.desc),
      ),
      h(
        'span',
        { class: 'item-side' },
        h('span', { class: 'item-levels' }, it.levels),
        h('span', { class: 'item-state' }, locked ? `${it.stage}단계 예정` : 'PLAY'),
      ),
    );
  }

  function categoryView(c: Category): HTMLElement {
    const tabs = CATEGORIES.map((t) =>
      h(
        'button',
        {
          class: `cat-tab${t === c ? ' on' : ''}`,
          style: `--c: ${t.color}`,
          'aria-current': t === c ? 'page' : 'false',
          onclick: () => t !== c && openCategory(t),
        },
        t.en,
      ),
    );
    return h(
      'div',
      { class: 'menu-cat', style: `--c: ${c.color}` },
      h(
        'div',
        { class: 'cat-bar' },
        h('button', { class: 'btn ghost cat-back', onclick: () => openCategory(null) }, '← 카테고리', h('kbd', {}, 'Esc')),
        h('nav', { class: 'cat-tabs', 'aria-label': '카테고리 바꾸기' }, ...tabs),
      ),
      h(
        'header',
        { class: 'cat-head' },
        h('span', { class: 'cat-en' }, c.en),
        h('h2', {}, c.name),
        h('p', {}, c.desc),
      ),
      h('nav', { class: 'item-list', 'aria-label': `${c.name} 항목` }, ...c.items.map((it, i) => itemRow(c, it, i))),
    );
  }

  // ───── 전환 ─────
  function show(c: Category | null, focusFrom?: string) {
    current = c;
    el.replaceChildren(c ? categoryView(c) : home);
    if (c) {
      el.querySelector<HTMLElement>('.item-row:not(.locked)')?.focus() ?? el.querySelector<HTMLElement>('.item-row')?.focus();
    } else {
      const back = focusFrom ? cards.find((b) => b.dataset.cat === focusFrom) : cards[0];
      back?.focus();
    }
  }

  /** 주소를 바꾸면 app이 navigate()로 다시 불러 준다 (뒤로 가기도 같은 길) */
  function openCategory(c: Category | null) {
    location.hash = c ? `c/${c.id}` : '';
  }

  function nudge(row: HTMLElement) {
    row.classList.remove('nudge');
    void row.offsetWidth;
    row.classList.add('nudge');
  }

  // ───── 키보드 ─────
  function moveFocus(list: HTMLElement[], dir: number) {
    if (!list.length) return;
    const i = list.indexOf(document.activeElement as HTMLElement);
    const next = i < 0 ? 0 : (i + dir + list.length) % list.length;
    list[next]?.focus();
  }

  const onKeyDown = (e: KeyboardEvent) => {
    if (ctx.modalOpen() || e.ctrlKey || e.metaKey || e.altKey) return;
    if (!current) {
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault();
        moveFocus(cards, e.key === 'ArrowLeft' ? -1 : 1);
      }
      return;
    }
    const rows = [...el.querySelectorAll<HTMLElement>('.item-row')];
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      moveFocus(rows, e.key === 'ArrowUp' ? -1 : 1);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      const i = CATEGORIES.indexOf(current);
      const n = CATEGORIES.length;
      openCategory(CATEGORIES[(i + (e.key === 'ArrowLeft' ? -1 : 1) + n) % n] ?? null);
    } else if (e.key === 'Escape' || e.key === 'Backspace') {
      e.preventDefault();
      openCategory(null);
    }
  };

  return {
    el,
    mount() {
      show(initial);
      window.addEventListener('keydown', onKeyDown);
    },
    navigate(sub: string | null) {
      const next = sub ? CATEGORIES.find((c) => c.id === sub) ?? null : null;
      if (next !== current) show(next, current?.id);
    },
    destroy() {
      window.removeEventListener('keydown', onKeyDown);
    },
  };
}
