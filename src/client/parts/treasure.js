// X marks the spot: the sand caves in, a hole opens, and a medal pops out.
import { $, $$, beach, gsap, onEnter, placeIn } from '../beach.js';

export function createTreasure(stage, drawings) {
  const walk = $('[data-walk]');
  const digs = $$('[data-dig]').map((li) => ({
    li,
    button: $('.dig-button', li),
    note: $('.dig-note', li),
    find: $('.dig-find', li),
    spot: $('.dig-spot', li),
    cross: drawings?.of($('[data-carve]', li)),
    hole: { v: 0, r: 0 },
    x: 0,
    y: 0,
    open: true,
  }));
  if (!digs.length) return;
  const set = stage.prints('walk');

  const upload = () => {
    const data = new Float32Array(digs.length * 12);
    digs.forEach((d, i) => data.set([d.x + 2, d.y + 9, 0, 0, 3, d.hole.v, i, 0, d.hole.r * 1.08, d.hole.r * 0.86, 0, 0], i * 12));
    set.upload(data, 35048);
  };
  const touch = (d) => {
    upload();
    stage.patch('walk', d.x - 74, d.y - 64, 148, 140);
  };
  beach.on('layout', () => {
    for (const d of digs) {
      const { x, y, w, h } = placeIn(d.spot, walk);
      d.x = x + w / 2;
      d.y = y + h / 2;
    }
    upload();
  });

  const state = (d, open) => {
    d.open = open;
    d.button.setAttribute('aria-expanded', String(open));
  };

  function dig(d) {
    if (d.open) return;
    state(d, true);
    d.motion?.kill();
    if (beach.still || stage.plain) {
      gsap.set(d.find, { autoAlpha: 1, y: 0, scale: 1, rotation: -6 });
      if (d.cross) d.cross.depth = 0;
      Object.assign(d.hole, { v: 0.95, r: 38 });
      touch(d);
      return;
    }
    const throwSand = (n, power) => {
      stage.fx.puff(d.x, d.y + 8, 'walk', { count: n, power, lift: 230, size: 2 });
      beach.emit('dig');
    };
    d.motion = gsap.timeline()
      .to(d.cross || {}, { depth: 0, duration: 0.34, ease: 'power2.in', onUpdate: () => touch(d) }, 0)
      .add(() => throwSand(14, 120), 0.06)
      .to(d.hole, { v: 0.95, r: 24, duration: 0.18, ease: 'power2.out', onUpdate: () => touch(d) }, 0.08)
      .add(() => throwSand(18, 160), 0.24)
      .to(d.hole, { r: 33, duration: 0.18, ease: 'power2.out', onUpdate: () => touch(d) }, 0.25)
      .add(() => throwSand(22, 190), 0.42)
      .to(d.hole, { r: 40, duration: 0.2, ease: 'power2.out', onUpdate: () => touch(d) }, 0.43)
      .fromTo(d.find, { autoAlpha: 0, y: 34, scale: 0.35, rotation: -64 }, { autoAlpha: 1, y: 0, scale: 1, rotation: -6, duration: 0.85, ease: 'back.out(2.3)' }, 0.46);
  }

  function bury(d) {
    if (!d.open) return;
    state(d, false);
    d.motion?.kill();
    if (beach.still || stage.plain) {
      gsap.set(d.find, { autoAlpha: 0 });
      d.hole.v = 0;
      if (d.cross) Object.assign(d.cross, { depth: 1, drawn: 1.01 });
      touch(d);
      return;
    }
    d.motion = gsap.timeline()
      .to(d.find, { autoAlpha: 0, y: 22, scale: 0.5, rotation: 20, duration: 0.24, ease: 'power2.in' })
      .add(() => { stage.fx.puff(d.x, d.y + 8, 'walk', { count: 12, power: 60, lift: 60 }); beach.emit('dig'); }, 0.16)
      .to(d.hole, { v: 0, duration: 0.42, ease: 'power1.inOut', onUpdate: () => touch(d) }, 0.18)
      .add(() => d.cross && drawings.draw(d.cross), 0.5);
  }

  digs.forEach((d, i) => {
    d.button.addEventListener('click', () => (d.open ? bury(d) : dig(d)));
    // Everything is open until we know how to close it. The first one shows how it works.
    if (beach.still || stage.plain) {
      if (d.cross) d.cross.depth = 0;
      d.open = false;
      dig(d);
      return;
    }
    state(d, false);
    if (i === 0) onEnter(d.li, () => gsap.delayedCall(1.15, () => dig(d)));
  });
}
