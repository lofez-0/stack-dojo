import { loadSettings, saveSettings, type Settings } from '../settings';
import { h } from './dom';
import { finesseLevelsScreen, finessePlayScreen, levelFromSlug } from './screens/finesse';
import { freePlayScreen } from './screens/freeplay';
import { categoryFromHash, menuScreen } from './screens/menu';
import { openerFromHash, openerLevelFromHash, openerLevelPlayScreen, openerLevelsScreen, openerPlayScreen } from './screens/opener';
import { settingsScreen } from './screens/settings';
import { tspinFromHash, tspinLevelsScreen, tspinPlayScreen } from './screens/tspin';
import type { Screen, ScreenContext, ScreenId } from './screens/types';

export function startApp(root: HTMLElement): void {
  let settings: Settings = loadSettings();
  let screen: Screen | null = null;
  let screenId: ScreenId | null = null;
  /** 설정 페이지에서 '뒤로' 갈 곳 */
  let beforeSettings = '';

  const main = h('main', { style: 'flex: 1; display: flex; flex-direction: column; min-height: 0' });
  const logo = h(
    'button',
    { class: 'logo', onclick: () => go('menu'), 'aria-label': '메인 메뉴로' },
    h('span', { class: 'logo-mark' }, h('i'), h('i'), h('i'), h('i')),
    'stack-dojo',
  );
  const settingsBtn = h('button', { class: 'btn', onclick: () => go('settings') }, '설정');
  const menuBtn = h('button', { class: 'btn', onclick: () => go('menu') }, '메뉴');
  root.append(h('header', { class: 'topbar' }, logo, h('div', { class: 'spacer' }), menuBtn, settingsBtn), main);

  const ctx: ScreenContext = {
    settings: () => settings,
    updateSettings(next) {
      settings = next;
      saveSettings(settings);
    },
    go,
    back() {
      if (location.hash === beforeSettings) route();
      else location.hash = beforeSettings;
    },
    reload() {
      screenId = null;
      route();
    },
  };

  /**
   * 주소(#)가 화면을 정한다: '' = 메뉴, #c/<id> = 메뉴의 카테고리, #free = 자유 연습, #settings = 설정,
   * #finesse = 파이네스 레벨 고르기, #finesse/<번호|master> = 그 레벨 플레이,
   * #opener/<id>[/<show|fade|hide>] = 오프너 하나 연습 (단계를 빼면 아직 못 깬 첫 단계),
   * #openers = 오프너 레벨 고르기, #openers/<번호>[/<단계>] = 그 레벨 플레이,
   * #tspin = T-스핀 레벨 고르기, #tspin/<번호|master> = 그 레벨 플레이
   */
  function route() {
    const hash = location.hash;
    const finesse = /^#finesse(?:\/(.+))?$/.exec(hash);
    const level = levelFromSlug(finesse?.[1] ?? null);
    const opener = openerFromHash(hash);
    const openerLv = openerLevelFromHash(hash);
    const tspin = tspinFromHash(hash);
    const id: ScreenId =
      hash === '#free'
        ? 'free'
        : hash === '#settings'
          ? 'settings'
          : finesse
            ? level
              ? 'finesse-play'
              : 'finesse'
            : opener
              ? 'opener'
              : openerLv
                ? openerLv.level
                  ? 'opener-level'
                  : 'opener-levels'
                : tspin
                  ? tspin.level
                    ? 'tspin-play'
                    : 'tspin'
                  : 'menu';
    const sub = id === 'menu' ? (categoryFromHash(hash)?.id ?? null) : null;
    if (id === screenId && screen?.navigate) {
      screen.navigate(sub);
      return;
    }
    screen?.destroy();
    screenId = id;
    screen =
      id === 'free'
        ? freePlayScreen(ctx)
        : id === 'settings'
          ? settingsScreen(ctx)
          : id === 'finesse'
            ? finesseLevelsScreen(ctx)
            : id === 'finesse-play' && level
              ? finessePlayScreen(ctx, level)
              : id === 'opener' && opener
                ? openerPlayScreen(ctx, opener.opener, opener.stage)
                : id === 'opener-level' && openerLv?.level
                  ? openerLevelPlayScreen(ctx, openerLv.level, openerLv.stage)
                  : id === 'opener-levels'
                    ? openerLevelsScreen()
                    : id === 'tspin-play' && tspin?.level
                      ? tspinPlayScreen(ctx, tspin.level)
                      : id === 'tspin'
                        ? tspinLevelsScreen()
                        : menuScreen(ctx, categoryFromHash(hash));
    main.replaceChildren(screen.el);
    screen.mount();
    menuBtn.style.visibility = id === 'menu' ? 'hidden' : 'visible';
    settingsBtn.style.visibility = id === 'settings' ? 'hidden' : 'visible';
  }

  function go(id: ScreenId) {
    if (id === 'settings' && location.hash !== '#settings') beforeSettings = location.hash;
    const target = id === 'menu' ? '' : `#${id}`;
    if (location.hash === target) route();
    else location.hash = target;
  }

  window.addEventListener('hashchange', route);
  route();
}
