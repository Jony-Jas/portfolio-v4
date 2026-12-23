// What the wave picks up on its way in: umbrella, sunscreen, flip-flops. Scroll back and it brings them home.
import { $, $$, beach, ease, placeIn } from '../beach.js';

export function createAfloat(stage) {
  const hero = $('.hero');
  const things = $$('[data-float]').map((el, i) => {
    const [k, turn] = el.dataset.float.split(/\s+/).map(Number);
    return { el, k, turn, i, base: parseFloat(getComputedStyle(el).getPropertyValue('--turn')) || 0, x: 0, y: 0, carry: 0, moved: false };
  });
  if (!hero || !things.length) return;

  beach.on('layout', () => {
    for (const t of things) {
      const { x, y, w, h } = placeIn(t.el, hero);
      if (!t.moved) Object.assign(t, { x: x + w / 2, y: y + h / 2 });
    }
  });

  /** Where the water takes something that started at x, y: [dx, dy, degrees]. */
  stage.carry = (t, dt) => {
    const flood = stage.water?.flood || 0;
    const deep = flood > 0 || t.carry > 0.5 ? stage.depth(t.x, t.y) : -99;
    const target = Math.max(0, deep + 10) * (t.k || 0.9);
    t.carry = Math.abs(target - t.carry) < 0.3 ? target : ease(t.carry, target, 6, dt);
    if (t.carry < 0.4) return null;
    const [nx, ny] = stage.water?.shore.normal || [0.75, -0.65];
    const float = Math.min(1, t.carry / 60);
    const bob = Math.sin(beach.now * 1.7 + (t.i || 0) * 2.1) * float;
    return [-nx * t.carry + bob * 7, -ny * t.carry + bob * 5, (t.turn || 60) * (t.carry / 520) + bob * 5];
  };

  /** Where the stick lies once the name is written, or null where there is no room for it. */
  stage.restingPlace = () => {
    if (beach.compact) return null;
    const edge = Math.max(0, beach.w / 2 - 50 * beach.u);
    const extra = hero.offsetHeight - 62.5 * beach.u;
    // Clear of the links, which are wider on some screens and in some words than in others.
    const links = $('.hero-actions', hero)?.lastElementChild;
    const link = links && placeIn(links, hero);
    const x = Math.max(edge + 38.5 * beach.u, link ? link.x + link.w + 1.2 * beach.u : 0);
    const y = 41 * beach.u + extra * 0.36;
    // Its other end may not lie across the portrait or the rays around it.
    const { r, x: faceX, y: faceY } = stage.pressed;
    const crosses = r > 0 && Math.hypot(x + 181 - faceX, y - 35 - faceY) < r * 1.28;
    return crosses || x > edge + 46 * beach.u ? null : { x, y, tilt: 41 };
  };

  const still = (t) => {
    t.el.style.translate = '';
    t.el.style.setProperty('--turn', `${t.base}deg`);
  };
  // While you walk the cover is out of sight, so nothing stays stretched out beyond the screen.
  // Each thing remembers how far the water took it, for when you come back.
  beach.on('turn', (walking) => { if (walking) things.forEach(still); });

  beach.on('tick', (dt) => {
    if (beach.walking && beach.flows) return;
    for (const t of things) {
      const to = stage.carry(t, dt);
      if (!to) {
        if (t.moved) {
          still(t);
          t.moved = false;
        }
        continue;
      }
      t.moved = true;
      t.el.style.translate = `${to[0].toFixed(1)}px ${to[1].toFixed(1)}px`;
      t.el.style.setProperty('--turn', `${(t.base + to[2]).toFixed(1)}deg`);
    }
  });
}
