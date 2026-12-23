// Photos fall on the sand. With a mouse you can pick them up and throw them about.
import { Draggable } from 'gsap/Draggable';
import { InertiaPlugin } from 'gsap/InertiaPlugin';
import { $, $$, beach, gsap, onEnter, placeIn } from '../beach.js';

gsap.registerPlugin(Draggable, InertiaPlugin);

export function createSnaps(stage) {
  const walk = $('[data-walk]');
  for (const list of $$('[data-snaps]')) {
    const snaps = $$('[data-snap]', list);
    const turn = (el) => parseFloat(el.style.getPropertyValue('--turn')) || 0;
    const puff = (el) => {
      const { x, y, w, h } = placeIn(el, walk);
      stage.fx.puff(x + w / 2, y + h * 0.9, 'walk', { count: 10, power: 120, lift: 50 });
    };

    if (!beach.still) {
      gsap.set(snaps, { opacity: 0 });
      onEnter(list, () => {
        snaps.forEach((el, i) => {
          gsap.fromTo(el, { opacity: 0, y: -70, scale: 1.32, rotation: turn(el) + (i % 2 ? 22 : -22) }, {
            opacity: 1, y: 0, scale: 1, rotation: turn(el), duration: 0.62, delay: i * 0.12, ease: 'power2.in',
            onComplete() {
              puff(el);
              beach.emit('thud');
              gsap.fromTo(el, { scale: 0.975 }, { scale: 1, duration: 0.3, ease: 'back.out(3)' });
            },
          });
        });
      });
    }

    let top = 10;
    if (beach.coarse) {
      // A tap picks one out of the pile. Dragging would fight with scrolling.
      snaps.forEach((el) => el.addEventListener('click', () => {
        el.style.zIndex = ++top;
        if (!beach.still) gsap.fromTo(el, { scale: 1 }, { keyframes: { scale: [1, 1.07, 1], rotation: [turn(el), turn(el) * -0.4, turn(el)] }, duration: 0.6, ease: 'power2.inOut' });
      }));
      continue;
    }
    Draggable.create(snaps, {
      type: 'x,y',
      bounds: list,
      edgeResistance: 0.7,
      inertia: !beach.still,
      throwResistance: 2600,
      minimumMovement: 3,
      cursor: 'grab',
      activeCursor: 'grabbing',
      onPress() {
        this.target.style.zIndex = ++top;
        this.target.classList.add('is-held');
        beach.emit('paper');
      },
      onDrag() {
        if (beach.still) return;
        gsap.to(this.target, { rotation: turn(this.target) + gsap.utils.clamp(-14, 14, this.deltaX * 1.3), duration: 0.3, overwrite: 'auto' });
      },
      onRelease() {
        this.target.classList.remove('is-held');
        puff(this.target);
        beach.emit('thud');
        if (!beach.still) gsap.to(this.target, { rotation: turn(this.target) + (Math.random() - 0.5) * 10, duration: 0.7, ease: 'power3.out' });
      },
    });
  }
}
