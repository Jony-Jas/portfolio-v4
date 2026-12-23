// The header: gets out of the way when you walk down, comes back when you look up.
import { $, beach, root } from '../beach.js';

export function createBar(tide, stage) {
  const bar = $('[data-bar]');
  const buoy = $('.logo', bar);
  const calm = $('[data-calm]');
  let shy = false;
  let walking = false;
  let travelled = 0;

  calm.hidden = beach.still || beach.flat;
  calm.addEventListener('click', () => {
    beach.calm = !beach.calm;
    calm.setAttribute('aria-pressed', String(beach.calm));
    root.classList.toggle('is-calm', beach.calm);
    beach.emit('calm', beach.calm);
  });

  // The logo is a lifebuoy. When the wave gets to it, it floats.
  let afloat = false;
  beach.on('tick', () => {
    const now = !!stage.water && !beach.still && stage.depth(40, 44) > 10;
    if (now === afloat) return;
    afloat = now;
    buoy.classList.toggle('is-afloat', now);
  });

  let was = 0;
  beach.on('tick', () => {
    const now = beach.walking && (beach.flows ? beach.scroll > tide.plan.start - beach.h * 0.12 || tide.washing : beach.cam > -beach.h * 0.6);
    if (now !== walking) {
      walking = now;
      bar.classList.toggle('is-walking', now);
    }
    const moved = beach.scroll - was;
    was = beach.scroll;
    if (!moved || Math.abs(moved) > beach.h) return;
    travelled = Math.sign(moved) === Math.sign(travelled) ? travelled + moved : moved;
    const hide = travelled > 60 ? true : travelled < -24 ? false : shy;
    if (hide === shy) return;
    shy = hide;
    bar.classList.toggle('is-shy', shy);
  });
}
