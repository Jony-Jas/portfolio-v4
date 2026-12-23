// The end of the walk: the bottle bobs, and now and then a big wave takes the signature, which is then written again.
import { $, beach, gsap } from '../beach.js';
import { swash } from '../gl/sea.js';

export function createEnding(stage, drawings) {
  const section = $('[data-sea]');
  const bottle = $('[data-bottle]');
  if (!section) return;
  stage.rise = 0;

  // ── the bottle ──
  const sail = { x: 0, y: 0, k: 0 };
  if (bottle && !beach.still && !stage.plain) {
    const glass = $('.thing', bottle);
    beach.on('tick', () => {
      if (!stage.water?.end) return;
      const t = beach.time;
      const lift = swash(bottle.offsetLeft, t);
      gsap.set(glass, { x: sail.x + Math.sin(t * 0.7) * 9, y: sail.y - lift * 13 + Math.sin(t * 1.9) * 3, rotation: Math.sin(t * 1.15) * 7 - 6 + sail.k * -14 });
    });
    stage.launch = () => gsap.timeline()
      .to(sail, { x: beach.w * 0.45, y: 90, k: 1, duration: 6.5, ease: 'power1.in' }, 0.5)
      .set(glass, { autoAlpha: 0 })
      .set(sail, { x: 0, y: 0, k: 0 }, '+=2')
      .to(glass, { autoAlpha: 1, duration: 1.2 });
    let next = 0;
    beach.on('tick', () => {
      if (!stage.water?.end || beach.now < next) return;
      next = beach.now + 1.3;
      const box = bottle.getBoundingClientRect();
      if (box.top < beach.h) stage.ripple(box.left + box.width / 2 + sail.x, box.top + box.height / 2 + sail.y + 6, 0.8);
    });
  }

  // ── the signature ──
  const signature = drawings?.of($('.signature-line', section));
  if (!signature || beach.still) return;
  let rest = 5; // the first wave comes a little sooner
  let washing = false;
  beach.on('tick', (dt) => {
    if (washing || !stage.water?.end || !signature.started || signature.drawn < 1 || beach.calm) return;
    rest += dt;
    if (rest < 13) return;
    // Wait until someone is not in the middle of writing a note.
    if (document.activeElement?.closest?.('[data-note]')) return;
    rest = 0;
    washing = true;
    const middle = signature.y + beach.tops.walk + signature.h / 2;
    const reach = stage.water.shore.origin[1] - middle + signature.h * 0.72;
    if (reach < 0 || reach > beach.h * 0.6) {
      washing = false;
      return;
    }
    gsap.timeline()
      .to(stage, { rise: reach, duration: 1.9, ease: 'power2.out' })
      .to(signature, { depth: 0, duration: 0.9, ease: 'power1.in', onUpdate: () => drawings.touch(signature) }, 0.9)
      .add(() => drawings.erase(signature))
      .to(stage, { rise: 0, duration: 2.4, ease: 'power1.inOut' }, 2.1)
      .add(() => {
        drawings.draw(signature, { stick: true });
        washing = false;
      }, '+=0.5');
  });
}
