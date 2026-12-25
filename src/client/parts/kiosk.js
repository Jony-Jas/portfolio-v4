// The planks are tabs. Pick one, and its answer is chalked up: the sponge wipes the slate, then the chalk writes.
import { $, $$, beach, clamp, gsap, onEnter, placeIn } from '../beach.js';

const PACE = 1150; // px of writing per second
const LONGEST = 1.35; // seconds, however much there is to write
const HIDDEN = 'inset(-20% 100% -20% -6%)';

export function createKiosk(stage, tide) {
  for (const kiosk of $$('[data-kiosk]')) {
    const section = kiosk.closest('.section');
    const tabs = $$('[role="tab"]', section);
    const panels = $$('[role="tabpanel"]', kiosk);
    const slate = $('.kiosk-slate', kiosk);
    const smear = $('.kiosk-smear', kiosk);
    const [sponge, chalk] = [$('.kiosk-sponge', kiosk), $('.kiosk-chalk', kiosk)];
    let now = 0;
    let seen = false; // nobody writes for an empty beach
    let work = null;

    // ── what stands on the slate ──────────────────────────────────────────────────────────────
    /** Everything that is written in one go: the title, a word, a link. */
    const marks = (panel) => $$('.kiosk-title, .hand, .is-print, .kiosk-link', panel).filter((el) => !el.parentElement.closest('.kiosk-link'));
    const hide = (panel) => marks(panel).forEach((el) => { el.style.clipPath = HIDDEN; });
    function tidy(panel) {
      panel.style.clipPath = '';
      marks(panel).forEach((el) => { el.style.clipPath = ''; });
    }

    /** The sponge goes to and fro over what stands there, and the words go with it. */
    function wipe(panel, tl) {
      const home = placeIn(sponge, kiosk);
      const box = placeIn(panel, kiosk);
      const [left, right] = [box.x - home.w * 0.2, box.x + box.w - home.w * 0.9];
      const run = { k: 0 };
      tl.to(sponge, { x: left - home.x, y: box.y - home.y - home.h * 0.3, rotation: -10, duration: 0.17, ease: 'power2.out', onStart: () => beach.emit('wipe') }, 0)
        .to(smear, { opacity: 1, duration: 0.3 }, 0.12)
        .to(run, {
          k: 1, duration: 0.44, ease: 'sine.inOut',
          onUpdate() {
            const lane = Math.min(2, Math.floor(run.k * 3));
            const along = run.k * 3 - lane;
            const y = run.k * (box.h - home.h * 0.4);
            gsap.set(sponge, { x: (lane % 2 ? right + (left - right) * along : left + (right - left) * along) - home.x, y: box.y + y - home.y - home.h * 0.3, rotation: lane % 2 ? 9 : -9 });
            panel.style.clipPath = `inset(${y + home.h * 0.4}px -10% -10% -10%)`;
          },
          onComplete() {
            panel.classList.remove('is-leaving');
            tidy(panel);
          },
        }, 0.17)
        .to(sponge, { x: 0, y: 0, rotation: 0, duration: 0.34, ease: 'power2.inOut' }, 0.61)
        .to(smear, { opacity: 0, duration: 2.4, ease: 'power1.in' }, 0.7);
      return 0.44; // when the chalk may set off
    }

    /** The chalk writes word after word, from left to right, and leaves a little dust. */
    function write(panel, tl, start) {
      const home = placeIn(chalk, kiosk);
      const at = kiosk.getBoundingClientRect();
      const world = placeIn(kiosk, $('[data-walk]'));
      let end = 0;
      const plan = marks(panel).map((el) => {
        const box = el.getBoundingClientRect();
        const from = end;
        const to = from + clamp(0.03, 0.42, box.width / PACE);
        end = to + 0.012;
        return { el, from, to, x: box.left - at.left, y: box.top - at.top, w: box.width, h: box.height };
      });
      if (!plan.length) return;
      const run = { t: 0 };
      const long = Math.min(LONGEST, end);
      let i = 0;
      let dust = 0;
      const tip = (m, k) => ({ x: m.x + m.w * k - home.x, y: m.y + m.h * (0.62 + Math.sin((m.x + m.w * k) * 0.42) * 0.2) - home.y - home.h / 2 });
      tl.to(chalk, { ...tip(plan[0], 0), rotation: -54, duration: 0.24, ease: 'power2.out' }, start)
        .to(run, {
          t: end, duration: long, ease: 'none',
          onUpdate() {
            for (; i < plan.length && plan[i].to <= run.t; i++) plan[i].el.style.clipPath = '';
            const m = plan[i];
            if (!m) return;
            const k = clamp(0, 1, (run.t - m.from) / (m.to - m.from));
            m.el.style.clipPath = `inset(-20% ${100 - k * 100}% -20% -6%)`;
            const { x, y } = tip(m, k);
            gsap.set(chalk, { x, y, rotation: -54 + Math.sin(run.t * 42) * 5 });
            if (beach.now - dust < 0.045) return;
            dust = beach.now;
            stage.fx.dust(world.x + home.x + x, world.y + home.y + y + home.h / 2, 'walk');
            beach.emit('chalk');
          },
        }, start + 0.24)
        .to(chalk, { x: 0, y: 0, rotation: 0, duration: 0.36, ease: 'power2.inOut', onStart: () => tidy(panel) }, start + 0.24 + long);
    }

    /** Where the board stands below the planks, it may be out of sight. Then the page goes there, no further than it has to. */
    function bringIntoView() {
      const { top, bottom } = kiosk.getBoundingClientRect();
      if (bottom - innerHeight < slate.offsetHeight * 0.3) return 0;
      const y = scrollY + Math.min(bottom - innerHeight + 20, top - 84);
      if (tide.lenis) tide.lenis.scrollTo(y, { duration: 0.9, easing: (t) => 1 - (1 - t) ** 3 });
      else tide.jump(y);
      return 0.5; // seconds before there is something to see
    }

    // ── picking a plank ───────────────────────────────────────────────────────────────────────
    function turn(old, next, later = 0) {
      work?.kill();
      for (const p of panels) {
        p.classList.toggle('is-up', p === next);
        p.classList.toggle('is-leaving', p === old && p !== next && seen && !beach.still);
        p.inert = p !== next;
        if (p !== old) tidy(p);
      }
      if (beach.still) return;
      hide(next);
      if (!seen) return;
      work = gsap.timeline({ delay: later });
      write(next, work, old === next ? 0 : wipe(old, work));
    }

    function select(i, { focus = false, later = 0 } = {}) {
      const old = panels[now];
      now = i;
      tabs.forEach((t, k) => {
        t.setAttribute('aria-selected', String(k === i));
        t.tabIndex = k === i ? 0 : -1;
      });
      if (focus) tabs[i].focus({ preventScroll: true });
      beach.emit('thud');
      turn(old, panels[i], later);
    }

    tabs.forEach((tab, i) => {
      tab.addEventListener('click', () => {
        const later = bringIntoView();
        if (i !== now) select(i, { later });
      });
      tab.addEventListener('keydown', (e) => {
        const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
        const to = step ? (now + step + tabs.length) % tabs.length : e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : -1;
        if (to < 0) return;
        e.preventDefault();
        if (to !== now) select(to, { focus: true });
      });
    });
    turn(panels[0], panels[0]);
    if (beach.still) continue;

    // ── how it all arrives: the planks one after the other, then the awning, then the chalk ────
    const leans = tabs.map((t) => t.style.getPropertyValue('--lean'));
    gsap.set(tabs, { opacity: 0, transition: 'none' });
    onEnter($('.planks', section), () => {
      gsap.fromTo(tabs, { opacity: 0, x: -90, rotation: (i) => (i % 2 ? 9 : -9) }, { opacity: 1, x: 0, rotation: 0, duration: 0.8, ease: 'back.out(1.5)', stagger: 0.09, clearProps: 'all', onComplete: () => tabs.forEach((t, i) => t.style.setProperty('--lean', leans[i])) });
    });

    const awning = $('.kiosk-awning', kiosk);
    const cover = [awning, $('.kiosk-shade.is-roof', kiosk)];
    const frills = $$('.kiosk-frill', awning);
    gsap.set(chalk, { transformOrigin: '0% 50%' });
    gsap.set(frills, { transformOrigin: '50% 0%' });
    gsap.set(cover, { transformOrigin: '50% 10%', scaleY: 0.14 });

    /** A breath of wind runs along the awning. */
    function breeze() {
      if (beach.calm) return;
      gsap.timeline({ defaults: { stagger: 0.035, ease: 'sine.inOut' } })
        .to(frills, { scaleY: 1.24, skewX: -8, duration: 0.26 })
        .to(frills, { scaleY: 0.84, skewX: 5, duration: 0.3 }, 0.24)
        .to(frills, { scaleY: 1, skewX: 0, duration: 0.55 }, 0.52);
    }

    let near = false;
    const wind = () => gsap.delayedCall(5 + Math.random() * 6, () => {
      if (near && !document.hidden) breeze();
      wind();
    });
    onEnter(slate, () => {
      gsap.to(cover, { scaleY: 1, duration: 0.85, ease: 'back.out(1.7)', onStart: () => beach.emit('paper') });
      gsap.delayedCall(0.4, breeze);
      seen = true;
      work = gsap.timeline({ delay: 0.35 });
      write(panels[now], work, 0);
      wind();
    }, (inside) => { near = inside; });
  }
}
