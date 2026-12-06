import { loadSettings, saveSettings, type Settings } from '../settings';
import { h } from './dom';
import { freePlayScreen } from './screens/freeplay';
import { menuScreen } from './screens/menu';
import { openSettings } from './screens/settings';
import type { Screen, ScreenContext, ScreenId } from './screens/types';

export function startApp(root: HTMLElement): void {
  let settings: Settings = loadSettings();
  let screen: Screen | null = null;
  let modal = false;

  const main = h('main', { style: 'flex: 1; display: flex; flex-direction: column; min-height: 0' });
  const logo = h(
    'button',
    { class: 'logo', onclick: () => go('menu'), 'aria-label': '메인 메뉴로' },
    h('span', { class: 'logo-mark' }, h('i'), h('i'), h('i'), h('i')),
    'stack-dojo',
  );
  const settingsBtn = h('button', { class: 'btn', onclick: () => showSettings() }, '설정');
  const menuBtn = h('button', { class: 'btn', onclick: () => go('menu') }, '메뉴');
  root.append(h('header', { class: 'topbar' }, logo, h('div', { class: 'spacer' }), menuBtn, settingsBtn), main);

  const ctx: ScreenContext = {
    settings: () => settings,
    modalOpen: () => modal,
    go,
  };

  function go(id: ScreenId) {
    screen?.destroy();
    screen = id === 'free' ? freePlayScreen(ctx) : menuScreen(ctx);
    main.replaceChildren(screen.el);
    screen.mount();
    menuBtn.style.visibility = id === 'menu' ? 'hidden' : 'visible';
    location.hash = id === 'menu' ? '' : id;
  }

  function showSettings() {
    if (modal) return;
    modal = true;
    screen?.pause?.();
    openSettings(
      settings,
      (next) => {
        settings = next;
        saveSettings(settings);
        screen?.settingsChanged?.(settings);
      },
      () => {
        modal = false;
      },
    );
  }

  go(location.hash === '#free' ? 'free' : 'menu');
}
