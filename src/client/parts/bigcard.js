// The big postcard drops onto the sand, two pins hold it down, and it leans towards the pointer.
import { $, $$, beach, gsap, onEnter } from '../beach.js';

export function createBigCard() {
  if (beach.still) return;
  for (const card of $$('[data-tilt]')) {
    const pins = $$('[data-pin]', card);
    const face = $('.big-card-face', card);
    const lean = gsap.getProperty(card, 'rotation');
    gsap.set(card, { opacity: 0 });
    gsap.set(pins, { opacity: 0 });

    onEnter(card, () => {
      const drop = gsap.timeline()
        .fromTo(card, { opacity: 0, y: -80, rotation: lean - 12, scale: 1.14 }, { opacity: 1, y: 0, rotation: lean + 2, scale: 1, duration: 0.6, ease: 'power2.in' })
        .add(() => beach.emit('thud'));
      pins.forEach((pin, i) => {
        drop
          .fromTo(pin, { opacity: 0, y: -54, scale: 1.7 }, { opacity: 1, y: 0, scale: 1, duration: 0.17, ease: 'power3.in' }, 0.74 + i * 0.24)
          .add(() => beach.emit('thud'))
          // Each pin pulls its corner straight.
          .to(card, { rotation: lean + (i ? 0 : 1), duration: 0.5, ease: 'elastic.out(1.1, 0.45)' }, '>');
      });
    });

    if (beach.coarse) continue;
    gsap.set(face, { transformPerspective: 1300 });
    const rx = gsap.quickTo(face, 'rotationX', { duration: 0.6, ease: 'power3' });
    const ry = gsap.quickTo(face, 'rotationY', { duration: 0.6, ease: 'power3' });
    card.addEventListener('pointermove', (e) => {
      const box = card.getBoundingClientRect();
      ry(((e.clientX - box.left) / box.width - 0.5) * 9);
      rx(-((e.clientY - box.top) / box.height - 0.5) * 8);
    });
    card.addEventListener('pointerleave', () => { rx(0); ry(0); });
  }
}
