// What everything on the beach shares: sizes, clock, scroll, pointer, and who may move.
import gsap from 'gsap';

export const root = document.documentElement;
export const $ = (selector, from = document) => from.querySelector(selector);
export const $$ = (selector, from = document) => [...from.querySelectorAll(selector)];
export const clamp = (lo, hi, x) => Math.min(hi, Math.max(lo, x));
export const mix = (a, b, k) => a + (b - a) * k;
export const smooth = (a, b, x) => {
  const t = clamp(0, 1, (x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
/** Frame-rate independent easing towards a target. */
export const ease = (now, target, speed, dt) => target + (now - target) * Math.exp(-speed * dt);

export const config = JSON.parse($('#beach').textContent);

/** The way to the cover's sea, which lies to the top right. */
export const SEAWARD = [0.754, -0.657];

export const beach = {
  w: root.clientWidth,
  h: innerHeight,
  u: 14.4, // the cover's size unit in px
  compact: false, // the cover for phones and low windows, where the portrait makes room for the words
  dry: [innerWidth * 0.85, innerHeight * 0.17], // the point on the compact cover that lies closest to the sea and still has to stay dry
  now: 0, // seconds since the page opened
  time: 0, // the sea's own clock, which stops when the sea is calmed
  dt: 0.016,
  still: matchMedia('(prefers-reduced-motion: reduce)').matches,
  coarse: matchMedia('(pointer: coarse)').matches,
  flat: false, // no WebGL: plain sand, plain lines
  calm: false,
  flows: false, // the wave turns the page between the cover and the walk
  walking: false, // the wave has turned the page (always true without a wave)
  scroll: 0, // px
  speed: 0, // px per second
  cam: 0, // how far down the beach the top of the screen is
  tops: { hero: 0, walk: 0 }, // where each world starts on the screen
  pointer: { x: innerWidth * 0.6, y: innerHeight * 0.56, seen: false, down: false, type: 'mouse' },
};

/** Small event hub: beach.on('tick', fn), beach.emit('tick', …) */
const hub = new Map();
beach.on = (name, fn) => {
  if (!hub.has(name)) hub.set(name, new Set());
  hub.get(name).add(fn);
  return () => hub.get(name).delete(fn);
};
beach.emit = (name, ...args) => {
  for (const fn of hub.get(name) || []) fn(...args);
};

const follow = (e) => {
  const p = beach.pointer;
  p.x = e.clientX;
  p.y = e.clientY;
  p.type = e.pointerType || 'mouse';
  p.seen = true;
};
addEventListener('pointermove', follow, { passive: true });
addEventListener('pointerdown', (e) => {
  follow(e);
  beach.pointer.down = true;
}, { passive: true });
for (const name of ['pointerup', 'pointercancel', 'blur']) {
  addEventListener(name, () => { beach.pointer.down = false; }, { passive: true });
}

/**
 * Runs `fn` once when an element is really in view: on screen, and not under the wave.
 * `onChange` hears every time it comes or goes.
 */
const waiting = new Set();
let isUnderWater = () => false;
export const waitForWater = (test) => { isUnderWater = test; };

const io = new IntersectionObserver((entries) => {
  for (const entry of entries) {
    for (const w of waiting) {
      if (w.el !== entry.target) continue;
      w.inside = entry.isIntersecting;
      w.onChange?.(entry.isIntersecting);
    }
  }
}, { rootMargin: '0px 0px -12% 0px' });

/* Reveals start from opacity 0, never from `visibility: hidden`: the Tab key and screen readers must reach them. */
export function onEnter(el, fn, onChange) {
  waiting.add({ el, fn, onChange, inside: false, walk: !!el.closest('[data-walk], [data-afloat]') });
  // Observing again makes the observer report again, so late listeners hear about it too.
  io.unobserve(el);
  io.observe(el);
}

beach.on('tick', () => {
  for (const w of waiting) {
    const { el } = w;
    if (!w.inside || !w.fn) continue;
    if (w.walk && !beach.walking) continue;
    const box = el.getBoundingClientRect();
    if (box.top > beach.h * 0.94 || box.bottom < 0) continue;
    if (isUnderWater(box.left + box.width / 2, box.top + box.height / 2)) continue;
    const { fn } = w;
    w.fn = null;
    if (!w.onChange) waiting.delete(w);
    fn(el);
  }
});

/** Where an element sits inside its world (the cover or the walk), in px. */
export function placeIn(el, world) {
  const a = el.getBoundingClientRect();
  const b = world.getBoundingClientRect();
  return { x: a.left - b.left, y: a.top - b.top, w: a.width, h: a.height };
}

export { gsap };
