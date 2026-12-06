import { loadSettings, saveSettings, type Settings } from '../settings';
import { h } from './dom';
import { freePlayScreen } from './screens/freeplay';
import { categoryFromHash, menuScreen } from './screens/menu';
import { settingsScreen } from './screens/settings';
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
  };

  /** 주소(#)가 화면을 정한다: '' = 메뉴, #c/<id> = 메뉴의 카테고리, #free = 자유 연습, #settings = 설정 */
  function route() {
    const hash = location.hash;
    const id: ScreenId = hash === '#free' ? 'free' : hash === '#settings' ? 'settings' : 'menu';
    const sub = id === 'menu' ? (categoryFromHash(hash)?.id ?? null) : null;
    if (id === screenId && screen?.navigate) {
      screen.navigate(sub);
      return;
    }
    screen?.destroy();
    screenId = id;
    screen = id === 'free' ? freePlayScreen(ctx) : id === 'settings' ? settingsScreen(ctx) : menuScreen(ctx, categoryFromHash(hash));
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
