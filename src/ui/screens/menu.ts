import { TRACKS } from '../../tracks';
import { h } from '../dom';
import { PIECE_COLORS } from '../theme';
import type { Screen, ScreenContext } from './types';

const TRACK_COLORS = [PIECE_COLORS.I, PIECE_COLORS.T, PIECE_COLORS.L, PIECE_COLORS.S, PIECE_COLORS.Z, PIECE_COLORS.O, PIECE_COLORS.J, PIECE_COLORS.X];

export function menuScreen(ctx: ScreenContext): Screen {
  const el = h(
    'div',
    { class: 'menu' },
    h('h1', {}, '오늘은 무엇을 수련할까요?'),
    h('p', { class: 'lead' }, '트랙을 골라 레벨을 하나씩 올려 가세요. 열리지 않은 트랙은 다음 단계에서 추가됩니다.'),
    h(
      'div',
      { class: 'tracks' },
      TRACKS.map((t, i) =>
        h(
          'button',
          {
            class: 'track',
            style: `--c: ${TRACK_COLORS[i % TRACK_COLORS.length]}`,
            disabled: t.screen === null,
            onclick: () => t.screen && ctx.go(t.screen),
          },
          h('h3', {}, t.name),
          h('p', {}, t.desc),
          h('div', { class: 'meta' }, h('span', {}, t.levels), t.screen ? h('span', { class: 'badge' }, '시작 →') : h('span', {}, '준비 중')),
        ),
      ),
    ),
  );
  return { el, mount() {}, destroy() {} };
}
