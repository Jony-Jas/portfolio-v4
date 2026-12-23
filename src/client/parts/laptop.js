// Four planks are tabs. Pick one and the laptop types the answer.
import { $, $$, beach, gsap, onEnter } from '../beach.js';

export function createLaptop() {
  for (const laptop of $$('[data-laptop]')) {
    const section = laptop.closest('.section');
    const tabs = $$('[role="tab"]', section);
    const panels = $$('[role="tabpanel"]', laptop);
    const idle = $('.screen-idle', laptop);
    const screen = $('.screen', laptop);
    let now = 0;
    let typing = null;

    function type(panel) {
      typing?.kill();
      const command = $('.screen-command', panel);
      const rows = $$('.screen-out > div, .screen-link', panel);
      if (beach.still) return;
      const n = command.textContent.length;
      gsap.set(rows, { opacity: 0 });
      gsap.set(idle, { opacity: 0 });
      typing = gsap.timeline()
        .fromTo(command, { clipPath: 'inset(-20% 100% -20% 0)' }, { clipPath: 'inset(-20% 0% -20% 0)', duration: Math.max(0.3, n * 0.034), ease: `steps(${n})` }, 0.12)
        .to(rows, { opacity: 1, duration: 0.01, stagger: 0.085 }, '+=0.2')
        .to(idle, { opacity: 1, duration: 0.01 }, '+=0.12');
    }

    function select(i, { focus = false, quiet = false } = {}) {
      now = i;
      tabs.forEach((t, k) => {
        t.setAttribute('aria-selected', String(k === i));
        t.tabIndex = k === i ? 0 : -1;
      });
      panels.forEach((p, k) => { p.hidden = k !== i; });
      screen.scrollTop = 0;
      if (focus) tabs[i].focus({ preventScroll: true });
      if (quiet) return;
      beach.emit('thud');
      type(panels[i]);
    }

    tabs.forEach((tab, i) => {
      tab.addEventListener('click', () => i !== now && select(i));
      tab.addEventListener('keydown', (e) => {
        const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
        const to = step ? (now + step + tabs.length) % tabs.length : e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : -1;
        if (to < 0) return;
        e.preventDefault();
        select(to, { focus: true });
      });
    });
    select(0, { quiet: true });
    if (beach.still) continue;

    // The planks land one after the other, then the laptop wakes up.
    const leans = tabs.map((t) => t.style.getPropertyValue('--lean'));
    gsap.set(tabs, { opacity: 0, transition: 'none' });
    onEnter($('.planks', section), () => {
      gsap.fromTo(tabs, { opacity: 0, x: -90, rotation: (i) => (i % 2 ? 9 : -9) }, { opacity: 1, x: 0, rotation: 0, duration: 0.8, ease: 'back.out(1.5)', stagger: 0.09, clearProps: 'all', onComplete: () => tabs.forEach((t, i) => t.style.setProperty('--lean', leans[i])) });
    });
    gsap.set($$('.screen-command, .screen-out > div', panels[0]), { opacity: 0 });
    onEnter(laptop, () => {
      gsap.set($('.screen-command', panels[0]), { opacity: 1 });
      type(panels[0]);
    });
  }
}
