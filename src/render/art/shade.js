// Shadows of things that are never on screen: a palm behind you, and a gull above you.
import { frond } from './scenes.js';

export const shadeDefs = `<g id="frond-a">${frond([0, 0], -4, 560, 34, 'currentColor', 5, 0.3)}</g><g id="frond-b">${frond([0, 0], 6, 520, -30, 'currentColor', 12, 0.33)}</g>`;

/** Leaves reaching in from a corner. side: "left" or "right" */
export const palm = (side = 'right') => {
  const angles = side === 'right' ? [98, 126, 152, 181] : [82, 52, 24, -2];
  return `<div class="palm palm-${side}" data-palm aria-hidden="true">${angles.map((a, i) => `<svg class="frond" viewBox="-10 -180 600 460" style="--a:${a}deg;--k:${[0.86, 1, 1.06, 0.9][i]}" focusable="false"><use href="#frond-${(side === 'right') === !!(i % 2) ? 'a' : 'b'}"/></svg>`).join('')}</div>`;
};

/** Seen from below, flying to the right. */
export const gull = () => {
  const wing = 'M30 -8C40 -36 38 -62 22 -88C10 -106 -12 -124 -44 -140C-34 -118 -26 -104 -20 -86C-13 -62 -14 -34 -24 -8Z';
  return `<div class="gull" data-gull aria-hidden="true"><svg viewBox="-150 -150 300 300" focusable="false"><path class="gull-wing" d="${wing}"/><g transform="scale(1 -1)"><path class="gull-wing" d="${wing}"/></g><path d="M-52 0C-34 -13 14 -17 50 -9C64 -8 72 -4 84 0C72 4 64 8 50 9C14 17 -34 13 -52 0Z"/><path d="M-44 0L-86 -19C-80 -7 -80 7 -86 19Z"/></svg></div>`;
};
