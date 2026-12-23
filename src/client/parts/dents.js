// Things press into the sand. Each [data-seat] leaves a dent, and moving the thing leaves the dent behind.
import { $$, beach, gsap, placeIn } from '../beach.js';

export function createDents(stage) {
  const worlds = Object.fromEntries($$('[data-world]').map((el) => [el.dataset.world, el]));
  const sets = {};
  const byThing = new Map();

  for (const el of $$('[data-seat]')) {
    const world = el.closest('[data-world]')?.dataset.world || (el.closest('.hero-afloat') ? 'hero' : null);
    if (!world) continue;
    const [shape, w, h] = el.dataset.seat.split(/\s+/);
    const s = (sets[world] ??= { set: stage.prints(world), list: [] });
    const dent = { el, world, kind: shape === 'box' ? 4 : 3, kw: Number(w), kh: Number(h), v: 1, x: 0, y: 0, hw: 0, hh: 0, a: 0, moved: false };
    byThing.set(el, dent);
    s.list.push(dent);
  }

  function upload(world) {
    const { set } = sets[world];
    // Something that is hidden on this screen has no size, and presses nothing in.
    const list = sets[world].list.filter((d) => d.hw > 0);
    const data = new Float32Array(list.length * 12);
    list.forEach((d, i) => data.set([d.x + 2, d.y + 3, d.a, 0, d.kind, d.v * 0.8, 0, 0, d.hw, d.hh, Math.min(d.hw, d.hh) * 0.3, 0], i * 12));
    set.upload(data, 35048);
  }

  function angle(el) {
    let a = 0;
    for (let n = el; n && n !== document.body; n = n.parentElement) {
      const t = getComputedStyle(n).transform;
      if (t && t !== 'none') {
        const m = new DOMMatrixReadOnly(t);
        a += Math.atan2(m.b, m.a);
      }
      if (n.dataset?.world) break;
    }
    return a;
  }

  function measure(d) {
    const { x, y, w, h } = placeIn(d.el, worlds[d.world]);
    d.x = x + w / 2;
    d.y = y + h / 2;
    d.a = angle(d.el);
    const scale = Number(getComputedStyle(d.el.parentElement).getPropertyValue('--scale')) || 1;
    d.hw = (d.el.offsetWidth * scale * d.kw) / 2;
    d.hh = (d.el.offsetHeight * scale * d.kh) / 2;
  }

  beach.on('layout', () => {
    for (const [world, { list }] of Object.entries(sets)) {
      list.forEach(measure);
      upload(world);
    }
  });

  const touch = (d) => {
    const r = Math.max(d.hw, d.hh) + 22;
    stage.patch(d.world, d.x - r, d.y - r, r * 2, r * 2);
  };

  return {
    of: (el) => byThing.get(el),
    /** Fill the old dent and press a new one where the thing lies now. */
    settle(el) {
      const d = byThing.get(el);
      if (!d) return;
      const { list } = sets[d.world];
      const old = { ...d };
      list.push(old);
      gsap.to(old, {
        v: 0, duration: 1.1, ease: 'power1.in',
        onUpdate() { upload(d.world); touch(old); },
        onComplete() { list.splice(list.indexOf(old), 1); upload(d.world); touch(old); },
      });
      measure(d);
      d.v = 0;
      gsap.to(d, { v: 1, duration: 0.16, onUpdate() { upload(d.world); touch(d); } });
    },
  };
}
