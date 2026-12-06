import type { Settings } from '../../settings';

export interface ScreenContext {
  settings(): Settings;
  modalOpen(): boolean;
  go(screen: ScreenId): void;
}

export type ScreenId = 'menu' | 'free';

export interface Screen {
  el: HTMLElement;
  mount(): void;
  destroy(): void;
  settingsChanged?(settings: Settings): void;
  /** 설정 창이 열릴 때 */
  pause?(): void;
}
