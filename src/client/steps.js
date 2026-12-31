// Someone walks down the beach as you scroll. The footprints follow each section's `data-path`,
// land one by one with a shadow and a puff of sand, and lift again when you scroll back up.
import { $, beach, clamp, config } from './beach.js';
import { SEA } from './tide.js';

const LAND = 0.12; // seconds between the shadow and the print
const COVERS = '.board, .big-card, .snap, .card, .note, .kiosk, .plank';

/** A smooth line through points, as evenly spaced samples. */
function walkAlong(points, every) {
  const at = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3);
  const out = [];
  let left = every * 0.5;
  let last = points[0];
  for (let i = 0; i < points.length - 1; i++) {
    const [a, b, c, d] = [points[Math.max(0, i - 1)], points[i], points[i + 1], points[Math.min(points.length - 1, i + 2)]];
    const n = Math.max(8, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 6));
    for (let k = 1; k <= n; k++) {
      const p = [at(a[0], b[0], c[0], d[0], k / n), at(a[1], b[1], c[1], d[1], k / n)];
      left -= Math.hypot(p[0] - last[0], p[1] - last[1]);
      if (left <= 0) {
        left += every;
        out.push({ x: p[0], y: p[1], a: Math.atan2(p[0] - last[0], -(p[1] - last[1])) });
      }
      last = p;
    }
  }
  return out;
}

export function createSteps(stage, tide) {
  const counter = $('[data-steps]');
  const number = $('[data-steps-left]');
  const unit = $('[data-steps-unit]');
  const set = stage.prints('walk');
  let prints = [];
  let data = new Float32Array(0);
  let shown = 0;
  let owed = 0;
  let size = 84;
  const landing = [];
  const lifting = new Set();

  /** Where two sections meet. `from` is where the last one ends and `to` where the next one begins, whichever that is. */
  function meet(from, to, before, s) {
    const end = clamp(Math.min(before, to), Math.max(before, to), from); // no detour
    const way = to - end;
    if (Math.abs(way) < beach.w * 0.16) return [[end + way / 2, s.y]];
    // It changes sides on the bare sand between the two, so it never runs through a heading.
    const bare = Math.min(64, parseFloat(getComputedStyle(s.el).paddingTop) * 0.55);
    const turn = Math.sign(way) * Math.min(110, Math.abs(way) * 0.3);
    return [[end, s.y - bare], [end + turn, s.y - bare * 0.65], [to - turn, s.y + bare * 0.65], [to, s.y + bare]];
  }

  function place() {
    const small = stage.small();
    size = small ? 50 : 84;
    const wide = small ? 9 : 16;
    const points = [];
    for (const s of tide.plan.sections) {
      const edge = small || getComputedStyle(s.el).getPropertyValue('--trail').trim() === 'edge';
      const path = (edge && s.el.dataset.pathSmall) || s.el.dataset.path;
      if (!path) continue;
      // At the sea the route is measured to the waterline, not to the end of the section.
      const length = s === tide.plan.sea ? s.h - beach.h * SEA(small) : s.h;
      const own = path.split(',').map((pair) => {
        const [across, down] = pair.trim().split(/\s+/);
        const x = Number(across);
        const y = down.endsWith('px') ? parseFloat(down) / length : Number(down);
        // On a tablet held upright the prints stay as close to the edge as on a phone.
        const near = small ? Math.min(beach.w, 480) : beach.w;
        return [x > 0.5 ? beach.w - (1 - x) * near : x * near, s.y + y * length];
      });
      if (points.length > 1) points.push(...meet(points.pop()[0], own.shift()[0], points.at(-1)[0], s));
      points.push(...own);
    }
    prints = points.length > 1 && config.footprints ? walkAlong(points, small ? 58 : 92) : [];
    prints.forEach((p, i) => {
      const side = i % 2 ? 1 : -1;
      const wander = Math.sin(i * 12.9898) * 0.5;
      p.kind = i % 2;
      p.x += Math.cos(p.a) * side * wide + wander * 5;
      p.y += Math.sin(p.a) * side * wide;
      p.a += side * 0.13 + wander * 0.09; // toes point a little outward
      p.v = 0;
    });
    let deepest = -Infinity;
    prints.forEach((p) => { deepest = p.reach = Math.max(deepest, p.y); });
    data = new Float32Array(prints.length * 12);
    prints.forEach((p, i) => data.set([p.x, p.y, p.a, size, p.kind, 0, i, 0, 0, 0, 0, 0], i * 12));
    landing.length = 0;
    lifting.clear();
    shown = Math.min(prints.length, goal());
    for (let i = 0; i < shown; i++) write(i, 1);
    set.upload(data, 35048);
    count();
  }

  const write = (i, v) => {
    prints[i].v = v;
    data[i * 12 + 5] = v * 0.92;
  };
  const touch = (i) => stage.patch('walk', prints[i].x - size * 0.7, prints[i].y - size * 0.7, size * 1.4, size * 1.4);

  /** How many prints there should be by now: the walker keeps a little below the middle of the screen. */
  function goal() {
    if (beach.still || stage.plain) return prints.length;
    if (!beach.walking) return 0;
    const y = beach.cam + beach.h * 0.66;
    let n = Math.min(shown, prints.length); // a turned phone can have a shorter trail than a moment ago
    while (n < prints.length && prints[n].reach < y) n++;
    while (n > 0 && prints[n - 1].reach >= y) n--;
    return n;
  }

  /** Prints up to a height, whether or not they have been walked yet. */
  function passed(y) {
    let lo = 0;
    let hi = prints.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (prints[mid].reach < y) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  }

  const waits = beach.still || stage.plain;
  function count() {
    if (!number) return;
    const left = prints.length - (waits ? passed(beach.cam + beach.h * 0.66) : shown);
    if (number.textContent !== String(left)) {
      number.textContent = left;
      const say = config.words.header;
      unit.textContent = left === 1 ? say.step : left ? say.steps : say.arrived;
      unit.dataset.short = left === 1 ? say.stepShort : say.stepsShort;
    }
  }

  /** Is something lying on the sand where this foot lands? Then the print is underneath it. */
  const covered = (p) => !!document.elementFromPoint(p.x, p.y + beach.tops.walk)?.closest(COVERS);

  function update(dt) {
    if (!prints.length) return;
    if (waits) {
      count();
      return;
    }
    let dirty = false;
    const target = goal();
    const behind = target - shown;

    if (behind > 16) {
      // Far away all of a sudden: the walk already happened.
      while (target - shown > 5) write(shown++, 1);
      dirty = true;
      stage.refresh();
    } else if (behind < -16) {
      while (shown - target > 3) write(--shown, 0);
      dirty = true;
      stage.refresh();
    }
    owed = target === shown ? 0 : Math.min(3, owed + dt * (4.6 + Math.abs(target - shown) * 5.5));
    while (owed >= 1 && shown !== target) {
      owed -= 1;
      if (target > shown) {
        const p = prints[shown];
        // Wait for the sea to leave before walking on.
        if (stage.depth(p.x, p.y + beach.tops.walk) > -30 && !stage.water?.end) break;
        const hidden = covered(p);
        if (!hidden) stage.fx.footfall(p.x, p.y, 'walk', p.a, size, p.kind === 0);
        landing.push({ i: shown, t: LAND, hidden });
        lifting.delete(shown);
        shown += 1;
      } else {
        shown -= 1;
        lifting.add(shown);
      }
      count();
    }

    for (let k = landing.length - 1; k >= 0; k--) {
      const l = landing[k];
      l.t -= dt;
      if (l.t > 0) continue;
      landing.splice(k, 1);
      if (l.i >= shown) continue;
      write(l.i, 1);
      touch(l.i);
      dirty = true;
      const p = prints[l.i];
      beach.emit('step', p);
      if (l.hidden) continue;
      const [hx, hy] = [Math.sin(p.a), -Math.cos(p.a)];
      stage.fx.puff(p.x + hx * size * 0.3, p.y + hy * size * 0.3, 'walk', { count: 7, power: 70, lift: 70, dir: Math.atan2(hy, hx), spread: 1, size: 1.5 });
      stage.fx.puff(p.x - hx * size * 0.4, p.y - hy * size * 0.4, 'walk', { count: 4, power: 60, lift: 60, size: 1.3 });
    }
    for (const i of lifting) {
      const v = Math.max(0, prints[i].v - dt * 4);
      write(i, v);
      touch(i);
      dirty = true;
      if (v === 0) lifting.delete(i);
    }

    // The sea at the end smooths the last ones over.
    if (stage.water?.end) {
      for (let i = shown - 1; i >= 0 && i > shown - 16; i--) {
        const p = prints[i];
        if (p.v <= 0.02 || stage.depth(p.x, p.y + beach.tops.walk) < 14) continue;
        write(i, Math.max(0, p.v - dt * 0.9));
        touch(i);
        dirty = true;
      }
    }
    if (dirty) set.upload(data, 35048);
  }

  if (counter) counter.hidden = !config.footprints;
  beach.on('tick', update);
  return {
    place,
    /** Where the walker is now, in px from the top of the walk. */
    /** The print closest to a height on the walk. */
    near: (y) => prints[Math.min(prints.length - 1, passed(y))] || null,
    walker() {
      const n = waits ? passed(beach.cam + beach.h * 0.6) : shown;
      return prints[clamp(0, prints.length - 1, n - 1)] || null;
    },
    get left() { return prints.length - shown; },
    get total() { return prints.length; },
  };
}
