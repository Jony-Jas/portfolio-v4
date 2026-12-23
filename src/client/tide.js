// Scrolling, and the wave that turns the page.
// Between the cover and the walk the page is pinned while the sea comes in (flood) and leaves again (ebb).
// Links that go far travel the same way: the wave covers the screen, the page changes underneath it.
import Lenis from 'lenis';
import { $, $$, SEAWARD, beach, clamp, config, ease, gsap, mix, placeIn, root, smooth } from './beach.js';

/** How much of the last screen is sea. */
export const SEA = (small) => (small ? 0.36 : 0.4);

export function createTide(stage) {
  const cover = $('[data-tide]');
  const hero = $('.hero');
  const afloat = $('.hero-afloat');
  const walk = $('[data-walk]');
  const seaSection = $('[data-sea]');
  const links = $$('[data-nav]');

  beach.flows = root.classList.contains('flows') && config.flood && !!cover;
  if (!beach.flows) root.classList.remove('flows');
  beach.walking = !beach.flows;

  // One hidden ruler turns the CSS lengths into px.
  const ruler = (style) => {
    const i = document.createElement('i');
    i.style.cssText = `position:absolute;left:0;top:0;visibility:hidden;pointer-events:none;${style}`;
    (hero || document.body).append(i);
    return i;
  };
  const floodRuler = ruler('width:calc(100*var(--u,14.4px));height:var(--flood)');
  const ebbRuler = ruler('width:1px;height:var(--ebb)');

  const lenis = beach.still ? null : new Lenis({ autoRaf: false, lerp: 0.115, smoothWheel: true, syncTouch: false, prevent: (el) => el.closest?.('dialog, .screen') });
  const plan = { flood: 0, ebb: 0, start: 0, sections: [], walk: 0, sea: null };

  function measure() {
    beach.w = root.clientWidth;
    beach.h = innerHeight;
    beach.u = floodRuler.offsetWidth / 100;
    beach.compact = !!hero && getComputedStyle(hero).display === 'grid';
    const letters = hero && $$('.hero-name .hand', hero).at(-1);
    if (letters) {
      const name = placeIn(letters, hero);
      const face = placeIn($('.hero-portrait', hero), hero);
      const r = Math.min(face.w, face.h) / 2;
      const ends = [[name.x + name.w, name.y + name.h * 0.12], [face.x + face.w / 2 + SEAWARD[0] * r, face.y + face.h / 2 + SEAWARD[1] * r]];
      const reach = ([x, y]) => x * SEAWARD[0] + y * SEAWARD[1];
      beach.dry = reach(ends[1]) > reach(ends[0]) ? ends[1] : ends[0];
    }
    plan.flood = beach.flows ? floodRuler.offsetHeight : 0;
    plan.ebb = beach.flows ? ebbRuler.offsetHeight : 0;
    plan.start = beach.flows ? plan.flood + plan.ebb : walk.getBoundingClientRect().top + scrollY;
    plan.walk = walk.offsetHeight;
    plan.sections = $$('.section', walk).filter((el) => el.offsetHeight).map((el) => {
      const { y, h } = placeIn(el, walk);
      return { id: el.id, el, y, h };
    });
    plan.sea = seaSection ? plan.sections.find((s) => s.el === seaSection) : null;
    lenis?.resize();
  }

  // ── the page turn ───────────────────────────────────────────────────────────────────────────
  let turn = 0; // px of scroll the wave has answered to
  let direction = 1;
  let idle = 0;
  let washing = null;
  let wetness = 0;
  let sunshine = 0; // seconds the sand has had to dry since the last wave
  let current = '';
  let snap = true;

  const place = (el, y) => { if (el) el.style.transform = y ? `translate3d(0,${y}px,0)` : ''; };

  function update(dt) {
    const s = Math.max(0, scrollY);
    const moved = s - beach.scroll;
    beach.speed = dt > 0 ? ease(beach.speed, moved / dt, 18, dt) : 0;
    if (Math.abs(beach.speed) < 1) beach.speed = 0;
    if (Math.abs(moved) > 0.5) direction = Math.sign(moved);
    beach.scroll = s;

    if (beach.flows) {
      const { flood, ebb, start } = plan;
      turn = snap || Math.abs(s - turn) < 0.4 ? s : ease(turn, s, beach.coarse ? 13 : 24, dt);
      snap = false;
      const walking = turn >= flood;
      beach.cam = walking ? Math.max(0, s - start) : 0;
      beach.tops.hero = 0;
      beach.tops.walk = -beach.cam;
      // The eye follows the wave, so keep each page pinned until the wave has done its work.
      place(hero, !walking && s > start ? s - start : 0);
      place(afloat, !walking && s > start ? s - start : 0);
      place(walk, walking && s < flood ? s - flood : 0);
      if (walking !== beach.walking) {
        beach.walking = walking;
        root.classList.toggle('is-washed', walking);
        root.classList.toggle('is-dry', !walking);
        beach.emit('turn', walking);
      }
    } else {
      beach.cam = s - plan.start;
      beach.tops.hero = -s;
      beach.tops.walk = plan.start - s;
    }

    // Once the wave is on its way it finishes by itself.
    if (beach.flows && !washing && s > plan.flood * 0.1 && s < plan.start - 2 && !beach.pointer.down && !lenis.isScrolling) {
      idle += dt;
      if (idle > 0.12) {
        idle = 0;
        const target = direction > 0 ? plan.start : 0;
        lenis.scrollTo(target, { duration: clamp(0.9, 2.1, (Math.abs(target - s) / beach.h) * 0.95), easing: (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2) });
      }
    } else idle = 0;

    const water = washing || stage.guest?.() || natural();
    stage.setWater(water);
    beach.under = !!water && water.tide > stage.cover(water.shore) - 520;
    stage.fx.school(beach.under);
    if (beach.under && Math.random() < dt * 16) stage.fx.bubble(Math.random() * beach.w, beach.h * (0.35 + Math.random() * 0.7));

    // Sand dries as you walk away from the water.
    sunshine = water && !water.end && !stage.guest ? 0 : sunshine + (beach.calm ? 0 : dt);
    const target = beach.flows && beach.walking ? (1 - smooth(0, beach.h * 0.85, beach.cam)) * (1 - smooth(3, 34, sunshine) * 0.86) : 0;
    wetness = washing?.left || (beach.flows && beach.walking && beach.cam <= 0 && water?.ebb && !water.end) ? 1 : ease(wetness, target, 0.9, dt);
    stage.wet.all = wetness < 0.01 ? 0 : wetness;
    stage.warmth = plan.walk > beach.h ? clamp(0, 1, beach.cam / (plan.walk - beach.h)) * 0.55 : 0;
    where();
  }

  /** The water nobody asked for: the cover's sea, the flood, the ebb, and the sea at the end. */
  function natural() {
    if (beach.flows && !beach.walking) {
      const k = clamp(0, 1, turn / plan.flood);
      const shore = stage.shores.hero();
      return { shore, tide: stage.cover(shore) * (k * 0.42 + k * k * 0.58), surge: smooth(0, 0.42, k), ebb: 0, wetsSand: true, flood: k };
    }
    if (beach.flows && turn < plan.start - 1) {
      const e = clamp(0, 1, (turn - plan.flood) / plan.ebb);
      const shore = stage.shores.hero();
      const run = e * e * (3 - 2 * e);
      return { shore, tide: mix(stage.cover(shore), stage.leave(shore), mix(e, run, 0.6)), surge: mix(1, 0.5, e), ebb: smooth(0.02, 0.14, e) };
    }
    if (!beach.flows && hero && beach.tops.hero > -beach.h * 1.1) {
      return { shore: stage.shores.hero(), tide: 0, surge: 0, ebb: 0.4, wetsSand: true, scroll: -beach.tops.hero };
    }
    if (plan.sea) {
      const bottom = beach.tops.walk + plan.sea.y + plan.sea.h;
      const line = bottom - beach.h * SEA(stage.small());
      if (line < beach.h + 300) {
        const arrive = smooth(0, 1, (beach.h + 300 - line) / (beach.h * 0.7));
        return { shore: stage.shores.sea(line), tide: mix(-90, 0, arrive) + (stage.rise || 0), surge: 0.1, ebb: 0.45, wetsSand: true, scroll: beach.cam, end: true };
      }
    }
    return null;
  }

  // ── going places ────────────────────────────────────────────────────────────────────────────
  function jump(y) {
    if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
    else scrollTo(0, y);
    snap = true;
    beach.scroll = scrollY;
  }

  const targetOf = (id) => {
    const s = plan.sections.find((x) => x.id === id);
    if (!s) return 0;
    const limit = root.scrollHeight - innerHeight;
    return Math.min(limit, plan.start + s.y);
  };

  function wash(y, done) {
    if (washing) return;
    const from = stage.water || { shore: stage.shores.corner() };
    const w = { shore: from.shore, tide: from.tide ?? stage.leave(from.shore), surge: from.surge || 0, ebb: 0, scroll: from.scroll || 0, wetsSand: from.wetsSand, to: 0, calm: 0, left: false };
    washing = w;
    lenis.stop();
    beach.emit('wave');
    gsap.timeline()
      .to(w, { tide: stage.cover(w.shore), surge: 1, duration: 1.05, ease: 'power2.in' })
      .add(() => {
        jump(y);
        washing = null;
        update(0);
        const rest = stage.water;
        w.shore = rest?.shore || stage.shores.corner();
        w.to = rest ? rest.tide : stage.leave(w.shore);
        w.calm = rest?.surge || 0;
        w.tide = stage.cover(w.shore);
        w.scroll = rest?.scroll || 0;
        w.wetsSand = false;
        w.ebb = 1;
        w.left = beach.walking;
        washing = w;
      })
      .to(w, { tide: () => w.to, duration: 1.25, ease: 'power2.inOut' })
      .to(w, { surge: () => w.calm, duration: 0.6 }, '<0.65')
      .add(() => {
        washing = null;
        lenis.start();
        done?.();
      });
  }

  function go(id, { focus = true } = {}) {
    const y = targetOf(id);
    const heading = document.getElementById(`${id}-title`);
    const arrive = () => { if (focus) heading?.focus({ preventScroll: true }); };
    const distance = Math.abs(y - beach.scroll);
    if (!lenis) {
      jump(y);
      arrive();
      return;
    }
    if (distance < 4) {
      arrive();
      return;
    }
    const nextPage = beach.flows && Math.abs(y - plan.start) < 2 && beach.scroll < plan.flood;
    if (nextPage) lenis.scrollTo(y, { duration: 2.7, easing: (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2), onComplete: arrive });
    else if (distance > beach.h * 1.7 || (beach.flows && Math.min(y, beach.scroll) < plan.start - 2)) wash(y, arrive);
    else lenis.scrollTo(y, { duration: 1.1, onComplete: arrive });
  }

  addEventListener('click', (e) => {
    const link = e.target.closest?.('a[href^="#"]');
    if (!link || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const id = decodeURIComponent(link.getAttribute('href').slice(1));
    if (id && id !== hero?.id && !plan.sections.some((s) => s.id === id)) return;
    e.preventDefault();
    beach.emit('leave');
    if (location.hash !== `#${id}`) history.pushState(null, '', `#${id}`);
    go(id);
  });
  addEventListener('popstate', () => go(decodeURIComponent(location.hash.slice(1)) || hero?.id || '', { focus: false }));

  // Tabbing into something the wave still hides brings you to it. When someone tabs very fast, only the last stop counts.
  let looking = 0;
  addEventListener('focusin', (e) => {
    cancelAnimationFrame(looking);
    if (!walk.contains(e.target) || !e.target.matches(':focus-visible')) return;
    looking = requestAnimationFrame(() => {
      const box = e.target.getBoundingClientRect();
      if (beach.walking && box.top > 70 && box.bottom < beach.h - 20) return;
      jump(plan.start + placeIn(e.target, walk).y - beach.h * 0.4);
    });
  });

  // ── where are we ────────────────────────────────────────────────────────────────────────────
  function where() {
    let id = hero?.id || '';
    if (beach.walking) {
      const y = beach.cam + beach.h * 0.45;
      for (const s of plan.sections) if (s.y <= y) id = s.id;
      if (!beach.flows && beach.cam < -beach.h * 0.45) id = hero?.id || id;
    }
    if (id === current) return;
    current = id;
    for (const a of links) {
      if (a.dataset.nav === id) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    }
    beach.emit('section', id);
  }

  root.classList.toggle('is-dry', beach.flows);

  return {
    lenis,
    plan,
    measure,
    update,
    jump,
    go,
    targetOf,
    get direction() { return direction; },
    get washing() { return !!washing; },
    /** Start where the address says. */
    begin() {
      const id = decodeURIComponent(location.hash.slice(1));
      if (id && plan.sections.some((s) => s.id === id)) jump(targetOf(id));
      update(0);
    },
    /** Keep your place on the beach when the window changes size. */
    keep(fn) {
      const y = beach.cam;
      const s = beach.walking && beach.cam > 0 && plan.sections.findLast((x) => x.y <= y + 1);
      const k = s ? (y - s.y) / s.h : 0;
      fn();
      if (s && beach.flows) {
        const now = plan.sections.find((x) => x.id === s.id);
        const to = plan.start + now.y + k * now.h;
        if (Math.abs(to - scrollY) > 2) jump(to);
      }
    },
  };
}
