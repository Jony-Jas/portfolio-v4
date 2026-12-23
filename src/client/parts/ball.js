// The beach ball. A real sphere, turned by a real rotation, so it rolls the way you push it.
import { $, beach, root } from '../beach.js';
import { rgb } from '../gl/gl.js';

const SIZE = 260;
const R = 92; // radius in canvas px
const CX = 118;
const CY = 112;

export function createBall(stage, crab) {
  const canvas = $('[data-ball]');
  const hero = $('.hero');
  if (!canvas || !hero) return null;
  const ctx = canvas.getContext('2d');
  const css = getComputedStyle(root);
  const tone = (name) => rgb(css.getPropertyValue(`--${name}`).trim()).map((v) => v * 255);
  const wedges = ['coral', 'cream', 'sun', 'cream', 'lagoon', 'cream'].map(tone);
  const cap = tone('cream');

  // Everything that never changes: which pixels, their normals, their light.
  const image = ctx.createImageData(R * 2 + 4, R * 2 + 4);
  const W = image.width;
  const pixels = [];
  for (let y = 0; y < W; y++) {
    for (let x = 0; x < W; x++) {
      const nx = (x - W / 2 + 0.5) / R;
      const ny = (y - W / 2 + 0.5) / R;
      const d = Math.hypot(nx, ny);
      if (d > 1.012) continue;
      const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
      const sun = Math.max(0, nx * -0.5 + ny * -0.56 + nz * 0.66);
      const shine = Math.max(0, nx * -0.36 + ny * -0.4 + nz * 0.84) ** 60;
      const bounce = Math.max(0, ny * 0.6 + nx * 0.4) * (1 - nz) * 0.25;
      pixels.push({ i: (y * W + x) * 4, nx, ny, nz, light: 0.5 + sun * 0.58 + bounce, shine: shine * 210 + (d < 0.99 ? Math.max(0, nx * -0.42 + ny * -0.46 + nz * 0.78) ** 14 * 26 : 0), alpha: Math.min(1, Math.max(0, (1.006 - d) * R)) * 255 });
    }
  }

  // The white cap starts tipped towards you, so every colour shows. The columns are the ball's own axes.
  const unit = (v) => v.map((k) => k / Math.hypot(...v));
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const pole = unit([-0.36, -0.52, 0.72]);
  const side = unit(cross([0.3, 1, 0.1], pole));
  const third = cross(side, pole);
  let m = [0, 1, 2].flatMap((i) => [side[i], pole[i], third[i]]);
  const off = document.createElement('canvas');
  off.width = off.height = W;
  const offCtx = off.getContext('2d');

  function paint() {
    const { data } = image;
    for (const p of pixels) {
      const x = m[0] * p.nx + m[3] * p.ny + m[6] * p.nz;
      const y = m[1] * p.nx + m[4] * p.ny + m[7] * p.nz;
      const z = m[2] * p.nx + m[5] * p.ny + m[8] * p.nz;
      const turn = (Math.atan2(z, x) / 6.28318 + 0.5) * 6;
      const wedge = Math.min(5, turn | 0);
      const edge = turn - wedge;
      const seam = Math.min(edge, 1 - edge) * Math.sqrt(1 - Math.min(1, y * y)) < 0.018 ? 0.86 : 1;
      const c = Math.abs(y) > 0.955 ? cap : wedges[wedge];
      const ring = Math.abs(Math.abs(y) - 0.955) < 0.012 ? 0.82 : 1;
      const light = p.light * (Math.abs(y) > 0.955 ? 1 : seam) * ring;
      // The shaded side goes warm, not grey.
      data[p.i] = c[0] * Math.min(1.06, light * 1.05) + p.shine;
      data[p.i + 1] = c[1] * Math.min(1.04, light) + p.shine;
      data[p.i + 2] = c[2] * Math.min(1.02, light * 0.97) + p.shine;
      data[p.i + 3] = p.alpha;
    }
    offCtx.putImageData(image, 0, 0);
    ctx.clearRect(0, 0, SIZE, SIZE);
    const h = ball.air;
    const s = ctx.createRadialGradient(CX + 24 + h * 0.9, CY + 44 + h * 1.1, R * 0.35, CX + 24 + h * 0.9, CY + 44 + h * 1.1, R * 1.06);
    s.addColorStop(0, `rgb(74 45 16 / ${0.42 - Math.min(0.22, h / 260)})`);
    s.addColorStop(0.6, `rgb(74 45 16 / ${0.24 - Math.min(0.12, h / 420)})`);
    s.addColorStop(1, 'rgb(74 45 16 / 0)');
    ctx.fillStyle = s;
    ctx.fillRect(0, 0, SIZE, SIZE);
    ctx.drawImage(off, CX - W / 2, CY - W / 2);
  }

  const ball = { x: 0, y: 0, vx: 0, vy: 0, air: 0, va: 0, r: 40, home: [0, 0], placed: false, held: false, float: { x: 0, y: 0, k: 0.98, turn: 0, carry: 0, i: 5 } };
  let scale = 0.5;

  beach.on('layout', () => {
    scale = canvas.offsetWidth / SIZE;
    ball.r = R * scale;
    ball.home = beach.compact ? [beach.w * 0.865, hero.offsetHeight - parseFloat(getComputedStyle(hero).paddingBottom) + 3 * beach.u] : [beach.w / 2 + 8.2 * beach.u, Math.min(hero.offsetHeight - ball.r - 24, 51 * beach.u + (hero.offsetHeight - 62.5 * beach.u) * 0.3)];
    if (!ball.placed || beach.still) [ball.x, ball.y] = ball.home;
    ball.placed = true;
    paint();
    show([0, 0]);
  });

  function spin(dx, dy) {
    const d = Math.hypot(dx, dy);
    if (d < 0.01) return false;
    // Roll about the axis that lies flat, square to where it goes.
    const a = d / ball.r;
    const [ux, uy] = [-dy / d, dx / d];
    const c = Math.cos(a);
    const s = Math.sin(a);
    const t = 1 - c;
    const r = [t * ux * ux + c, t * ux * uy, s * uy, t * ux * uy, t * uy * uy + c, -s * ux, -s * uy, s * ux, c];
    const q = m;
    m = [
      r[0] * q[0] + r[1] * q[3] + r[2] * q[6], r[0] * q[1] + r[1] * q[4] + r[2] * q[7], r[0] * q[2] + r[1] * q[5] + r[2] * q[8],
      r[3] * q[0] + r[4] * q[3] + r[5] * q[6], r[3] * q[1] + r[4] * q[4] + r[5] * q[7], r[3] * q[2] + r[4] * q[5] + r[5] * q[8],
      r[6] * q[0] + r[7] * q[3] + r[8] * q[6], r[6] * q[1] + r[7] * q[4] + r[8] * q[7], r[6] * q[2] + r[7] * q[5] + r[8] * q[8],
    ];
    return true;
  }

  const show = ([dx, dy]) => { canvas.style.transform = `translate3d(${(ball.x + dx - CX * scale).toFixed(1)}px,${(ball.y + dy - ball.air - CY * scale).toFixed(1)}px,0)`; };

  function kick(fx, fy, power) {
    const dx = ball.x - fx;
    const dy = ball.y - fy;
    const d = Math.hypot(dx, dy) || 1;
    ball.vx += (dx / d) * power;
    ball.vy += (dy / d) * power;
    ball.va = Math.max(ball.va, power * 0.28);
    stage.fx.puff(ball.x - (dx / d) * ball.r * 0.6, ball.y + ball.r * 0.5, 'hero', { count: 9, power: 90, dir: Math.atan2(dy, dx), spread: 0.9 });
    beach.emit('kick');
  }

  let grab = null;
  canvas.addEventListener('pointerdown', (e) => {
    const dx = e.clientX - ball.x;
    const dy = e.clientY - beach.tops.hero - ball.y;
    if (Math.hypot(dx, dy) > ball.r * 1.15) return;
    canvas.setPointerCapture(e.pointerId);
    grab = { dx, dy, t: beach.now, x: e.clientX, y: e.clientY, moved: 0 };
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!grab) return;
    grab.moved += Math.abs(e.clientX - grab.x) + Math.abs(e.clientY - grab.y);
    grab.x = e.clientX;
    grab.y = e.clientY;
  });
  const release = (e) => {
    if (!grab) return;
    if (grab.moved < 8) kick(e.clientX, e.clientY - beach.tops.hero + ball.r * 0.4, 620);
    grab = null;
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', () => { grab = null; });

  if (beach.still) return ball;
  let was = '';
  beach.on('tick', (dt) => {
    if (beach.walking && beach.flows) {
      ball.float.carry = 0;
      return;
    }
    const from = [ball.x, ball.y];
    if (grab && grab.moved >= 8) {
      const tx = grab.x - grab.dx;
      const ty = grab.y - beach.tops.hero - grab.dy;
      ball.vx = (tx - ball.x) * 14;
      ball.vy = (ty - ball.y) * 14;
      ball.air += (26 - ball.air) * Math.min(1, dt * 10);
      ball.va = 0;
    } else {
      ball.va -= 1500 * dt;
      ball.air += ball.va * dt;
      if (ball.air <= 0) {
        ball.air = 0;
        ball.va = ball.va < -90 ? -ball.va * 0.52 : 0;
      }
      const drag = Math.exp(-dt * (ball.air > 2 ? 0.35 : 1.25));
      ball.vx *= drag;
      ball.vy *= drag;
      // The crab shoves it out of the way.
      if (crab && !beach.coarse) {
        const c = crab.state;
        const dx = ball.x - c.x;
        const dy = ball.y - (c.y - beach.tops.hero);
        const d = Math.hypot(dx, dy) || 1;
        const near = ball.r + 26;
        if (d < near && ball.air < 30) {
          const push = Math.max(0, (c.vx * dx + c.vy * dy) / d);
          ball.vx += (dx / d) * ((near - d) * 9 + push * 0.32);
          ball.vy += (dy / d) * ((near - d) * 9 + push * 0.32);
        }
      }
      // The sea gives it back.
      const water = stage.water;
      const deep = stage.depth(ball.x, ball.y);
      if (water && deep > 6 && !(water.flood > 0.02)) {
        const [nx, ny] = water.shore.normal;
        const pull = Math.min(1, deep / 70) * 420;
        ball.vx = (ball.vx - nx * pull * dt) * Math.exp(-dt * 1.1);
        ball.vy = (ball.vy - ny * pull * dt) * Math.exp(-dt * 1.1);
      }
    }
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    const [l, r, t, b] = [ball.r, beach.w - ball.r, ball.r + 60, hero.offsetHeight - ball.r];
    if (ball.x < l || ball.x > r) {
      ball.x = Math.min(r, Math.max(l, ball.x));
      ball.vx *= -0.62;
    }
    if (ball.y < t || ball.y > b) {
      ball.y = Math.min(b, Math.max(t, ball.y));
      ball.vy *= -0.62;
    }
    const rolled = spin(ball.x - from[0], ball.y - from[1]);
    Object.assign(ball.float, { x: ball.x, y: ball.y });
    const carried = stage.carry?.(ball.float, dt) || [0, 0];
    const now = `${ball.x.toFixed(1)} ${ball.y.toFixed(1)} ${ball.air.toFixed(1)} ${carried[0].toFixed(1)} ${carried[1].toFixed(1)}`;
    if (now === was) return;
    if (rolled || ball.air > 0 || carried[0]) {
      if (carried[0]) spin(carried[0] * 0.012, carried[1] * 0.012);
      paint();
    }
    was = now;
    show(carried);
  });
  return Object.assign(ball, { kick });
}
