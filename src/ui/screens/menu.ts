import { CATEGORIES, type Art, type Category, type MenuItem } from '../../tracks';
import { ART_ROWS, drawArt } from '../art';
import { h } from '../dom';
import { BOARD_WIDTH } from '../../core/types';
import type { Screen, ScreenContext } from './types';

/**
 * 크기에 맞춰 늘어나는 미니 판 그림.
 * 그림 칸(wrap)의 크기를 보고 칸 크기를 정해 다시 그린다.
 * canvas는 absolute라 wrap 크기에 영향을 주지 않는다 (크기 → 그림 → 크기 반복 방지).
 */
class ArtBoxes {
  private boxes = new Map<Element, { cv: HTMLCanvasElement; art: Art; color: string; cell: number }>();
  private ro = new ResizeObserver((entries) => {
    for (const e of entries) this.fit(e.target);
  });

  make(cls: string, art: Art, color: string): HTMLElement {
    const cv = h('canvas', { class: 'art', 'aria-hidden': 'true' });
    const wrap = h('span', { class: cls }, cv);
    this.boxes.set(wrap, { cv, art, color, cell: 0 });
    this.ro.observe(wrap);
    return wrap;
  }

  private fit(wrap: Element) {
    const box = this.boxes.get(wrap);
    if (!box) return;
    const style = getComputedStyle(wrap);
    const w = wrap.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    const hgt = wrap.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
    // 화면에서 빠졌거나 숨은 상자는 크기를 잴 수 없다 (NaN·0) — 다시 보일 때 그린다
    if (!(w > 0 && hgt > 0)) return;
    const cell = Math.max(6, Math.floor(Math.min(w / BOARD_WIDTH, hgt / ART_ROWS)));
    if (cell === box.cell) return;
    box.cell = cell;
    drawArt(box.cv, box.art, cell, box.color);
  }

  /** 화면에서 빠진 그림은 그만 지켜본다 */
  clear(): void {
    this.ro.disconnect();
    this.boxes.clear();
  }
}

/** 설정 막대 그림: 옆으로 미끄러지는 블록 (DAS·ARR) */
const SETTINGS_ART: Art = {
  rows: ['..........', '..........', '..........', 'jjj....JJJ', '..j......J', '..........', 'XX......XX', 'XXX....XXX'],
  caption: 'DAS · ARR',
};

/** 이 개수 이하면 카드를 넘기지 않고 한 줄에 다 보인다 */
const FIT_MAX = 6;

/** 난이도 1~5 → ★★☆☆☆ */
function stars(n: number): string {
  const k = Math.max(0, Math.min(5, Math.round(n)));
  return '★'.repeat(k) + '☆'.repeat(5 - k);
}

/** 주소의 #c/<id> → 카테고리 */
export function categoryFromHash(hash: string): Category | null {
  const m = /^#c\/([\w-]+)$/.exec(hash);
  return (m && CATEGORIES.find((c) => c.id === m[1])) || null;
}

/**
 * 메인 메뉴: 처음엔 카테고리를 가로로 보여 주고,
 * 하나를 고르면 그 안의 항목을 세로로 긴 카드로 보여 주고 옆으로 넘긴다.
 */
export function menuScreen(ctx: ScreenContext, initial: Category | null): Screen {
  const el = h('div', { class: 'menu' });
  let current: Category | null = null;
  const homeArts = new ArtBoxes();
  const viewArts = new ArtBoxes();

  // ───── 첫 화면: 화면 폭을 채우는 막대를 세로로 쌓은 메뉴 ─────
  const bar = (opts: { id: string; name: string; desc: string; color: string; art: Art; side: string; onclick: () => void }) =>
    h(
      'button',
      { class: 'home-bar', style: `--c: ${opts.color}`, 'data-cat': opts.id, onclick: opts.onclick },
      homeArts.make('bar-art', opts.art, opts.color),
      h(
        'span',
        { class: 'bar-text' },
        h('span', { class: 'bar-name' }, opts.name),
        h('span', { class: 'bar-desc' }, opts.desc),
      ),
      h('span', { class: 'bar-side' }, opts.side),
      h('span', { class: 'bar-go', 'aria-hidden': 'true' }, '›'),
    );
  const cards = [
    ...CATEGORIES.map((c) => {
      const open = c.items.filter((it) => it.screen).length;
      return bar({
        ...c,
        side: `${c.items.length}개 · ${open ? `열림 ${open}` : '준비 중'}`,
        onclick: () => openCategory(c),
      });
    }),
    bar({
      id: 'settings',
      name: '설정',
      desc: '핸들링(DAS·ARR·SDF), 키 배치, 규칙과 화면',
      color: '#7d808e',
      art: SETTINGS_ART,
      side: '',
      onclick: () => ctx.go('settings'),
    }),
  ];
  const home = h(
    'div',
    { class: 'menu-home' },
    h(
      'header',
      { class: 'menu-hero' },
      h('div', { class: 'hero-mark' }, h('i'), h('i'), h('i'), h('i')),
      h('h1', {}, 'STACK', h('span', {}, 'DOJO')),
    ),
    h('nav', { class: 'home-list', 'aria-label': '메뉴' }, ...cards),
    h('p', { class: 'menu-keys' }, h('kbd', {}, '↑'), h('kbd', {}, '↓'), ' 고르기 ', h('kbd', {}, 'Enter'), ' 들어가기'),
  );

  // ───── 카테고리 안: 세로로 긴 카드를 옆으로 넘기기 ─────
  let rail: HTMLElement | null = null;
  let railNav: HTMLElement | null = null;
  let prevBtn: HTMLButtonElement | null = null;
  let nextBtn: HTMLButtonElement | null = null;
  /** 고른 카드 번호. 휠로 훑는 중(browsing)이면 보이는 위치를 따른다 */
  let selected = 0;
  let browsing = false;
  /** 빌드처럼 항목이 많은 카테고리의 묶음 필터 (null = 전체) */
  let filter: string | null = null;
  let chipBar: HTMLElement | null = null;

  const railCards = () => (rail ? [...rail.querySelectorAll<HTMLElement>('.item-card')] : []);

  function itemCard(c: Category, it: MenuItem, i: number): HTMLElement {
    const locked = it.screen === null;
    return h(
      'button',
      {
        class: `item-card${locked ? ' locked' : ''}`,
        style: `--c: ${c.color}; --i: ${i}`,
        'aria-disabled': locked ? 'true' : 'false',
        onclick: (e: Event) => {
          if (it.href) location.hash = it.href;
          else if (it.screen) ctx.go(it.screen);
          else nudge(e.currentTarget as HTMLElement);
        },
        onfocus: (e: Event) => focusCard(e.currentTarget as HTMLElement),
      },
      viewArts.make('item-art', it.art, c.color),
      h('span', { class: 'item-name' }, it.name),
      it.sub ? h('span', { class: 'item-sub' }, it.sub) : null,
      h('span', { class: 'item-desc' }, it.desc),
      h(
        'span',
        { class: 'item-foot' },
        h('span', { class: 'item-levels' }, it.difficulty ? stars(it.difficulty) : it.levels),
        h('span', { class: 'item-state' }, locked ? `${it.stage}단계 예정` : '›'),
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
        t.name,
      ),
    );
    const r = h('nav', { class: 'item-rail', 'aria-label': `${c.name} 항목` });
    chipBar = c.groups ? h('nav', { class: 'group-chips', 'aria-label': '묶음' }) : null;
    // 마우스 휠(세로)로도 옆으로 넘어가게
    r.addEventListener(
      'wheel',
      (e) => {
        if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
        if (r.scrollWidth <= r.clientWidth) return;
        e.preventDefault();
        // 휠로 훑어볼 때는 고른 카드를 풀어서 번호가 보이는 위치를 따라가게
        browsing = true;
        if (r.contains(document.activeElement)) (document.activeElement as HTMLElement).blur();
        r.scrollBy({ left: e.deltaY });
      },
      { passive: false },
    );
    r.addEventListener('scroll', () => updateNav());
    rail = r;
    fillRail(c);
    prevBtn = h('button', { class: 'rail-arrow', 'aria-label': '이전 항목', onmousedown: keepFocus, onclick: () => step(-1) }, '‹');
    nextBtn = h('button', { class: 'rail-arrow', 'aria-label': '다음 항목', onmousedown: keepFocus, onclick: () => step(1) }, '›');
    railNav = h('div', { class: 'rail-nav' }, prevBtn, nextBtn);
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
        h('div', { class: 'cat-title' }, h('h2', {}, c.name), h('p', {}, c.desc)),
        railNav,
      ),
      chipBar,
      r,
      h(
        'p',
        { class: 'menu-keys' },
        h('kbd', {}, '←'),
        h('kbd', {}, '→'),
        ' 넘기기 ',
        h('kbd', {}, '↑'),
        h('kbd', {}, '↓'),
        ' 카테고리 ',
        c.groups ? [h('kbd', {}, `1–${c.groups.length + 1}`), ' 묶음 '] : null,
        h('kbd', {}, 'Enter'),
        ' 시작 ',
        h('kbd', {}, 'Esc'),
        ' 뒤로',
      ),
    );
  }

  /** 지금 필터에 맞는 카드로 줄을 다시 채운다 */
  function fillRail(c: Category) {
    if (!rail) return;
    viewArts.clear();
    const items = filter ? c.items.filter((it) => it.group === filter) : c.items;
    rail.replaceChildren(...items.map((it, i) => itemCard(c, it, i)));
    // 항목이 적으면 넓은 화면에서 넘기지 않고 한 줄에 다 보이게 (CSS가 폭을 보고 정한다)
    rail.classList.toggle('fit', items.length <= FIT_MAX);
    rail.style.setProperty('--n', String(items.length));
    rail.scrollLeft = 0;
    selected = 0;
    browsing = false;
    if (chipBar && c.groups) {
      const chip = (id: string | null, name: string, n: number, key: number) =>
        h(
          'button',
          {
            class: `group-chip${filter === id ? ' on' : ''}`,
            'aria-pressed': filter === id ? 'true' : 'false',
            onmousedown: keepFocus,
            onclick: () => setFilter(c, id),
          },
          h('kbd', {}, String(key)),
          name,
          h('span', { class: 'group-n' }, String(n)),
        );
      chipBar.replaceChildren(
        chip(null, '전체', c.items.length, 1),
        ...c.groups.map((g, i) => chip(g.id, g.name, c.items.filter((it) => it.group === g.id).length, i + 2)),
      );
    }
  }

  function setFilter(c: Category, id: string | null) {
    if (filter === id) return;
    filter = id;
    fillRail(c);
    const first = railCards()[0];
    first?.focus({ preventScroll: true });
    if (first) focusCard(first, false);
    updateNav();
  }

  const keepFocus = (e: Event) => e.preventDefault();

  /** 줄 왼쪽 끝에 가장 가까운 카드 번호 */
  function leadIndex(): number {
    const list = railCards();
    if (!rail || !list.length) return 0;
    const pad = parseFloat(getComputedStyle(rail).scrollPaddingLeft) || 0;
    const start = rail.scrollLeft + pad;
    let best = 0;
    let dist = Infinity;
    list.forEach((card, i) => {
      const d = Math.abs(card.offsetLeft - start);
      if (d < dist) {
        dist = d;
        best = i;
      }
    });
    return best;
  }

  /** 넘기기 화살표: 카드가 한 줄에 다 보이면 숨긴다 */
  function updateNav() {
    if (!rail || !railNav || !prevBtn || !nextBtn) return;
    const list = railCards();
    const i = browsing ? leadIndex() : selected;
    railNav.hidden = rail.scrollWidth <= rail.clientWidth;
    prevBtn.disabled = i <= 0;
    nextBtn.disabled = i >= list.length - 1;
  }

  function focusCard(card: HTMLElement, smooth = true) {
    if (!rail) return;
    selected = Math.max(0, railCards().indexOf(card));
    browsing = false;
    // 고른 카드를 줄 왼쪽에 맞춘다 (앞 여백 = scroll-padding)
    const pad = parseFloat(getComputedStyle(rail).scrollPaddingLeft) || 0;
    // 끝을 넘는 값은 브라우저가 무시할 때가 있어 직접 잘라 준다
    const max = rail.scrollWidth - rail.clientWidth;
    const left = Math.max(0, Math.min(max, card.offsetLeft - pad));
    rail.scrollTo({ left, behavior: smooth ? 'smooth' : 'auto' });
    updateNav();
  }

  /** 한 장 넘기기: 고른 카드 기준 (휠로 훑는 중이면 맨 앞에 보이는 카드 기준) */
  function step(dir: number) {
    const list = railCards();
    if (!list.length) return;
    const from = browsing ? leadIndex() : selected;
    const card = list[Math.min(list.length - 1, Math.max(0, from + dir))];
    if (!card) return;
    card.focus({ preventScroll: true });
    // 창에 포커스가 없으면 focus 이벤트가 안 오므로 직접 옮긴다
    focusCard(card);
  }

  // ───── 전환 ─────
  function show(c: Category | null, focusFrom?: string) {
    if (c !== current) filter = null;
    current = c;
    rail = null;
    viewArts.clear();
    selected = 0;
    browsing = false;
    el.replaceChildren(c ? categoryView(c) : home);
    if (c) {
      const list = railCards();
      const first = list.find((x) => !x.classList.contains('locked')) ?? list[0];
      first?.focus({ preventScroll: true });
      if (first) focusCard(first, false);
    } else {
      const back = focusFrom ? cards.find((b) => b.dataset.cat === focusFrom) : cards[0];
      back?.focus();
    }
  }

  /** 주소를 바꾸면 app이 navigate()로 다시 불러 준다 (뒤로 가기도 같은 길) */
  function openCategory(c: Category | null) {
    location.hash = c ? `c/${c.id}` : '';
  }

  function nudge(card: HTMLElement) {
    card.classList.remove('nudge');
    void card.offsetWidth;
    card.classList.add('nudge');
  }

  // ───── 키보드 ─────
  function moveFocus(list: HTMLElement[], dir: number) {
    if (!list.length) return;
    const i = list.indexOf(document.activeElement as HTMLElement);
    const next = i < 0 ? 0 : (i + dir + list.length) % list.length;
    list[next]?.focus();
  }

  // 창 폭이 바뀌면 카드가 한 줄에 다 들어가는지가 바뀐다
  const onResize = () => updateNav();

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (!current) {
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        e.preventDefault();
        moveFocus(cards, e.key === 'ArrowUp' ? -1 : 1);
      }
      return;
    }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      step(e.key === 'ArrowLeft' ? -1 : 1);
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      const i = CATEGORIES.indexOf(current);
      const n = CATEGORIES.length;
      openCategory(CATEGORIES[(i + (e.key === 'ArrowUp' ? -1 : 1) + n) % n] ?? null);
    } else if (current.groups && /^[1-9]$/.test(e.key)) {
      const n = Number(e.key) - 1;
      if (n === 0) setFilter(current, null);
      else if (current.groups[n - 1]) setFilter(current, current.groups[n - 1]!.id);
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
      window.addEventListener('resize', onResize);
    },
    navigate(sub: string | null) {
      const next = sub ? (CATEGORIES.find((c) => c.id === sub) ?? null) : null;
      if (next !== current) show(next, current?.id);
    },
    destroy() {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onResize);
      homeArts.clear();
      viewArts.clear();
    },
  };
}
