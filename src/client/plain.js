// Stands in for the stage when there is no WebGL: same methods, no sand and no sea.
import { $, root } from './beach.js';

export function createPlainStage() {
  root.classList.add('flat');
  root.classList.remove('flows');
  // A canvas that was opened and never painted stays black, so a fresh one takes its place.
  const sand = $('[data-sand]');
  sand?.replaceWith(sand.cloneNode());
  const nothing = () => {};
  return {
    plain: true,
    fx: { puff: nothing, splash: nothing, dust: nothing, bubble: nothing, footfall: nothing, school: nothing, resize: nothing },
    drawings: new Set(),
    dents: new Set(),
    pressed: {},
    wet: { all: 0 },
    shores: { hero: () => null, corner: () => null, sea: () => null },
    water: null,
    resize: nothing,
    render: nothing,
    refresh: nothing,
    patch: nothing,
    setWater: nothing,
    ripple: nothing,
    depth: () => -9999,
    cover: () => Infinity,
    leave: () => 0,
    small: () => innerWidth < 761,
    prints: () => ({ upload: nothing, count: 0 }),
  };
}
