import type { Settings } from '../../settings';

export interface ScreenContext {
  settings(): Settings;
  /** 설정을 바꾸고 저장 */
  updateSettings(next: Settings): void;
  go(screen: ScreenId): void;
  /** 설정 페이지에서 들어오기 전 화면으로 */
  back(): void;
}

export type ScreenId = 'menu' | 'free' | 'settings';

export interface Screen {
  el: HTMLElement;
  mount(): void;
  destroy(): void;
  /** 같은 화면 안에서 주소(#)만 바뀔 때 (예: 메뉴의 카테고리) */
  navigate?(sub: string | null): void;
}
