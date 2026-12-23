// The three canvases: sand under the page, sea over it, and whatever flies through the air on top.
// Each world (the cover and the walk) has its own drawings and dents. Both are drawn where the page puts them.
import { $, SEAWARD, beach, clamp, mix, root, smooth, waitForWater } from './beach.js';
import { createSand } from './gl/sand.js';
import { createSea, swash } from './gl/sea.js';
import { rgb } from './gl/gl.js';
import { createFx } from './fx.js';

/** Resolves to nothing if this browser or this graphics card cannot draw the sand. */
export async function createStage() {
  const canvas = { sand: $('[data-sand]'), sea: $('[data-sea-canvas]'), fx: $('[data-fx]') };
  const css = getComputedStyle(root);
  const tone = (name) => rgb(css.getPropertyValue(`--${name}`).trim());

  let sand = null;
  let sea = null;
  try {
    sand = createSand(canvas.sand, { sandLight: tone('sand-light'), sandDark: tone('sand-dark'), damp: tone('damp'), sea: tone('mid'), foam: tone('foam') });
    sea = sand && createSea(canvas.sea, { film: tone('film'), shallow: tone('shallow'), mid: tone('mid'), deep: tone('deep'), foam: tone('foam') });
    if (!sand || !sea) return null;
    // The programs compile in the background. A graphics card that does not take them is found out here, before anything relies on the sand.
    const latest = performance.now() + 4000;
    while (!(sand.ready && sea.ready) && performance.now() < latest) await new Promise((go) => { setTimeout(go, 6); });
    sand.open();
    sea.open();
  } catch (error) {
    console.warn('The sand could not be drawn, showing plain lines instead.', error);
    return null;
  }

  const fx = createFx(canvas.fx);

  // ── size and place ──────────────────────────────────────────────────────────────────────────
  // On touch screens the page scrolls without asking us, so there the canvases travel with the
  // page and reach a little past the screen. Drawings then never slide around on the sand.
  const view = { top: 0, height: beach.h, over: 0, fixed: null };
  let quality = 1;
  let bodyHeight = 0;

  function resize() {
    canvas.sand.style.height = '';
    const tall = Math.max(canvas.sand.clientHeight, beach.h);
    view.over = beach.coarse ? Math.round(tall * 0.16) : 0;
    view.height = tall + view.over * 2;
    for (const c of Object.values(canvas)) c.style.height = `${view.height}px`;
    bodyHeight = document.body.offsetHeight;
    const dpr = devicePixelRatio || 1;
    const sandMax = beach.coarse ? 1.75 : 2;
    sand.resize(beach.w, view.height, Math.max(1, Math.min(sandMax, dpr) * quality));
    sea.resize(beach.w, view.height, Math.max(0.75, Math.min(beach.coarse ? 1.25 : 1.4, dpr) * quality));
    fx.resize(beach.w, view.height);
    view.fixed = null;
    all = true;
  }

  function settle() {
    const fixed = beach.flows && beach.cam <= 0;
    if (fixed !== view.fixed) {
      view.fixed = fixed;
      for (const c of Object.values(canvas)) {
        c.style.position = fixed ? 'fixed' : 'absolute';
        c.style.transform = fixed ? `translate3d(0,${-view.over}px,0)` : '';
      }
    }
    if (fixed) {
      view.top = -view.over;
      return;
    }
    const top = clamp(0, Math.max(0, bodyHeight - view.height), beach.scroll - view.over);
    view.top = top - beach.scroll;
    for (const c of Object.values(canvas)) c.style.transform = `translate3d(0,${top}px,0)`;
  }

  // ── what needs painting ─────────────────────────────────────────────────────────────────────
  let all = true;
  const patches = [];
  /** Repaint everything. */
  const refresh = () => { all = true; };
  /** Repaint a part of a world, in px. */
  const patch = (world, x, y, w, h) => {
    if (!all) patches.push([x, y + beach.tops[world], w, h]);
  };

  const drawings = new Set(); // { world, strokes, x, y, w, h, drawn, fill, depth }
  const dents = new Set(); // { world, set }
  const pressed = { x: 0, y: 0, r: 0, show: 0 }; // the portrait and its ring on the cover, see parts/portrait.js

  // ── the sea ─────────────────────────────────────────────────────────────────────────────────
  const unit = () => beach.u / 14.4;
  const small = () => beach.w < 761 || beach.w / beach.h < 0.8;

  /** Waterlines, in px on the screen. */
  const shores = {
    hero() {
      const k = unit();
      const top = beach.flows ? 0 : beach.tops.hero;
      if (beach.compact) {
        // As close to the name and the portrait as the highest wave allows.
        const [x, y] = beach.dry;
        const clear = 46;
        return { origin: [x + SEAWARD[0] * clear, y + SEAWARD[1] * clear + top], normal: SEAWARD, wave: [12, 330, 5, 140], phase: [2.4, 0.6], reach: 24 };
      }
      return { origin: [beach.w - Math.max(0, beach.w / 2 - 50 * beach.u) * 0.5 - 14.2 * beach.u, 21.5 * beach.u + top], normal: SEAWARD, wave: [40 * k, 560 * k, 13 * k, 240 * k], phase: [2.2, 0.6], reach: 50 * k };
    },
    corner() {
      return { origin: [beach.w * 0.835, beach.h * 0.36], normal: SEAWARD, wave: [46, 560, 14, 240], phase: [2.2, 0.6], reach: 58 };
    },
    right() {
      return { origin: [beach.w, beach.h * 0.5], normal: [1, 0], wave: [30, 640, 12, 260], phase: [0.4, 2.1], reach: 20 };
    },
    sea(y) {
      return { origin: [beach.w * 0.5, y], normal: [0, 1], wave: [small() ? 16 : 30, small() ? 520 : 1050, small() ? 7 : 13, small() ? 230 : 430], phase: [0.6, 1.7], reach: small() ? 40 : 64 };
    },
  };

  const distances = (shore) =>
    [[0, 0], [beach.w, 0], [0, beach.h], [beach.w, beach.h]].map(([x, y]) => (x - shore.origin[0]) * shore.normal[0] + (y - shore.origin[1]) * shore.normal[1]);
  /** How far the water must rise to hide the whole screen, and how far it must fall to leave it. */
  const cover = (shore) => 760 - Math.min(...distances(shore));
  const leave = (shore) => -Math.max(...distances(shore)) - 330;

  // The water as it is right now, or null when there is none on screen.
  let water = null;
  const setWater = (next) => { water = next; };

  /** How deep a point on the screen is under water, in px behind the leading edge. Negative on dry sand. */
  function depth(x, y) {
    if (!water || api.aboard?.(x, y)) return -9999;
    const { shore, tide } = water;
    const qx = x - shore.origin[0];
    const qy = y - shore.origin[1];
    const along = qy * shore.normal[0] - qx * shore.normal[1];
    const out = qx * shore.normal[0] + qy * shore.normal[1];
    const bend = shore.wave[0] * Math.sin((along / shore.wave[1]) * 6.2832 + shore.phase[0]) + shore.wave[2] * Math.sin((along / shore.wave[3]) * 6.2832 + shore.phase[1]);
    return out - bend + shore.reach * swash(along, beach.time) + tide;
  }
  waitForWater((x, y) => depth(x, y) > -30);

  // Rings around whoever is swimming.
  const rings = Array.from({ length: 6 }, () => ({ x: 0, y: 0, age: 1, strength: 0 }));
  let nextRing = 0;
  const ripple = (x, y, strength = 1) => {
    rings[nextRing] = { x, y, age: 0, strength };
    nextRing = (nextRing + 1) % rings.length;
  };

  const shift = (shore) => ({ ...shore, origin: [shore.origin[0], shore.origin[1] - view.top] });

  // ── every frame ─────────────────────────────────────────────────────────────────────────────
  const wet = { all: 0 };
  let warmth = 0;
  let glint = 0;
  let seaShown = null;
  let slow = 0;
  let painted = 0;
  let last = { top: NaN, hero: NaN, walk: NaN, wet: -1, warmth: -1, shore: '' };

  function render(dt) {
    if (!painted) root.classList.add('is-sandy');
    settle();
    const { tops } = beach;

    const wetShore = water?.wetsSand ? water.shore : null;
    const key = wetShore ? `${wetShore.origin.map(Math.round)}${wetShore.normal}` : '';
    if (tops.hero !== last.hero || tops.walk !== last.walk || Math.abs(wet.all - last.wet) > 0.004 || Math.abs(warmth - last.warmth) > 0.004 || key !== last.shore || view.top !== last.top) all = true;

    if (all || patches.length) {
      const visible = [];
      for (const d of drawings) {
        if (!d.strokes || d.drawn <= 0 || d.depth <= 0 || !seen(d.world)) continue;
        const y = d.y + tops[d.world] - view.top;
        if (y > view.height + 40 || y + d.h < -40) continue;
        visible.push({ strokes: d.strokes, x: d.x, y, scale: 1, drawn: d.drawn, fill: d.fill, depth: d.depth });
      }
      const prints = [];
      for (const d of dents) if (d.set.count && seen(d.world)) prints.push({ set: d.set, cam: [0, view.top - tops[d.world]] });

      if (all) glint = beach.time;
      const world = beach.walking ? 'walk' : 'hero';
      const scene = {
        cam: [0, view.top - tops[world]],
        drawings: visible,
        prints,
        pressed: pressed.r > 0 && seen('hero') ? { ...pressed, y: pressed.y + tops.hero - view.top } : null,
        now: beach.now,
        life: 9,
        // A patch has to match the sand around it, so it gets the wetness and light of the last full picture.
        wet: { all: all ? wet.all : last.wet },
        shore: wetShore && shift(wetShore),
        warmth: all ? warmth : last.warmth,
        time: glint,
        ripple: beach.time,
      };
      if (all) {
        sand.render(scene);
        painted += 1;
        last = { top: view.top, hero: tops.hero, walk: tops.walk, wet: wet.all, warmth, shore: key };
        // Too slow for this machine: paint fewer pixels rather than drop frames.
        slow = dt > 0.0235 ? slow + 1 : Math.max(0, slow - 0.5);
        if (slow > 26 && quality > 0.55) {
          quality *= 0.8;
          slow = 0;
          resize();
        }
      } else {
        for (const [x, y, w, h] of merge(patches)) sand.render({ ...scene, rect: [x - 14, y - view.top - 14, w + 28, h + 28] });
      }
      all = false;
      patches.length = 0;
    }

    if (water) {
      for (const [i, r] of rings.entries()) {
        r.age = Math.min(1, r.age + dt / 1.5);
        sea.rings.set([r.x, r.y - view.top, r.age, r.age >= 1 ? 0 : r.strength], i * 4);
      }
      sea.render({ shore: shift(water.shore), time: beach.time, tide: water.tide, surge: water.surge || 0, ebb: water.ebb || 0, scroll: [0, view.top + (water.scroll || 0)] });
    }
    if (!!water !== seaShown) {
      seaShown = !!water;
      canvas.sea.style.visibility = seaShown ? 'visible' : 'hidden';
    }
    fx.draw(dt, view.top);
  }

  const seen = (world) => (beach.flows ? (world === 'walk') === beach.walking : true);

  // Many small patches cost more than one bigger one.
  function merge(list) {
    const out = [];
    for (const r of list) {
      const hit = out.find((o) => r[0] < o[0] + o[2] + 60 && r[0] + r[2] > o[0] - 60 && r[1] < o[1] + o[3] + 60 && r[1] + r[3] > o[1] - 60);
      if (!hit) {
        out.push(r.slice());
        continue;
      }
      const right = Math.max(hit[0] + hit[2], r[0] + r[2]);
      const bottom = Math.max(hit[1] + hit[3], r[1] + r[3]);
      hit[0] = Math.min(hit[0], r[0]);
      hit[1] = Math.min(hit[1], r[1]);
      hit[2] = right - hit[0];
      hit[3] = bottom - hit[1];
    }
    return out;
  }

  canvas.sand.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    root.classList.add('flat');
  });
  canvas.sand.addEventListener('webglcontextrestored', () => location.reload());

  const api = {
    sand,
    fx,
    view,
    drawings,
    dents,
    pressed,
    wet,
    shores,
    resize,
    render,
    refresh,
    patch,
    setWater,
    depth,
    cover,
    leave,
    ripple,
    small,
    get water() { return water; },
    get painted() { return painted; },
    set warmth(v) { warmth = clamp(0, 1, v); },
    /** A set of footprints, dots or dents that belongs to one world. */
    prints(world) {
      const entry = { world, set: sand.prints() };
      dents.add(entry);
      return entry.set;
    },
    mix,
    smooth,
  };
  return api;
}
