// A flag goes up each time the footprints pass a milestone.
import { $, $$, beach, gsap, placeIn } from '../beach.js';

export function createFlags(stage, steps) {
  if (beach.still) return;
  const walk = $('[data-walk]');
  const flags = $$('[data-milestone]').map((li) => ({ flag: $('.thing-flag', li), pole: $$('.thing-flag svg', li), words: $('.milestone-words', li), up: false, mirrored: false, x: 0, y: 0 }));
  if (!flags.length) return;
  for (const f of flags) {
    gsap.set(f.pole, { transformOrigin: '15% 94%', scaleY: 0, opacity: 0 });
    gsap.set(f.words, { opacity: 0, y: 14 });
  }
  beach.on('layout', () => {
    for (const f of flags) {
      const { x, y, w, h } = placeIn(f.flag, walk);
      f.mirrored = getComputedStyle(f.flag).transform.startsWith('matrix(-1');
      f.x = x + w * (f.mirrored ? 0.85 : 0.15);
      f.y = y + h * 0.93;
    }
  });
  beach.on('tick', () => {
    if (!beach.walking) return;
    const walker = steps.total ? steps.walker() : null;
    const reached = Math.max(walker ? walker.y + 30 : 0, beach.cam + beach.h * 0.6);
    for (const f of flags) {
      if (f.up || reached < f.y || f.y > beach.cam + beach.h * 0.92) continue;
      f.up = true;
      const [shade, art] = f.pole;
      gsap.timeline()
        .set(shade, { opacity: 0.26 })
        .set(art, { opacity: 1 })
        .fromTo(f.pole, { scaleY: 0, rotation: -14 }, { scaleY: 1, rotation: 0, duration: 1.15, ease: 'elastic.out(1, 0.5)' }, 0)
        .to(f.words, { opacity: 1, y: 0, duration: 0.5, ease: 'power3.out' }, 0.14);
      stage.fx.puff(f.x, f.y, 'walk', { count: 14, power: 90, lift: 130 });
      beach.emit('thud');
    }
  });
}
