// Surfboards slide in over the sand, and lean towards the pointer.
import { $, $$, beach, gsap, onEnter, placeIn } from '../beach.js';

export function createBoards(stage) {
  if (beach.still) return;
  const walk = $('[data-walk]');

  function slide(board, side, lean) {
    const { x, y, w, h } = placeIn(board, walk);
    gsap.fromTo(board, { opacity: 1, xPercent: 70 * side, rotation: lean + side * 9 }, {
      xPercent: 0, rotation: lean, duration: 1.05, ease: 'power3.out',
      onStart: () => beach.emit('paper'),
    });
    // It ploughs a little sand up where it comes to rest.
    gsap.delayedCall(0.42, () => {
      const nose = side < 0 ? x + w : x;
      stage.fx.puff(nose, y + h / 2, 'walk', { count: 18, power: 170, dir: side < 0 ? 0 : Math.PI, spread: 0.7, lift: 120 });
      beach.emit('thud');
    });
  }

  function tiltWithPointer(board) {
    if (beach.coarse) return;
    const rx = gsap.quickTo(board, 'rotationX', { duration: 0.5, ease: 'power3' });
    const ry = gsap.quickTo(board, 'rotationY', { duration: 0.5, ease: 'power3' });
    gsap.set(board, { transformPerspective: 1400 });
    board.addEventListener('pointermove', (e) => {
      const box = board.getBoundingClientRect();
      ry(((e.clientX - box.left) / box.width - 0.5) * 5);
      rx(-((e.clientY - box.top) / box.height - 0.5) * 12);
    });
    board.addEventListener('pointerleave', () => { rx(0); ry(0); });
  }

  for (const list of $$('.boards')) {
    $$('[data-board]', list).forEach((board, i) => {
      const lean = parseFloat(board.style.getPropertyValue('--lean')) || 0;
      gsap.set(board, { opacity: 0, rotation: lean });
      onEnter(board, () => slide(board, i % 2 ? 1 : -1, lean));
      tiltWithPointer(board);
    });
  }
}
