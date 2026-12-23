// The map: every section as a stop on the way to the sea. It is also the menu on small screens.
import { $, $$, beach, clamp, gsap } from '../beach.js';

export function createMap(tide) {
  const dialog = $('[data-map]');
  const open = $('[data-map-open]');
  if (!dialog?.showModal) return;
  open.hidden = false;
  const sheet = $('.map-sheet', dialog);
  const land = $('.map-land', dialog);
  const route = $('.map-route path', dialog);
  const stops = $$('li', dialog);
  const pawn = $('[data-map-crab]', dialog);
  let motion = null;

  /** How far along the route you are now, as a length of its path. */
  function progress() {
    const { sections } = tide.plan;
    let place = 0;
    if (beach.walking && beach.cam > -beach.h * 0.4) {
      const y = beach.cam + beach.h * 0.4;
      const i = Math.max(0, sections.findLastIndex((s) => s.y <= y));
      const s = sections[i];
      const between = i < sections.length - 1 ? clamp(0, 0.7, (y - s.y) / s.h - 0.25) : 0;
      place = stops.length - sections.length + i + between; // the cover comes first, if there is one
    }
    // Stops sit at even heights, so look for the height rather than the length.
    const wanted = ((place + 0.5) / stops.length) * 600;
    let lo = 0;
    let hi = route.getTotalLength();
    for (let k = 0; k < 18; k++) {
      const mid = (lo + hi) / 2;
      if (route.getPointAtLength(mid).y < wanted) lo = mid;
      else hi = mid;
    }
    return lo;
  }
  function stand(length, waddle = 0) {
    const p = route.getPointAtLength(length);
    gsap.set(pawn, { x: (p.x / 300) * land.offsetWidth, y: (p.y / 600) * land.offsetHeight, rotation: waddle });
  }

  function show() {
    motion?.kill();
    dialog.classList.remove('is-closing');
    dialog.showModal();
    tide.lenis?.stop();
    beach.emit('paper');
    const here = progress();
    if (beach.still) {
      stand(here);
      return;
    }
    const walk = { at: 0 };
    stand(0);
    motion = gsap.timeline()
      .fromTo(sheet, { autoAlpha: 0, y: 60, rotation: -7, scale: 0.86 }, { autoAlpha: 1, y: 0, rotation: 0, scale: 1, duration: 0.62, ease: 'back.out(1.35)', clearProps: 'transform,opacity,visibility' })
      .fromTo(stops, { autoAlpha: 0, scale: 0.6 }, { autoAlpha: 1, scale: 1, transformOrigin: '13px 50%', duration: 0.36, ease: 'back.out(2)', stagger: 0.04, clearProps: 'opacity,visibility,transform' }, 0.18)
      .to(walk, { at: here, duration: clamp(0.4, 1.5, here / 700), ease: 'power2.inOut', onUpdate: () => stand(walk.at, Math.sin(walk.at * 0.09) * 11), onComplete: () => stand(here) }, 0.4);
  }

  function hide() {
    if (!dialog.open) return;
    motion?.kill();
    const end = () => {
      dialog.close();
      dialog.classList.remove('is-closing');
      gsap.set([sheet, ...stops], { clearProps: 'all' });
      // The stops keep their place on the map in their style attribute.
      stops.forEach((stop, i) => { stop.style.cssText = places[i]; });
    };
    if (beach.still) {
      end();
      return;
    }
    dialog.classList.add('is-closing');
    motion = gsap.to(sheet, { autoAlpha: 0, y: 40, rotation: 4, scale: 0.92, duration: 0.24, ease: 'power2.in', onComplete: end });
  }
  const places = stops.map((stop) => stop.style.cssText);

  open.addEventListener('click', show);
  $('[data-map-close]', dialog).addEventListener('click', hide);
  dialog.addEventListener('cancel', (e) => {
    e.preventDefault();
    hide();
  });
  dialog.addEventListener('close', () => {
    if (!tide.washing) tide.lenis?.start();
  });
  dialog.addEventListener('click', (e) => { if (e.target === dialog) hide(); });
  beach.on('leave', () => {
    if (!dialog.open) return;
    tide.lenis?.start();
    hide();
  });
}
