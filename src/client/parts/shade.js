// Shadows of things you never see: a palm swaying behind you, and a gull passing over now and then.
// Also pauses the pictures nobody is looking at.
import { $, $$, beach, config, gsap, onEnter } from '../beach.js';

export function createShade() {
  for (const picture of $$('.scene')) {
    const frame = picture.parentElement;
    frame.classList.add('is-away');
    onEnter(frame, null, (inside) => frame.classList.toggle('is-away', !inside));
  }

  for (const palm of $$('[data-palm]')) {
    if (beach.still) continue;
    const sway = $$('.frond', palm).map((frond, i) =>
      gsap.fromTo(frond, { rotation: '-=2' }, { rotation: `+=${i % 2 ? 5 : 4}`, duration: 3.4 + i * 0.6, yoyo: true, repeat: -1, ease: 'sine.inOut', paused: true }));
    let near = false;
    const run = () => sway.forEach((t) => (near && !beach.calm ? t.play() : t.pause()));
    onEnter(palm, null, (inside) => { near = inside; run(); });
    beach.on('calm', run);
  }

  const gull = $('[data-gull]');
  if (!gull || beach.still || !config.gull) return;
  const wings = $$('.gull-wing', gull);
  gsap.set(gull, { autoAlpha: 0 });
  gsap.set(wings, { transformOrigin: '50% 100%' });

  function pass() {
    const left = Math.random() < 0.5;
    const y = beach.h * (0.08 + Math.random() * 0.5);
    gsap.fromTo(wings, { scaleY: 1 }, { scaleY: 0.58, duration: 0.23, yoyo: true, repeat: 11, ease: 'sine.inOut' });
    gsap.timeline({ onComplete: wait })
      .set(gull, { x: left ? -340 : beach.w + 80, y, rotation: left ? 9 : -9, scaleX: left ? 1 : -1, autoAlpha: 1 })
      .to(gull, { x: left ? beach.w + 80 : -340, y: y + beach.h * 0.2, duration: 3.4, ease: 'none' })
      .add(() => beach.emit('gull', true), 0.4)
      .add(() => beach.emit('gull', false), 2.8)
      .set(gull, { autoAlpha: 0 });
  }
  function wait() {
    gsap.delayedCall(24 + Math.random() * 26, () => {
      if (document.hidden || beach.calm || beach.under || $('dialog[open]')) wait();
      else pass();
    });
  }
  wait();
  return { pass };
}
