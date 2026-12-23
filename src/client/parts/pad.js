// A patch of sand for whoever is visiting. Point at it and you hold the stick. Then let the tide take it.
import { $, $$, beach, gsap, onEnter, placeIn } from '../beach.js';
import { trace } from '../carve.js';

const DIG = 6.4; // half the width of the groove, px
const SPOTS = [[0.5, 0.5], [0.2, 0.42], [0.8, 0.56], [0.35, 0.7], [0.66, 0.3]];
const LIMIT = 9000; // strokes the patch can hold; the oldest go first

export const createPad = (stage, drawings, sticks) => $$('[data-pad]').map((pad) => patch(pad, stage, drawings, sticks))[0] || null;

function patch(pad, stage, drawings, sticks) {
  const section = pad.closest('.section');
  if (stage.plain) {
    // Nothing to dig in without WebGL, so do not promise it.
    section.hidden = true;
    return null;
  }
  const walk = $('[data-walk]');
  const edge = drawings.of($('.pad-edge', pad));
  const art = { world: 'walk', strokes: stage.sand.strokes(), x: 0, y: 0, w: 0, h: 0, drawn: 1.01, fill: 0, depth: 1 };
  stage.drawings.add(art);
  let data = [];
  let stroke = null;
  let busy = false;

  const upload = () => art.strokes.upload(new Float32Array(data), 35048);
  const touchAll = () => stage.patch('walk', art.x - 30, art.y - 30, art.w + 60, art.h + 60);
  function wipe() {
    data = [];
    upload();
    art.depth = 1;
    touchAll();
  }
  beach.on('layout', () => {
    const was = art.w;
    Object.assign(art, placeIn(pad, walk));
    if (was && Math.abs(was - art.w) > 2) wipe();
  });

  function line(a, b, r0, r1) {
    data.push(a[0], a[1], b[0], b[1], r0, r1, 0, 0.0001, 0);
    if (data.length > 9 * LIMIT) data.splice(0, 9 * 400);
    const m = 26;
    stage.patch('walk', art.x + Math.min(a[0], b[0]) - m, art.y + Math.min(a[1], b[1]) - m, Math.abs(a[0] - b[0]) + m * 2, Math.abs(a[1] - b[1]) + m * 2);
  }

  // ── your hand ───────────────────────────────────────────────────────────────────────────────
  let hand = null;
  const at = (e) => {
    const box = pad.getBoundingClientRect();
    return [Math.min(art.w - 14, Math.max(14, e.clientX - box.left)), Math.min(art.h - 14, Math.max(14, e.clientY - box.top))];
  };
  const hold = (p) => {
    hand ??= sticks?.hold(pad, 'walk', art.x + p[0], art.y + p[1]) || null;
    pad.classList.toggle('has-stick', !!hand);
  };
  const drop = () => {
    hand?.leave();
    hand = null;
    pad.classList.remove('has-stick');
  };

  pad.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch' && !busy) hold(at(e)); });
  pad.addEventListener('pointerleave', () => { if (!stroke) drop(); });
  pad.addEventListener('pointerdown', (e) => {
    if (e.button || busy) return;
    pad.setPointerCapture(e.pointerId);
    const p = at(e);
    hold(p);
    stroke = { last: p, r: DIG * 0.8, travelled: 0 };
    line(p, [p[0] + 0.1, p[1]], stroke.r, stroke.r);
    upload();
    hand?.move(art.x + p[0], art.y + p[1], true);
    stage.fx.puff(art.x + p[0], art.y + p[1], 'walk', { count: 5, power: 60, lift: 80, size: 1.4 });
  });
  pad.addEventListener('pointermove', (e) => {
    const now = at(e);
    if (!stroke) {
      if (!busy && e.pointerType !== 'touch') hold(now);
      hand?.move(art.x + now[0], art.y + now[1], false);
      return;
    }
    const points = e.getCoalescedEvents?.() || [];
    for (const c of points.length ? points : [e]) {
      const p = at(c);
      const d = Math.hypot(p[0] - stroke.last[0], p[1] - stroke.last[1]);
      if (d < 3) continue;
      // Quick strokes skim the surface, slow ones dig in. A pen may press.
      const press = e.pointerType === 'pen' && e.pressure ? 0.6 + e.pressure * 0.9 : 1;
      const r = stroke.r + (DIG * press * (1.18 - Math.min(0.42, d * 0.014)) - stroke.r) * 0.3;
      line(stroke.last, p, stroke.r, r);
      stroke.travelled += d;
      if (stroke.travelled > 22) {
        stroke.travelled = 0;
        stage.fx.puff(art.x + p[0], art.y + p[1], 'walk', { count: 3, power: 50, lift: 70, size: 1.4 });
      }
      stroke.last = p;
      stroke.r = r;
    }
    hand?.move(art.x + now[0], art.y + now[1], true);
    upload();
  });
  const stop = (e) => {
    if (!stroke) return;
    stroke = null;
    if (e.pointerType === 'touch' || !pad.matches(':hover')) drop();
  };
  pad.addEventListener('pointerup', stop);
  pad.addEventListener('pointercancel', stop);

  // ── ready-made ideas ────────────────────────────────────────────────────────────────────────
  const shapes = $('template[data-stamps]', section);
  let next = 0;
  function stamp(name, spot = SPOTS[next++ % SPOTS.length]) {
    if (busy) return;
    const size = Math.min(190, art.h * 0.44, art.w * 0.4);
    const holder = shapes.content.querySelector(`[data-name="${name}"]`).cloneNode(true);
    holder.style.cssText = `position:absolute;left:0;top:0;width:${size}px;height:${size}px;visibility:hidden`;
    pad.append(holder);
    const drawn = trace(holder);
    holder.remove();
    const ox = Math.min(art.w - size - 16, Math.max(16, spot[0] * art.w - size / 2));
    const oy = Math.min(art.h - size - 16, Math.max(16, spot[1] * art.h - size / 2));
    const s = drawn.data;
    const total = s.length / 9;
    let done = 0;
    const add = (until) => {
      for (; done < total && s[done * 9 + 6] <= until; done++) {
        const k = done * 9;
        line([ox + s[k], oy + s[k + 1]], [ox + s[k + 2], oy + s[k + 3]], Math.max(4.6, s[k + 4]), Math.max(4.6, s[k + 5]));
        if (done % 6 === 5) stage.fx.puff(art.x + ox + s[k + 2], art.y + oy + s[k + 3], 'walk', { count: 2, power: 50, lift: 70, size: 1.4 });
      }
      upload();
    };
    if (beach.still) {
      add(1);
      return;
    }
    const helper = sticks?.hold(holder, 'walk', art.x + ox, art.y + oy);
    const clock = { t: 0 };
    gsap.to(clock, {
      t: 1,
      duration: 1.15,
      ease: 'sine.inOut',
      onUpdate() {
        if (busy) return;
        const [x, y, down] = drawn.tip(clock.t);
        helper?.move(art.x + ox + x, art.y + oy + y, down);
        add(clock.t);
      },
      onComplete: () => helper?.leave(),
    });
  }
  for (const button of $$('[data-stamp]', section)) button.addEventListener('click', () => stamp(button.dataset.stamp));

  // Someone was here before you. It shows what the patch is for.
  onEnter(pad, () => gsap.delayedCall(beach.still ? 0 : 2.1, () => { if (!data.length) stamp('sun', [0.13, 0.36]); }));

  // ── the tide ────────────────────────────────────────────────────────────────────────────────
  const wave = { tide: 0, surge: 0.5, ebb: 0 };
  $('[data-pad-clear]', section).addEventListener('click', () => {
    if (busy) return;
    if (beach.still) {
      wipe();
      return;
    }
    busy = true;
    stroke = null;
    drop();
    wave.tide = stage.leave(stage.shores.right()) + 180;
    wave.ebb = 0;
    stage.guest = () => ({ shore: stage.shores.right(), tide: wave.tide, surge: wave.surge, ebb: wave.ebb, scroll: beach.cam, wetsSand: false });
    beach.emit('wave');
    gsap.timeline()
      .to(wave, { tide: beach.w - art.x + 190, duration: 1.55, ease: 'power2.out' })
      .to(wave, { ebb: 1, duration: 0.2 }, '-=0.35')
      // Grooves soften as the water runs over them.
      .to([art, edge].filter(Boolean), { depth: 0.4, duration: 0.6, onUpdate: touchAll }, 0.6)
      .add(() => {
        wipe();
        if (edge) drawings.erase(edge);
      }, 1.42)
      .to(wave, { tide: -760, duration: 2.1, ease: 'power1.in' }, 1.7)
      .add(() => {
        stage.guest = null;
        busy = false;
        if (edge) drawings.draw(edge, { stick: true, speed: 1.4 });
      });
  });
  return { stamp };
}
