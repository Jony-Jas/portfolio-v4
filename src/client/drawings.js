// Everything drawn with a stick: headings, icons, the portrait. Each one is dug stroke by stroke,
// fills with seawater when you hover it, and can be washed away and drawn again.
import { $, $$, beach, clamp, gsap, onEnter, placeIn, smooth } from './beach.js';
import { trace } from './carve.js';

const PACE = {
  write: (length) => clamp(0.75, 2, length / 1500),
  portrait: () => 3.3,
  icon: (length) => clamp(0.4, 0.8, length / 640),
};

export function createDrawings(stage, sticks) {
  const worlds = Object.fromEntries($$('[data-world]').map((el) => [el.dataset.world, el]));
  const byElement = new Map();
  const all = [];

  for (const el of $$('[data-carve]')) {
    const world = el.closest('[data-world]')?.dataset.world;
    if (!world) continue;
    const d = { el, world, order: Number(el.dataset.carve) || 0, pace: el.dataset.pace || 'icon', strokes: null, trace: null, drawn: 0, fill: 0, depth: 1, x: 0, y: 0, w: 0, h: 0, box: [0, 0, 0, 0], size: '' };
    byElement.set(el, d);
    all.push(d);
  }

  const touch = (d) => stage.patch(d.world, d.x + d.box[0], d.y + d.box[1], d.box[2], d.box[3]);

  /** Turn the SVG into strokes. Only again when its size changed. */
  function prepare(d) {
    const size = `${Math.round(d.w * 2)}x${Math.round(d.h * 2)}`;
    if (d.strokes && d.size === size) return;
    d.trace = trace(d.el);
    d.strokes ??= stage.sand.strokes();
    d.strokes.upload(d.trace.data);
    d.size = size;
    const { data } = d.trace;
    const b = [Infinity, Infinity, -Infinity, -Infinity];
    for (let i = 0; i < data.length; i += 9) {
      const r = Math.max(data[i + 4], data[i + 5]) * 2.3;
      b[0] = Math.min(b[0], data[i] - r, data[i + 2] - r);
      b[1] = Math.min(b[1], data[i + 1] - r, data[i + 3] - r);
      b[2] = Math.max(b[2], data[i] + r, data[i + 2] + r);
      b[3] = Math.max(b[3], data[i + 1] + r, data[i + 3] + r);
    }
    d.box = data.length ? [b[0], b[1], b[2] - b[0], b[3] - b[1]] : [0, 0, 0, 0];
  }

  function place() {
    for (const d of all) Object.assign(d, placeIn(d.el, worlds[d.world]));
    for (const d of all) if (d.strokes) prepare(d);
    stage.refresh();
  }

  /** Stroke by stroke, or `whole` to have all of it there at once. */
  function draw(d, { delay = 0, stick = false, whole = false, rest = null, speed = 1, onDone } = {}) {
    prepare(d);
    stage.drawings.add(d);
    d.started = true;
    d.tween?.kill();
    d.depth = 1;
    if (whole || beach.still || !d.trace.data.length) {
      d.drawn = 1.01;
      touch(d);
      onDone?.();
      return;
    }
    d.drawn = 0;
    const duration = PACE[d.pace](d.trace.length) / speed;
    let hand = null;
    let grains = 0;
    d.tween = gsap.to(d, {
      drawn: 1,
      delay,
      duration,
      ease: stick ? 'sine.inOut' : 'power1.inOut',
      onStart() {
        if (stick) hand = sticks?.take(d);
      },
      onUpdate() {
        touch(d);
        const [x, y, down] = d.trace.tip(d.drawn);
        hand?.move(d.x + x, d.y + y, down);
        grains += gsap.ticker.deltaRatio();
        if (down && grains > (stick ? 2 : 5)) {
          grains = 0;
          stage.fx.puff(d.x + x, d.y + y, d.world, { count: stick ? 2 : 1, power: 46, lift: 74, size: 1.25 });
        }
      },
      onComplete() {
        d.drawn = 1.01;
        touch(d);
        hand?.leave(rest);
        onDone?.();
      },
    });
  }

  function erase(d) {
    d.tween?.kill();
    d.started = false;
    d.drawn = 0;
    stage.drawings.delete(d);
  }

  /** Smooth the sand over again, the way a hand would. */
  function smooth(d) {
    if (!d.started) return;
    flood(d, false);
    d.tween?.kill();
    d.started = false;
    d.tween = gsap.to(d, { depth: 0, duration: beach.still ? 0.01 : 0.45, ease: 'power2.in', onUpdate: () => touch(d), onComplete: () => erase(d) });
  }

  /** Let the water in or out of the grooves. */
  function flood(d, on) {
    if (d.wet === on) return;
    d.wet = on;
    d.pour?.kill();
    d.pour = gsap.to(d, {
      fill: on ? 1.08 : 0,
      duration: beach.still ? 0.01 : on ? clamp(0.45, 1, (d.trace?.length || 300) / 900) : 0.55,
      ease: on ? 'power1.out' : 'power1.in',
      onUpdate: () => touch(d),
      onComplete: () => rippling[on ? 'add' : 'delete'](d),
    });
    if (!on) rippling.delete(d);
  }
  const rippling = new Set();
  let beat = 0;
  beach.on('tick', (dt) => {
    if (!rippling.size) return;
    beat += dt;
    if (beat < 0.06) return; // standing water glints, at a lazy pace
    beat = 0;
    for (const d of rippling) touch(d);
  });

  // Hovering, focusing or tapping something drawn lets the tide into it.
  for (const el of $$('[data-fill], .sand-link')) {
    const inside = $$('[data-carve]', el).map((c) => byElement.get(c)).filter(Boolean);
    if (!inside.length) continue;
    const pour = (on) => inside.forEach((d) => d.drawn > 0.5 && flood(d, on));
    el.addEventListener('pointerenter', (e) => e.pointerType !== 'touch' && pour(true));
    el.addEventListener('pointerleave', () => pour(false));
    el.addEventListener('focusin', () => el.querySelector(':focus-visible') || el.matches(':focus-visible') ? pour(true) : null);
    el.addEventListener('focusout', () => pour(false));
    el.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'touch') return;
      pour(true);
      setTimeout(() => pour(false), 1400);
    });
  }

  // ── when each one is drawn ──────────────────────────────────────────────────────────────────
  const cover = all.filter((d) => d.world === 'hero').sort((a, b) => a.order - b.order);
  const named = (name) => cover.find((d) => d.el.classList.contains(name));

  function drawCover() {
    const hello = named('hero-hello');
    const name = named('hero-name');
    const face = named('hero-face');
    const ring = named('hero-ring'); // fades in with the portrait, see parts/portrait.js
    if (hello) draw(hello, { stick: true, delay: 0.15, speed: 1.25, onDone: () => name && draw(name, { stick: true, delay: 0.05, rest: 'name' }) });
    else if (name) draw(name, { stick: true, rest: 'name' });
    if (face) draw(face, { stick: true, delay: 0.5 });
    beach.emit('cover');
    cover.filter((d) => ![hello, name, face, ring].includes(d)).forEach((d, i) => draw(d, { delay: 1.1 + i * 0.12 }));
  }

  if (beach.flows) {
    beach.on('tick', () => {
      if (beach.walking || cover[0]?.started || !cover.length) return;
      const d = named('hero-hello') || cover[0];
      if (stage.depth(d.x + d.w / 2, d.y + d.h) < -40 && (stage.water?.flood ?? 0) < 0.3) drawCover();
    });
    beach.on('turn', (walking) => { if (walking) cover.forEach(erase); });
  }

  let queue = 0;
  function watch() {
    if (!beach.flows && cover.length) onEnter(worlds.hero, drawCover);
    for (const d of all) {
      if (d.world === 'hero' || d.el.closest('[data-by-hand]')) continue;
      onEnter(d.el, () => {
        const write = d.pace === 'write';
        // Things that come into view together are drawn one after the other.
        const wait = write ? 0 : Math.max(0, queue - beach.now);
        if (!write) queue = Math.max(queue, beach.now) + 0.075;
        draw(d, { stick: write, delay: wait });
      });
    }
    // Trace what is coming while nothing else happens.
    const later = all.filter((d) => !d.strokes);
    const idle = window.requestIdleCallback || ((fn) => setTimeout(() => fn({ timeRemaining: () => 6 }), 60));
    const step = (time) => {
      while (later.length && time.timeRemaining() > 4) prepare(later.shift());
      if (later.length) idle(step);
    };
    idle(step);
  }

  return { all, of: (el) => byElement.get(el), draw, erase, smooth, flood, touch, place, watch };
}

/** The sticks that do the drawing. */
export function createSticks(stage) {
  const pool = $$('[data-stick]').map((el) => ({ el, busy: null, x: 0, y: 0, lift: 1, tilt: 0, world: 'hero', rest: null }));
  if (!pool.length || beach.still) return null;
  gsap.set(pool.map((s) => s.el), { autoAlpha: 0 });

  const show = (s) => {
    const y = s.y + beach.tops[s.world];
    // Once it lies on the sand, the wave picks it up like everything else.
    const [dx, dy, turn] = (s.rest && stage.carry?.(s, beach.dt)) || [0, 0, 0];
    gsap.set(s.el, { x: s.x + dx + s.lift * 5, y: y + dy - s.lift * 9, rotation: s.tilt + turn, '--sx': `${7 + s.lift * 13}px`, '--sy': `${8 + s.lift * 16}px` });
  };

  /** Next to the portrait the stick is held upright, so it never leans over the face or its ring. */
  const upright = (s) => {
    const { x, y, r } = stage.pressed;
    if (!r || s.world !== 'hero' || Math.abs(s.y - 75 - y) > r * 1.3 + 75) return 0;
    return -62 * smooth(-190, -30, s.x + 122 - (x - r * 1.25));
  };

  beach.on('tick', (dt) => {
    for (const s of pool) {
      if (s.rest && !s.busy && (s.carry > 0 || stage.water?.flood > 0)) show(s);
      if (!s.busy) continue;
      s.lift = s.lift + ((s.down ? 0 : 1) - s.lift) * Math.min(1, dt * 18);
      const lean = clamp(-16, 16, (s.x - s.was) * 1.1);
      s.tilt += (lean + upright(s) - s.tilt) * Math.min(1, dt * 7);
      s.was = s.x;
      show(s);
    }
  });

  beach.on('turn', () => pool.forEach((s) => {
    s.rest = null;
    s.busy = null;
    gsap.killTweensOf([s, s.el]);
    gsap.set(s.el, { autoAlpha: 0 });
  }));

  return {
    pool,
    take(d) {
      const [x, y] = d.trace.tip(0);
      return this.hold(d, d.world, d.x + x, d.y + y);
    },
    /** Pick up a stick at a point of the beach. `d` is whoever holds it. */
    hold(d, world, x, y) {
      const s = pool.find((x) => !x.busy && !x.rest) || pool.find((x) => !x.busy);
      if (!s) return null;
      gsap.killTweensOf([s, s.el]);
      s.rest = null;
      s.carry = 0;
      s.busy = d;
      s.world = world;
      s.down = false;
      s.lift = 4;
      s.x = s.was = x;
      s.y = y;
      gsap.to(s.el, { autoAlpha: 1, duration: 0.18 });
      return {
        move(x1, y1, down) {
          if (s.busy !== d) return;
          s.x = x1;
          s.y = y1;
          s.down = down;
        },
        leave(rest) {
          if (s.busy !== d) return;
          s.busy = null;
          if (rest && stage.restingPlace?.(rest)) {
            // Dropped on the sand when the writing is done.
            const to = stage.restingPlace(rest);
            s.rest = rest;
            gsap.timeline({ onUpdate: () => show(s) })
              .to(s, { x: to.x, y: to.y, duration: 0.75, ease: 'power2.inOut' })
              .to(s, { tilt: to.tilt, duration: 0.45, ease: 'power2.inOut' }, 0.3)
              .to(s, { lift: 5, duration: 0.36, ease: 'power2.out' }, 0)
              .to(s, { lift: 0, duration: 0.39, ease: 'bounce.out' }, 0.36)
              .add(() => stage.fx.puff(to.x, to.y, s.world, { count: 12, power: 80, lift: 90 }));
            return;
          }
          const beside = upright(s) < -10; // next to the portrait it leaves the other way
          gsap.to(s, { x: s.x + (beside ? -60 : 70), y: s.y - (beside ? 90 : 60), lift: 7, tilt: beside ? -62 : 24, duration: 0.55, ease: 'power2.in', onUpdate: () => !s.busy && show(s) });
          gsap.to(s.el, { autoAlpha: 0, duration: 0.3, delay: 0.22 });
        },
      };
    },
  };
}
