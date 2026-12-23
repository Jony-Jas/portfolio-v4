// What floats at the end of the beach: the copyright, and the way back to the shore. The words are cut into the wood.
// Everything bobs, gives way to your pointer, and tips when the crab climbs on.
import { $, $$, beach, clamp, ease, gsap, root, smooth } from '../beach.js';
import { distances, engrave, outline } from '../engrave.js';
import { createWash } from '../gl/wash.js';
import { swash } from '../gl/sea.js';
import { rgb } from '../gl/gl.js';

const ROOM = 66; // px of sea around a thing that belong to it: foam, rings, shadow

export function createAdrift(stage, crab) {
  const foot = $('.sea-foot');
  if (!foot) return;
  for (const el of $$('[data-year]', foot)) el.textContent = new Date().getFullYear();
  const canvas = $('[data-wash]', foot);
  const things = $$('.adrift', foot).map((el, i) => {
    const base = parseFloat(getComputedStyle(el).getPropertyValue('--turn')) || 0;
    return {
      el, i, base, turn: base, x: 0, y: 0, dx: 0, dy: 0, w: 1, h: 1, part: [0, 0, 1, 1],
      px: 0, py: 0, pa: 0, vx: 0, vy: 0, va: 0, // where a push has taken it, and how fast it goes
      load: 0, tip: 0, crewed: false, // who is on it
      gives: el.matches('a') ? 0.35 : 1, // a link does not run away from the hand that is about to press it
    };
  });

  // ── once: cut the words, and chart the outlines for the sea ─────────────────────────────────
  let wash = null;
  let ready = false;
  let seen = false;
  const feel = new OffscreenCanvas(1, 1).getContext('2d');

  /** How far every point around a thing is from its edge. Half a pixel is one step, 128 is the edge itself. */
  function chart(s) {
    const box = s.el.getBoundingClientRect();
    const w = Math.ceil(box.width) + ROOM * 2;
    const h = Math.ceil(box.height) + ROOM * 2;
    const pen = new OffscreenCanvas(w, h).getContext('2d', { willReadFrequently: true });
    const here = new DOMMatrix([1, 0, 0, 1, ROOM - box.left, ROOM - box.top]);
    for (const shape of $$('[data-name="edge"], [data-name="side"]', s.el)) {
      pen.setTransform(here.multiply(shape.getScreenCTM()));
      pen.fill(outline(shape));
    }
    const picture = pen.getImageData(0, 0, w, h);
    const [inner, outer] = [distances(picture), distances(picture, true)];
    const pixels = new Uint8Array(w * h);
    for (let i = 0; i < pixels.length; i++) pixels[i] = clamp(0, 255, 128 + (outer[i] > 0 ? outer[i] : -inner[i]) * 2);
    const edge = $('[data-name="edge"]', s.el);
    s.path = new Path2D(edge.getAttribute('d'));
    s.toArt = DOMMatrix.fromMatrix(edge.getScreenCTM()).inverse().multiply(new DOMMatrix([1, 0, 0, 1, box.left, box.top]));
    return { pixels, w, h };
  }

  function prepare() {
    foot.classList.add('is-straight'); // nothing is turned while it is measured
    const ratio = Math.min(2, Math.max(1.5, devicePixelRatio || 1));
    for (const host of $$('.engraved', foot)) {
      engrave(host, ratio);
      host.classList.add('is-cut');
    }
    const height = foot.offsetHeight + ROOM;
    canvas.style.height = `${height}px`;
    const home = canvas.getBoundingClientRect();
    for (const s of things) {
      const box = s.el.getBoundingClientRect();
      Object.assign(s, { x: box.left - home.left + box.width / 2, y: box.top - home.top + box.height / 2, w: box.width, h: box.height });
    }
    if (!stage.plain) {
      const css = getComputedStyle(root);
      const tone = (name) => rgb(css.getPropertyValue(`--${name}`).trim());
      wash ??= createWash(canvas, { foam: tone('foam'), ink: tone('navy') });
      const parts = things.map(chart);
      const wide = parts.reduce((sum, p) => sum + p.w, 0);
      const tall = Math.max(...parts.map((p) => p.h));
      const all = new Uint8Array(wide * tall).fill(255);
      let left = 0;
      parts.forEach((p, i) => {
        for (let y = 0; y < p.h; y++) all.set(p.pixels.subarray(y * p.w, (y + 1) * p.w), y * wide + left);
        things[i].part = [left, 0, p.w / 2, p.h / 2];
        left += p.w;
      });
      wash?.resize(home.width, height, ratio);
      wash?.chart(all, wide, tall);
    }
    foot.classList.remove('is-straight');
    ready = true;
    move(0.016);
  }

  const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 60));
  let waiting = false;
  function soon() {
    if (waiting) return;
    waiting = true;
    idle(async () => {
      await document.fonts?.ready;
      waiting = false;
      try {
        prepare();
      } catch (error) {
        foot.classList.remove('is-straight');
        console.warn('The words could not be cut into the wood, showing them printed instead.', error);
      }
    }, { timeout: 1000 });
  }
  // It takes a moment, so it happens when someone on the walk stands still, or at the latest when the end is near.
  let rest = 0;
  const wait = beach.on('tick', (dt) => {
    rest = beach.walking && !beach.speed && !stage.water?.ebb ? rest + dt : 0;
    if (rest < 0.8 && root.scrollHeight - innerHeight - beach.scroll > beach.h * 2.5) return;
    wait();
    soon();
  });
  beach.on('layout', () => { if (ready) soon(); });
  new IntersectionObserver(([entry]) => { seen = entry.isIntersecting; }, { rootMargin: '80px' }).observe(foot);

  // ── always: how they lie in the water ───────────────────────────────────────────────────────
  let hand = [0, 0];

  function move(dt) {
    const t = beach.time;
    const p = beach.pointer;
    const push = p.seen && (p.type !== 'touch' || p.down) ? [clamp(-900, 900, (p.x - hand[0]) / dt), clamp(-900, 900, (p.y - hand[1]) / dt)] : [0, 0];
    hand = [p.x, p.y];
    const home = canvas.getBoundingClientRect();
    if (!beach.still) {
      for (const s of things) {
        // The hand pushes water, and the water pushes the wood.
        const far = Math.hypot((p.x - home.left - s.x - s.dx) / (s.w / 2 + 50), (p.y - home.top - s.y - s.dy) / (s.h / 2 + 50));
        const near = Math.max(0, 1 - far);
        s.vx += push[0] * near * dt * 2.4 * s.gives - (s.px * 7 + s.vx * 1.9) * dt;
        s.vy += push[1] * near * dt * 1.8 * s.gives - (s.py * 9 + s.vy * 2.2) * dt;
        s.va += (push[1] * ((p.x - home.left - s.x) / s.w) * near * 0.5 - s.pa * 11 - s.va * 2.4) * dt;
        s.px = clamp(-44, 44, s.px + s.vx * dt);
        s.py = clamp(-26, 26, s.py + s.vy * dt);
        s.pa = clamp(-9, 9, s.pa + s.va * dt);
        // Whoever sits on it makes it dip.
        const c = s.crewed ? crab?.state : null;
        s.crewed = false;
        s.load = ease(s.load, c ? 1 : 0, 5, dt);
        s.tip = ease(s.tip, c ? clamp(-1, 1, (c.x - home.left - s.x) / (s.w / 2)) * 5.5 : 0, 4, dt);
        const lift = stage.water?.end ? swash(s.x, t) : 0.3;
        s.dx = Math.sin(t * 0.52 + s.i * 2.4) * 7 + s.px;
        s.dy = Math.sin(t * 1.35 + 1 + s.i * 1.7) * 3 - lift * 7 + s.py + s.load * 4;
        s.turn = s.base + Math.sin(t * 0.83 + s.i * 2) * 2.2 + s.pa + s.tip;
        gsap.set(s.el, { x: s.dx, y: s.dy, rotation: s.turn });
      }
    }
    // They stay on top of the wave that turns the page, and are gone before the page is.
    const tide = Math.max(0, (stage.water?.tide || 0) - (stage.rise || 0));
    foot.style.opacity = tide > 380 ? 1 - smooth(380, 900, tide) : '';
    wash?.render(things.map((s) => ({ part: s.part, turn: s.turn, x: s.x + s.dx, y: s.y + s.dy })), t);
  }
  beach.on('tick', (dt) => { if (seen && ready) move(dt); });

  // ── what they do when you press them ────────────────────────────────────────────────────────
  for (const s of things) {
    s.el.addEventListener('pointerdown', () => {
      if (beach.still) return;
      const { left, top, width, height } = s.el.getBoundingClientRect();
      for (const k of [0.14, 0.5, 0.84]) stage.fx.splash(left + width * k, top + height * 0.84, 'screen', { count: 7, power: 90 });
      stage.ripple(left + width / 2, top + height / 2, 1);
      beach.emit('thud');
      s.vy += 150;
      s.va += beach.pointer.x - left > width / 2 ? 46 : -46;
    });
  }

  /** Whoever is on wood is not swimming. */
  stage.aboard = (x, y) => {
    if (!ready || !seen) return false;
    const { left, top } = canvas.getBoundingClientRect();
    return things.some((s) => {
      if (!s.path) return false;
      const a = (s.turn * Math.PI) / 180;
      const [qx, qy] = [x - left - s.x - s.dx, y - top - s.y - s.dy];
      const at = s.toArt.transformPoint({ x: Math.cos(a) * qx + Math.sin(a) * qy + s.w / 2, y: Math.cos(a) * qy - Math.sin(a) * qx + s.h / 2 });
      const on = feel.isPointInPath(s.path, at.x, at.y);
      if (on) s.crewed = true;
      return on;
    });
  };
}
