import { TRACKS } from '../../tracks';
import { h } from '../dom';
import { PIECE_COLORS } from '../theme';
import type { Screen, ScreenContext } from './types';

const TRACK_COLORS = [
  PIECE_COLORS.I,
  PIECE_COLORS.S,
  PIECE_COLORS.L,
  PIECE_COLORS.T,
  PIECE_COLORS.Z,
  PIECE_COLORS.O,
  PIECE_COLORS.J,
  '#8b8fb5',
];

export function menuScreen(ctx: ScreenContext): Screen {
  const list = h(
    'nav',
    { class: 'track-list', 'aria-label': '훈련 트랙' },
    TRACKS.map((t, i) =>
      h(
        'button',
        {
          class: 'track-row',
          style: `--c: ${TRACK_COLORS[i % TRACK_COLORS.length]}`,
          disabled: t.screen === null,
          onclick: () => t.screen && ctx.go(t.screen),
        },
        h('span', { class: 'track-no' }, String(i + 1).padStart(2, '0')),
        h('span', { class: 'track-main' }, h('span', { class: 'track-name' }, t.name), h('span', { class: 'track-desc' }, t.desc)),
        h('span', { class: 'track-side' }, h('span', { class: 'track-levels' }, t.levels), h('span', { class: 'track-state' }, t.screen ? 'PLAY' : `${t.stage}단계 예정`)),
      ),
    ),
  );

  const el = h(
    'div',
    { class: 'menu' },
    h(
      'header',
      { class: 'menu-hero' },
      h('div', { class: 'hero-mark' }, h('i'), h('i'), h('i'), h('i')),
      h('h1', {}, 'STACK', h('span', {}, 'DOJO')),
      h('p', {}, '파이네스부터 올 스핀까지, 레벨을 하나씩 올리는 블록 쌓기 수련장'),
    ),
    list,
  );
  return {
    el,
    mount() {
      list.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus();
    },
    destroy() {},
  };
}
