// The crab. It follows the pointer (or the last tap, or the footprints) on six legs that really step:
// every foot stays planted on the sand until the body has moved too far, then it hops to a new spot.
import { $, $$, beach, clamp, ease, gsap, mix, placeIn } from './beach.js';

const OFFSET = [42, 54]; // where it likes to stand, seen from the pointer
const HIPS = [[25, 3], [26, 9], [21, 16]];
const FEET = [[53, 5], [56, 20], [44, 34]];
const BONE = 17.5;

const POSES = {
  rest: { x: 37, y: -10, turn: 20, open: 0 },
  up: { x: 36, y: -31, turn: 4, open: 14 },
  hide: { x: 34, y: 6, turn: 60, open: 0 },
  sleep: { x: 33, y: 8, turn: 52, open: 0 },
  swim: { x: 43, y: -12, turn: 34, open: 6 },
  type: { x: 21, y: 6, turn: -8, open: 0 },
};

export function createCrab(stage, { walker, near, plan }) {
  const el = $('#crab');
  if (!el) return null;
  const UNIT = el.offsetWidth / 160; // px per unit of the drawing
  const part = (name) => el.querySelector(`.crab-${name}`);
  const body = part('body');
  const mouth = part('mouth');
  const shade = part('shade');
  const rings = [part('ring-back'), part('ring-front')];
  const zzz = part('zzz');
  const dune = part('dune');
  const legsOf = [part('legs-l'), part('legs-r')];
  const eyes = ['l', 'r'].map((s) => ({ ball: el.querySelector(`.crab-eye-${s} .crab-ball`), pupil: el.querySelector(`.crab-eye-${s} .crab-pupil`), lid: el.querySelector(`.crab-eye-${s} .crab-lid`), lash: el.querySelector(`.crab-eye-${s} .crab-lash`) }));
  const claws = ['l', 'r'].map((s, i) => ({
    side: i ? 1 : -1,
    arm: el.querySelector(`.crab-claw-${s} .crab-arm`),
    hand: el.querySelector(`.crab-claw-${s} .crab-hand`),
    pincer: el.querySelector(`.crab-claw-${s} .crab-pincer`),
    ...POSES.rest,
    snap: 0,
    lift: 0,
  }));
  const legs = [];
  for (const [s, side] of [['l', -1], ['r', 1]]) {
    for (let i = 0; i < 3; i++) legs.push({ path: el.querySelector(`.crab-leg-${s}${i}`), side, i, group: (i + (side > 0 ? 1 : 0)) % 2, x: 0, y: 0, from: [0, 0], to: [0, 0], t: 1 });
  }

  const SMILE = mouth.getAttribute('d');
  const OH = 'M-3.4 7.4C-3.4 4 3.4 4 3.4 7.4C3.4 11 -3.4 11 -3.4 7.4Z';

  const c = {
    x: beach.w + 90, y: beach.h * 0.74, vx: 0, vy: 0, going: false,
    tilt: 0, swim: 0, sink: 0, hop: 0, awake: 1, open: 1, blink: 2, idle: 0, excited: false, typing: 0, phase: 0, look: [0, 0], surprise: 0,
  };

  // ── tracks ──────────────────────────────────────────────────────────────────────────────────
  const SPOTS = 220;
  const tracks = { hero: stage.prints('hero'), walk: stage.prints('walk') };
  const spots = { hero: new Float32Array(SPOTS * 12), walk: new Float32Array(SPOTS * 12) };
  const next = { hero: 0, walk: 0 };
  const fresh = []; // where tracks still have to fade
  function track(world, x, y) {
    const data = spots[world];
    const i = next[world] * 12;
    next[world] = (next[world] + 1) % SPOTS;
    data.set([x, y, 0, 2.7, 2, 0.62, 0, beach.now, 0, 0, 0, 0], i);
    tracks[world].upload(data, 35048 /* DYNAMIC_DRAW */);
    stage.patch(world, x - 7, y - 7, 14, 14);
    fresh.push({ world, x, y, until: beach.now + 9.2 });
    if (fresh.length > SPOTS) fresh.shift();
  }
  let fade = 0;
  function fadeTracks(dt) {
    fade += dt;
    if (fade < 0.3 || !fresh.length) return;
    fade = 0;
    for (let i = fresh.length - 1; i >= 0; i--) {
      const f = fresh[i];
      if (beach.now > f.until) fresh.splice(i, 1);
      else if (beach.now > f.until - 6.4) stage.patch(f.world, f.x - 7, f.y - 7, 14, 14);
    }
  }
  beach.on('turn', () => {
    for (const w of ['hero', 'walk']) {
      spots[w].fill(0);
      tracks[w].upload(spots[w]);
    }
    fresh.length = 0;
    legs.forEach((l) => { l.lost = true; });
  });

  // ── what it feels ───────────────────────────────────────────────────────────────────────────
  const EXCITING = 'a, button, .snap, .ball, [data-lift], [data-fill], input, textarea';
  let thing = null;
  addEventListener('pointerover', (e) => {
    thing = e.pointerType === 'touch' ? null : e.target.closest?.(EXCITING) || null;
    c.excited = !!thing;
  }, { passive: true });
  const wake = () => {
    if (c.awake < 0.4) {
      c.hop = 1;
      c.surprise = 0.5;
    }
    c.idle = 0;
  };
  addEventListener('pointermove', wake, { passive: true });
  addEventListener('pointerdown', () => {
    wake();
    for (const claw of claws) {
      gsap.killTweensOf(claw, 'snap');
      gsap.fromTo(claw, { snap: 30 }, { snap: 0, duration: 0.16, ease: 'power3.in', delay: claw.side > 0 ? 0.05 : 0 });
    }
    beach.emit('snap');
  }, { passive: true });
  addEventListener('input', () => { c.typing = 0.5; c.idle = 0; }, { passive: true });
  let focus = null;
  addEventListener('focusin', (e) => {
    // Headings take the focus after a jump, but nobody is going to use them, so it need not go there.
    focus = e.target.tabIndex >= 0 && e.target.matches?.(':focus-visible') ? e.target : null;
    c.idle = 0;
  });
  addEventListener('pointermove', () => { focus = null; }, { passive: true });
  beach.on('gull', (over) => { c.hiding = over; });

  // Things you are busy with: it waits beside them instead of standing on them.
  const busyPlaces = $$('.note-paper, [data-pad]').map((el) => ({ el, sides: el.matches('[data-pad]') ? 'below above' : 'left below right above' }));
  function beside({ el, sides }, x, y) {
    const box = el.getBoundingClientRect();
    const gap = 46 * UNIT;
    const spots = { left: [box.left - gap, y], right: [box.right + gap, y], below: [x, box.bottom + gap], above: [x, box.top - gap * 0.7] };
    return sides.split(' ').map((side) => spots[side]).find(([a, b]) => a > 40 && a < beach.w - 40 && b > 74 && b < beach.h - 44);
  }
  const under = (x, y) => busyPlaces.find(({ el }) => {
    const box = el.getBoundingClientRect();
    return x > box.left && x < box.right && y > box.top && y < box.bottom;
  });

  // When you stop to read, it steps off the words. `aside` is where it went, false if it had no need to.
  const WORDS = '.hero-sand, .hero-photo, p, blockquote, h3, dt, dd, figcaption, .plank-icon, .plank-title, .plank-text, .skill, .social-icon, .hand, .dig-button, .button, .text-link, .round, [data-postman], .driftwood-words';
  let aside = null;
  let moved = 0;
  let scrolled = 0;
  let hand = [0, 0];
  const stir = () => { moved = beach.now; aside = null; };
  addEventListener('pointermove', (e) => {
    if (Math.hypot(e.clientX - hand[0], e.clientY - hand[1]) < 7) return; // a hand is never quite still
    hand = [e.clientX, e.clientY];
    stir();
  }, { passive: true });
  function stepAside(x, y) {
    const wide = 47 * UNIT;
    const tall = 40 * UNIT;
    const lines = [];
    for (const el of document.querySelectorAll(WORDS)) {
      if (el.closest('[inert]')) continue; // answers that are not on the board right now
      const box = el.getBoundingClientRect();
      if (!box.width || box.right < x - 420 || box.left > x + 420 || box.bottom < y - 320 || box.top > y + 320) continue;
      const range = document.createRange();
      range.selectNodeContents(el);
      const rects = el.matches('p, blockquote, h3, dt, dd') ? range.getClientRects() : [box];
      for (const r of rects) if (r.width > 3) lines.push(r);
    }
    const free = (a, b, k) => a > wide + 8 && a < beach.w - wide - 8 && b > 84 && b < beach.h - 40
      && !lines.some((r) => a + wide * k > r.left && a - wide * k < r.right && b + tall * k > r.top && b - tall * k < r.bottom);
    if (free(x, y, 1)) return false;
    // Where the page is too full for the whole crab, a claw or a leg may lie over the edge of something.
    for (const k of [1, 0.6, 0.3]) {
      for (let away = 36; away <= 340; away += 26) {
        for (let i = 0; i < 16; i++) {
          const turn = (i / 16) * Math.PI * 2 + 0.6; // down and to the right first
          const spot = [x + Math.cos(turn) * away, y + Math.sin(turn) * away * 0.85];
          if (free(...spot, k)) return spot;
        }
      }
    }
    return false;
  }

  /** Where it wants to be, or once everything has been still for a moment, the nearest place without words. */
  function offTheWords(x, y) {
    if (Math.abs(beach.scroll - scrolled) > 1) stir();
    scrolled = beach.scroll;
    if (aside === null && beach.now - moved > 0.55 && c.swim < 0.3) aside = stepAside(x, y);
    return aside || [x, y];
  }

  /** Right next to something small, without covering it. */
  function nextTo(box, x) {
    const below = [clamp(box.left, box.right + 24, x), box.bottom + 38 * UNIT + 20];
    const spots = [below, [box.right + 62, box.top + 6], [box.left - 62, box.top + 6]].filter(([a, b]) => a > 44 && a < beach.w - 44 && b < beach.h - 40);
    // The other links and buttons are for someone too.
    const taken = ([a, b]) => document.elementFromPoint(a, b)?.closest('a, button, input, textarea');
    return spots.find((s) => !taken(s)) || spots[0] || below;
  }

  function goal() {
    const p = beach.pointer;
    if (focus?.isConnected) {
      const box = focus.getBoundingClientRect();
      const place = busyPlaces.find(({ el }) => el.contains(focus));
      const spot = place && beside(place, box.right, box.top + box.height / 2);
      if (spot) return spot;
      if (box.width) return nextTo(box, box.right - 10);
    }
    if (p.seen && (p.type !== 'touch' || beach.now - (p.at || 0) < 4)) {
      const right = p.x + OFFSET[0] < beach.w - 46;
      const x = p.x + (right ? OFFSET[0] : -OFFSET[0]);
      const place = under(p.x, p.y);
      const spot = place && beside(place, p.x, p.y);
      if (spot) return spot;
      // Never stand on what someone is about to click.
      if (thing?.isConnected) {
        const box = thing.getBoundingClientRect();
        if (box.height < 130 && box.width < 420) return nextTo(box, x);
      }
      return offTheWords(x, p.y + OFFSET[1]);
    }
    const w = beach.walking && walker?.();
    if (w && stage.small()) return [Math.max(w.x, beach.w - 34), w.y + beach.tops.walk + 74];
    if (w) return offTheWords(w.x + (w.x > beach.w / 2 ? -1 : 1) * 84, w.y + beach.tops.walk + 26);
    return start();
  }
  /** Before anyone moves, it waits between the name and the portrait. On the compact cover it leans on the frame. */
  let face = null;
  beach.on('layout', () => {
    const portrait = $('.hero-portrait');
    face = portrait && placeIn(portrait, portrait.closest('[data-world]'));
  });
  function start() {
    if (!beach.compact || !face) return [beach.w * 0.545, beach.h * 0.6];
    return [Math.max(61 * UNIT, face.x - 12 * UNIT), face.y + face.h * 0.74 + beach.tops.hero];
  }
  addEventListener('pointerdown', () => { beach.pointer.at = beach.now; }, { passive: true });

  // ── moving ──────────────────────────────────────────────────────────────────────────────────
  let before = 0;
  function update(dt) {
    const world = beach.walking ? 'walk' : 'hero';
    const top = beach.tops[world];
    const slid = top - before; // how far the ground moved under it
    before = top;

    let [tx, ty] = goal();
    tx = clamp(61 * UNIT, beach.w - 61 * UNIT, tx);
    ty = clamp(62, beach.h - 46, ty);
    if (Math.abs(slid) < beach.h) c.y += clamp(-60, 60, slid) * 0.42; // the ground carries it a little
    const dx = tx - c.x;
    const dy = ty - c.y;
    const distance = Math.hypot(dx, dy);
    if (distance > 22) c.going = true;
    else if (distance < 5) c.going = false;

    const deep = stage.depth(c.x, c.y + 14);
    c.swim = ease(c.swim, deep > 26 ? 1 : 0, 7, dt);
    const pace = c.swim > 0.5 ? 3.4 : 6.6;
    const top_ = c.swim > 0.5 ? 620 : 1500;
    const want = c.going && !(c.hiding && c.swim < 0.5) ? Math.min(top_, distance * pace) / (distance || 1) : 0;
    c.vx = ease(c.vx, dx * want, 11, dt);
    c.vy = ease(c.vy, dy * want, 11, dt);
    c.x += c.vx * dt;
    c.y += c.vy * dt;

    const gx = c.vx;
    const gy = c.vy - (Math.abs(slid) < beach.h ? slid / dt : 0); // speed over the sand
    const speed = Math.hypot(gx, gy);
    const busy = clamp(0, 1, speed / 260);

    // mood
    c.idle = speed > 8 || c.typing > 0 ? 0 : c.idle + dt;
    c.awake = ease(c.awake, c.idle > 9 && !c.excited && !c.hiding && c.swim < 0.4 ? 0 : 1, c.idle > 9 ? 1.1 : 9, dt);
    c.typing = Math.max(0, c.typing - dt);
    c.surprise = Math.max(0, c.surprise - dt);
    c.hop = Math.max(0, c.hop - dt * 3.4);
    c.sink = ease(c.sink, c.hiding && c.swim < 0.5 ? 1 : 0, c.hiding ? 12 : 8, dt);
    c.blink -= dt;
    if (c.blink < 0) c.blink = 1.8 + Math.random() * 3.6;
    const lids = Math.min(c.blink < 0.15 ? Math.abs(c.blink - 0.075) / 0.075 : 1, mix(0, 1, smoothAwake(c.awake)));
    c.open = ease(c.open, lids, 34, dt);
    c.phase += dt * (3 + busy * 19);
    c.tilt = ease(c.tilt, clamp(-13, 13, gx * 0.017), 9, dt);

    // ── legs ──
    const lead = 0.055;
    const rot = (c.tilt * Math.PI) / 180;
    const cos = Math.cos(rot);
    const sin = Math.sin(rot);
    const ground = [c.x, c.y - top];
    const reach = 11 + busy * 11;
    for (const leg of legs) {
      const fx = FEET[leg.i][0] * leg.side * UNIT;
      const fy = FEET[leg.i][1] * UNIT;
      const home = [ground[0] + fx + gx * lead, ground[1] + fy + gy * lead];
      if (leg.lost || Math.hypot(leg.x - home[0], leg.y - home[1]) > 130) {
        leg.x = home[0];
        leg.y = home[1];
        leg.t = 1;
        leg.lost = false;
      }
      if (leg.t < 1) {
        leg.t = Math.min(1, leg.t + dt / mix(0.13, 0.062, busy));
        const k = leg.t * leg.t * (3 - 2 * leg.t);
        leg.x = mix(leg.from[0], home[0], k);
        leg.y = mix(leg.from[1], home[1], k);
        if (leg.t === 1 && c.swim < 0.3 && c.sink < 0.3) track(world, leg.x, leg.y + 1);
      } else {
        const off = Math.hypot(leg.x - home[0], leg.y - home[1]);
        const others = legs.some((o) => o.group !== leg.group && o.t < 0.72);
        if (off > reach && (!others || off > reach * 2.1)) {
          leg.from = [leg.x, leg.y];
          leg.t = 0;
        }
      }
      // from the sand to the drawing: undo the body's position and lean
      let lx = (leg.x - ground[0]) / UNIT;
      let ly = (leg.y - ground[1]) / UNIT - Math.sin(leg.t * Math.PI) * 7 * (leg.t < 1 ? 1 : 0);
      if (c.swim > 0.02) {
        const paddle = Math.sin(beach.now * 7 + leg.i * 1.9 + leg.side) * 5;
        lx = mix(lx, FEET[leg.i][0] * leg.side * 0.82, c.swim);
        ly = mix(ly, FEET[leg.i][1] * 0.7 + 6 + paddle, c.swim);
      }
      const hx = HIPS[leg.i][0] * leg.side;
      const hy = HIPS[leg.i][1];
      const hipX = hx * cos - hy * sin;
      const hipY = hx * sin + hy * cos - bob();
      let ex = lx - hipX;
      let ey = ly - hipY;
      const d = Math.hypot(ex, ey) || 1;
      const max = BONE * 1.97;
      if (d > max) {
        ex *= max / d;
        ey *= max / d;
      }
      const l = Math.min(d, max);
      const rise = Math.sqrt(Math.max(0, BONE * BONE - (l / 2) ** 2));
      // knees point up and out
      let nx = -ey / l;
      let ny = ex / l;
      if (ny > 0 || (Math.abs(ny) < 0.05 && nx * leg.side < 0)) {
        nx = -nx;
        ny = -ny;
      }
      leg.path.setAttribute('d', `M${f(hipX)} ${f(hipY)}L${f(hipX + ex / 2 + nx * rise)} ${f(hipY + ey / 2 + ny * rise)}L${f(hipX + ex)} ${f(hipY + ey)}`);
    }

    // ── body ──
    const breathe = 1 + Math.sin(beach.now * (c.awake < 0.3 ? 1.5 : 2.6)) * (c.awake < 0.3 ? 0.022 : 0.011);
    const flatten = 1 - c.sink * 0.5;
    body.setAttribute('transform', `translate(0 ${f(-bob() + c.sink * 5)}) rotate(${f(c.tilt)}) scale(${f3(1 + (1 - breathe) * 0.6 + c.sink * 0.06)} ${f3(breathe * flatten)})`);

    // ── claws ──
    const pose = c.awake < 0.3 ? POSES.sleep : c.swim > 0.5 ? POSES.swim : c.typing > 0 ? POSES.type : c.sink > 0.3 ? POSES.hide : c.excited ? POSES.up : POSES.rest;
    for (const claw of claws) {
      const s = claw.side;
      const swing = Math.sin(c.phase + (s > 0 ? Math.PI : 0)) * 3.2 * busy;
      const tap = c.typing > 0 ? Math.max(0, Math.sin(beach.now * 26 + (s > 0 ? Math.PI : 0))) * 5 : 0;
      const clap = c.excited && c.swim < 0.5 ? Math.max(0, Math.sin(beach.now * 8.5 + s)) * 11 : 0;
      const row = c.swim > 0.5 ? Math.sin(beach.now * 4.6 + s) * 6 : 0;
      claw.x = ease(claw.x, pose.x, 13, dt);
      claw.y = ease(claw.y, pose.y + swing - tap + row, 15, dt);
      claw.turn = ease(claw.turn, pose.turn + row * 2, 13, dt);
      claw.open = ease(claw.open, pose.open === 0 ? 0 : clap, 20, dt);
      const x = claw.x * s;
      const bend = [mix(23, claw.x, 0.6) * s + 5 * s, mix(-6, claw.y, 0.4) + 7];
      claw.arm.setAttribute('d', `M${20 * s} -7Q${f(bend[0])} ${f(bend[1])} ${f(x)} ${f(claw.y)}`);
      claw.hand.setAttribute('transform', `translate(${f(x)} ${f(claw.y)}) rotate(${f(claw.turn * s)})`);
      claw.pincer.setAttribute('transform', `translate(-1 -20) rotate(${f(claw.open + claw.snap)})`);
    }

    // ── eyes ──
    const p = beach.pointer;
    const at = c.surprise > 0 ? [0, -1] : [(p.seen ? p.x : c.x) - c.x, (p.seen ? p.y : c.y - 40) - (c.y - 30)];
    const far = Math.hypot(...at) || 1;
    const k = Math.min(1, far / 60) * 3.3;
    c.look[0] = ease(c.look[0], (at[0] / far) * k, 14, dt);
    c.look[1] = ease(c.look[1], (at[1] / far) * k, 14, dt);
    eyes.forEach((eye, i) => {
      const s = i ? 1 : -1;
      const sway = Math.sin(c.phase * 0.5 + i) * busy * 1.1;
      eye.ball.setAttribute('transform', `translate(${f(12 * s + sway + c.look[0] * 0.3)} ${f(-37 + (c.awake < 0.3 ? 2 : 0) + c.look[1] * 0.25)})`);
      eye.pupil.setAttribute('transform', `translate(${f(c.look[0])} ${f(c.look[1])}) scale(${c.surprise > 0 ? 0.72 : 1})`);
      const y = mix(9.55, -9.55, c.open);
      const w = Math.sqrt(Math.max(0, 9.6 * 9.6 - y * y));
      eye.lash.setAttribute('opacity', c.open < 0.12 ? 1 : 0);
      eye.lid.setAttribute('d', c.open > 0.985 ? 'M0 0' : `M${f(-w)} ${f(y)}A9.6 9.6 0 ${y > 0 ? 1 : 0} 1 ${f(w)} ${f(y)}Z`);
    });
    const oh = c.surprise > 0 || (c.swim > 0.5 && beach.under);
    if (oh !== c.oh) {
      c.oh = oh;
      mouth.setAttribute('d', oh ? OH : SMILE);
      mouth.setAttribute('fill', oh ? '#5d1218' : 'none');
    }

    // ── afloat ──
    const float = c.swim;
    const wave = Math.sin(beach.now * 2.3) * 4 * float;
    for (const ring of rings) {
      ring.style.display = float < 0.03 ? 'none' : '';
      ring.setAttribute('transform', `scale(${f3(mix(0.5, 1, backOut(float)))})`);
    }
    if (float > 0.6) {
      c.wake = (c.wake || 0) - dt;
      if (c.wake < 0) {
        c.wake = 0.55 - busy * 0.3;
        stage.ripple(c.x, c.y + 12, 0.75);
      }
    }
    shade.setAttribute('opacity', f((1 - float * 0.7) * (1 - c.sink)));
    dune.setAttribute('opacity', f(c.sink));
    for (const g of legsOf) g.setAttribute('opacity', f(1 - c.sink));
    const asleep = c.awake < 0.25 && c.sink < 0.1;
    if (asleep !== c.asleep) {
      c.asleep = asleep;
      zzz.classList.toggle('is-on', asleep);
    }
    gsap.set(el, { x: c.x, y: c.y + wave - Math.sin(c.hop * Math.PI) * 26, rotation: Math.sin(beach.now * 1.7) * 5 * float });
    fadeTracks(dt);

    function bob() {
      return Math.abs(Math.sin(c.phase)) * 2.6 * busy * (1 - c.swim) - c.sink * 12;
    }
  }

  const f = (x) => Math.round(x * 10) / 10;
  const f3 = (x) => Math.round(x * 1000) / 1000;
  const smoothAwake = (a) => clamp(0, 1, (a - 0.12) / 0.7);
  const backOut = (t) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2;

  if (beach.still) {
    // For someone who asked for less motion it does not follow anyone. It sits on the cover,
    // and after that it waits at the end of whichever section you are in.
    beach.pointer.seen = false;
    c.x = beach.w * 0.5;
    c.y = beach.h * 0.5;
    c.look = [-2, 1];
    update(0.016);
    let at = '';
    const sit = (id = at) => {
      at = id;
      const small = stage.small();
      const s = plan.sections.find((o) => o.id === id);
      let [x, y] = start();
      if (s === plan.sea && s) {
        x = beach.w * 0.17;
        y = plan.start + s.y + s.h - beach.h * (small ? 0.44 : 0.52);
      } else if (s) {
        const print = near(s.y + s.h);
        x = print ? print.x + (print.x > beach.w / 2 ? -1 : 1) * (small ? 58 : 104) : beach.w * 0.2;
        y = plan.start + s.y + s.h;
      }
      gsap.set(el, { position: 'absolute', x, y, rotation: 0, autoAlpha: 1 });
    };
    beach.on('section', sit);
    beach.on('layout', () => sit());
    return { state: c };
  }

  gsap.set(el, { autoAlpha: 1 });
  beach.on('tick', update);
  return { state: c, hop() { c.hop = 1; } };
}
