import type { Settings } from '../../settings';

export interface ScreenContext {
  settings(): Settings;
  /** 설정을 바꾸고 저장 */
  updateSettings(next: Settings): void;
  go(screen: ScreenId): void;
  /** 설정 페이지에서 들어오기 전 화면으로 */
  back(): void;
  /** 지금 화면을 처음부터 다시 만든다 (같은 레벨 다시 하기) */
  reload(): void;
}

export type ScreenId = 'menu' | 'free' | 'settings' | 'finesse' | 'finesse-play' | 'opener' | 'opener-levels' | 'opener-level' | 'tspin' | 'tspin-play';

export interface Screen {
  el: HTMLElement;
  mount(): void;
  destroy(): void;
  /** 같은 화면 안에서 주소(#)만 바뀔 때 (예: 메뉴의 카테고리) */
  navigate?(sub: string | null): void;
}
