import type { Settings } from '../../settings';

export interface ScreenContext {
  settings(): Settings;
  modalOpen(): boolean;
  go(screen: ScreenId): void;
  /** 설정 창 열기 */
  openSettings(): void;
}

export type ScreenId = 'menu' | 'free';

export interface Screen {
  el: HTMLElement;
  mount(): void;
  destroy(): void;
  settingsChanged?(settings: Settings): void;
  /** 설정 창이 열릴 때 */
  pause?(): void;
  /** 같은 화면 안에서 주소(#)만 바뀔 때 (예: 메뉴의 카테고리) */
  navigate?(sub: string | null): void;
}
