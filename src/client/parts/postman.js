// The octopus below the postcards. It throws you the next one, waves at whoever comes close, and hides in its own ink when poked.
import { $, $$, beach, clamp, gsap, onEnter, placeIn } from '../beach.js';

export function createPostman(stage, crab) {
  if (beach.still) return;
  const walk = $('[data-walk]');

  for (const post of $$('[data-postman]')) {
    const [art, shade, cap, greet, toss, letter, ink, blush] = ['.thing-art', '.thing-shade', '.octopus-cap', '.octopus-greet', '.octopus-throw', '.octopus-letter', '.octopus-ink', '.octopus-blush'].map((s) => $(s, post));
    const pupils = $$('.octopus-pupil', post);
    const dark = Number(getComputedStyle(post.firstElementChild).getPropertyValue('--so')) || 0.36;
    let here = false;
    let greeted = -9;
    let next = 0;

    const puff = (count) => {
      const { x, y, w, h } = placeIn(post, walk);
      stage.fx.puff(x + w / 2, y + h * 0.86, 'walk', { count, power: 120, lift: 60 });
    };

    // ── arriving ──────────────────────────────────────────────────────────────────────────────
    gsap.set([art, shade], { opacity: 0 });
    onEnter(post, () => {
      gsap.timeline()
        .fromTo(art, { opacity: 0, y: 60, scale: 0.6, rotation: -10, transformOrigin: '50% 90%' }, { opacity: 1, y: 0, scale: 1, rotation: 0, duration: 0.7, ease: 'back.out(2)' })
        .to(shade, { opacity: dark, duration: 0.4 }, 0.2)
        .add(() => puff(16), 0.12)
        .add(hello, 0.75);
    }, (inside) => {
      here = inside;
      post.classList.toggle('is-away', !inside);
    });

    // ── manners ───────────────────────────────────────────────────────────────────────────────
    function hello() {
      if (beach.now - greeted < 3) return;
      greeted = beach.now;
      gsap.timeline()
        .to(greet, { rotation: 20, svgOrigin: '-28 -4', duration: 0.2, ease: 'power2.out' })
        .to(greet, { rotation: -14, duration: 0.17, repeat: 4, yoyo: true, ease: 'sine.inOut' })
        .to(greet, { rotation: 0, duration: 0.6, ease: 'elastic.out(1, 0.45)' })
        .to(cap, { y: -11, rotation: -15, svgOrigin: '-24 -80', duration: 0.26, ease: 'back.out(2.4)' }, 0.05)
        .to(cap, { y: 0, rotation: 0, duration: 0.5, ease: 'bounce.out' }, 0.85);
    }

    /** The letter flies off towards the cards, and there is always another one. */
    function deliver(way) {
      gsap.killTweensOf([toss, letter]);
      gsap.timeline()
        .set(letter, { x: 0, y: 0, rotation: 0, scale: 1, opacity: 1 })
        .to(toss, { rotation: 26, svgOrigin: '28 -4', duration: 0.13, ease: 'power2.out' })
        .to(toss, { rotation: -20, duration: 0.12, ease: 'power3.in' })
        .to(toss, { rotation: 0, duration: 0.8, ease: 'elastic.out(1, 0.4)' })
        .to(letter, { x: way * 210, y: -250, rotation: way * 380, scale: 0.8, transformOrigin: '50% 50%', duration: 0.85, ease: 'power2.out' }, 0.24)
        .to(letter, { opacity: 0, duration: 0.3, ease: 'none' }, 0.8)
        .set(letter, { x: 0, y: 12, rotation: 0, scale: 0 }, 1.2)
        .to(letter, { y: 0, scale: 1, opacity: 1, duration: 0.42, ease: 'back.out(2.6)' }, 1.22);
    }
    for (const arrow of $$('[data-turn]', post.closest('.section'))) arrow.addEventListener('click', () => deliver(Number(arrow.dataset.turn)));

    // ── a fright ──────────────────────────────────────────────────────────────────────────────
    post.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') hello(); });
    post.addEventListener('click', () => {
      gsap.killTweensOf([ink, art, blush]);
      beach.emit('snap');
      gsap.timeline()
        .fromTo(ink, { scale: 0.2, rotation: -20, opacity: 0.94, svgOrigin: '0 38' }, { scale: 1.55, rotation: 8, duration: 0.42, ease: 'expo.out' })
        .to(ink, { scale: 1.9, opacity: 0, duration: 1.9, ease: 'power1.in' }, 0.5)
        .set(art, { opacity: 1, scale: 1, rotation: 0, transformOrigin: '50% 90%' }, 0)
        .to(art, { keyframes: { y: [0, -34, 0], scaleX: [1, 0.94, 1.09, 1], scaleY: [1, 1.07, 0.9, 1] }, duration: 0.55, ease: 'power2.inOut' }, 0)
        .fromTo(blush, { opacity: 2 }, { opacity: 1, duration: 2.4, ease: 'power2.in' }, 0)
        .add(() => puff(12), 0.4);
    });

    // ── looking ───────────────────────────────────────────────────────────────────────────────
    const lookX = gsap.quickTo(pupils, 'x', { duration: 0.32, ease: 'power3' });
    const lookY = gsap.quickTo(pupils, 'y', { duration: 0.32, ease: 'power3' });
    beach.on('tick', () => {
      if (!here || beach.now < next) return;
      next = beach.now + 0.1;
      const box = post.getBoundingClientRect();
      const x = box.left + box.width * 0.48;
      const y = box.top + box.height * 0.43;
      const { pointer } = beach;
      const who = pointer.seen && pointer.type !== 'touch' ? pointer : crab?.state;
      if (!who) return;
      const far = Math.hypot(who.x - x, who.y - y) || 1;
      const reach = clamp(0, 1, far / 90) * 4;
      lookX(((who.x - x) / far) * reach);
      lookY(((who.y - y) / far) * reach);
      if (crab && Math.hypot(crab.state.x - x, crab.state.y - y) < 130 && beach.now - greeted > 9) hello();
    });
  }
}
