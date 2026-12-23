// Postcards sit in a row you can swipe. The arrows in the sand turn them, the postmark lands with a thump.
import { $, $$, beach, gsap, onEnter } from '../beach.js';

export function createCards(drawings) {
  for (const row of $$('[data-cards]')) {
    const section = row.closest('.section');
    const cards = $$('[data-card]', row);
    const turns = $$('[data-turn]', section);

    // An arrow with nowhere to go is smoothed over, and drawn again as soon as it has.
    const arrows = turns.map((t) => [t, drawings?.of($('[data-carve]', t))]).filter(([, d]) => d);
    let sketched = false;
    function sketch() {
      for (const [t, d] of sketched ? arrows : []) {
        if (t.disabled) drawings.smooth(d);
        else if (!d.started) drawings.draw(d);
      }
    }
    if (arrows.length) onEnter(turns[0].parentElement, () => { sketched = true; sketch(); });

    const step = () => (cards[1] ? cards[1].offsetLeft - cards[0].offsetLeft : row.clientWidth);
    function check() {
      const end = row.scrollWidth - row.clientWidth;
      const still = end < 8;
      for (const t of turns) {
        t.disabled = still || (Number(t.dataset.turn) < 0 ? row.scrollLeft < 8 : row.scrollLeft > end - 8);
        t.closest('.cards-turn').hidden = still;
      }
      sketch();
    }
    for (const t of turns) {
      t.addEventListener('click', () => {
        row.scrollBy({ left: step() * Number(t.dataset.turn), behavior: beach.still ? 'auto' : 'smooth' });
        beach.emit('paper');
      });
    }
    row.addEventListener('scroll', check, { passive: true });
    beach.on('layout', check);
    check();

    if (beach.still) continue;
    const marks = cards.map((c) => $('.postmark', c));
    gsap.set(marks, { opacity: 0 });
    gsap.set(cards, { opacity: 0 });
    onEnter(row, () => {
      cards.forEach((card, i) => {
        const lean = parseFloat(card.style.getPropertyValue('--lean')) || 0;
        gsap.timeline({ delay: i * 0.14 })
          .fromTo(card, { opacity: 0, x: 190, rotation: lean + 7 }, { opacity: 1, x: 0, rotation: lean, duration: 0.85, ease: 'power3.out' })
          .fromTo(marks[i], { opacity: 0, scale: 1.9, rotation: 14 }, { opacity: 0.72, scale: 1, rotation: -9, duration: 0.2, ease: 'power4.in', onComplete: () => beach.emit('thud') }, 0.72)
          .to(card, { keyframes: { y: [0, 5, 0], rotation: [lean, lean + 0.7, lean] }, duration: 0.3, ease: 'power2.out', clearProps: 'transform,opacity' }, 0.92);
      });
    });
  }
}
