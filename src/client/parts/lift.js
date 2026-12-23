// Shells, starfish and the rest: hover lifts them, dragging moves them, letting go drops them in the sand.
import { Draggable } from 'gsap/Draggable';
import { $, $$, beach, gsap, placeIn } from '../beach.js';

gsap.registerPlugin(Draggable);

export function createLift(stage, dents) {
  // On touch screens a drag is a scroll, so there things stay where they are.
  if (!beach.coarse) {
    const walk = $('[data-walk]');
    for (const el of $$('.prop[data-lift]')) {
      const css = getComputedStyle(el);
      const turn = parseFloat(css.getPropertyValue('--turn')) || 0;
      const scale = parseFloat(css.getPropertyValue('--scale')) || 1;
      gsap.set(el, { xPercent: -50, yPercent: -50, x: 0, y: 0, rotation: turn, scale });
      Draggable.create(el, {
        type: 'x,y',
        cursor: 'grab',
        activeCursor: 'grabbing',
        minimumMovement: 3,
        onPress() {
          el.classList.add('is-lifted');
          beach.emit('snap');
        },
        onRelease() { el.classList.remove('is-lifted'); },
        onDragEnd() {
          if (!beach.still) gsap.to(el, { rotation: `+=${(Math.random() - 0.5) * 50}`, duration: 0.24, ease: 'power2.in' });
          gsap.delayedCall(0.26, () => {
            const { x, y, w, h } = placeIn(el, walk);
            stage.fx.puff(x + w / 2, y + h * 0.7, 'walk', { count: 14, power: 90, lift: 70 });
            beach.emit('thud');
            dents.settle($('.thing', el));
          });
        },
      });
    }
  }

  // Holding a shell to your ear: it hums, so it shivers a little.
  if (beach.still) return;
  for (const shell of $$('[data-shell]')) {
    const body = $('.shell-body', shell);
    let hum = null;
    const start = () => {
      hum?.kill();
      hum = gsap.timeline()
        .to(body, { rotation: -9, y: -8, scale: 1.06, duration: 0.3, ease: 'back.out(2.4)' })
        .to(body, { rotation: 7, duration: 0.16, yoyo: true, repeat: 5, ease: 'sine.inOut' })
        .to(body, { rotation: -3, duration: 0.5, ease: 'elastic.out(1, 0.4)' });
    };
    const stop = () => {
      hum?.kill();
      gsap.to(body, { rotation: 0, y: 0, scale: 1, duration: 0.6, ease: 'elastic.out(1, 0.5)' });
    };
    shell.addEventListener('pointerenter', start);
    shell.addEventListener('pointerleave', stop);
  }
}
