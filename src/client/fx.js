// Flying sand, splashes, chalk dust, bubbles, the shadow of a foot about to land, and fish when the page is under water.
import { beach, mix } from './beach.js';

const TAU = Math.PI * 2;

export function createFx(canvas) {
  const ctx = canvas.getContext('2d');
  const bits = [];
  const feet = [];
  const fish = [];
  let ratio = 1;
  let used = false;

  const css = getComputedStyle(document.documentElement);
  const tone = (name) => css.getPropertyValue(`--${name}`).trim();
  const SAND = [tone('sand-light'), tone('sand-dark'), tone('sand-deep'), tone('damp')];
  const WATER = [tone('foam'), tone('film'), tone('lagoon-light')];
  const CHALK = tone('cream');
  const SHADE = tone('shade');

  // One soft footprint shadow, drawn once.
  const foot = document.createElement('canvas');
  foot.width = foot.height = 96;
  {
    const f = foot.getContext('2d');
    f.filter = 'blur(5px)';
    f.fillStyle = SHADE;
    f.translate(48, 48);
    f.beginPath();
    f.ellipse(1, 24, 9, 12, 0, 0, TAU);
    f.ellipse(4, 4, 7, 20, 0, 0, TAU);
    f.ellipse(0, -16, 14, 13, 0.2, 0, TAU);
    f.fill();
  }

  const add = (bit) => {
    if (bits.length < 420) bits.push(bit);
  };

  return {
    resize(w, h) {
      ratio = Math.min(1.5, devicePixelRatio || 1);
      canvas.width = Math.round(w * ratio);
      canvas.height = Math.round(h * ratio);
    },

    /** Sand thrown up at a point of the beach. dir is an angle, or nothing for all around. */
    puff(x, y, world, { count = 10, power = 90, dir = null, spread = 1.2, lift = 120, size = 1.7 } = {}) {
      if (beach.still) return;
      for (let i = 0; i < count; i++) {
        const a = dir === null ? Math.random() * TAU : dir + (Math.random() - 0.5) * spread * 2;
        const v = power * (0.3 + Math.random() * 0.9);
        add({ kind: 0, world, x, y, z: 1, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.75, vz: lift * (0.4 + Math.random() * 0.9), size: size * (0.6 + Math.random() * 0.9), life: 1, fade: 1.3 + Math.random(), tone: SAND[(Math.random() * 4) | 0] });
      }
    },

    splash(x, y, world, { count = 14, power = 130, lift = 210 } = {}) {
      if (beach.still) return;
      for (let i = 0; i < count; i++) {
        const a = Math.random() * TAU;
        const v = power * (0.3 + Math.random() * 0.8);
        add({ kind: 1, world, x, y, z: 2, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.6, vz: lift * (0.4 + Math.random() * 0.8), size: 1.6 + Math.random() * 3.2, life: 1, fade: 1.2, tone: WATER[(Math.random() * 3) | 0] });
      }
    },

    /** Chalk that falls off the board. */
    dust(x, y, world) {
      if (beach.still) return;
      add({ kind: 3, world, x: x + (Math.random() - 0.5) * 6, y, vx: (Math.random() - 0.5) * 16, vy: 14 + Math.random() * 36, size: 0.9 + Math.random() * 1.2, life: 1, fade: 1.5 + Math.random() });
    },

    bubble(x, y, size = 3 + Math.random() * 6) {
      if (beach.still) return;
      add({ kind: 2, world: 'screen', x, y, z: 0, vx: (Math.random() - 0.5) * 22, vy: -50 - Math.random() * 70, vz: 0, size, life: 1, fade: 0.55 + Math.random() * 0.4, seed: Math.random() * 9 });
    },

    /** The shadow of a foot coming down, just before its print appears. */
    footfall(x, y, world, angle, size, left) {
      if (beach.still) return;
      feet.push({ x, y, world, angle, size, left, t: 0 });
    },

    /** Swimmers pass by while the wave covers the page. */
    school(on) {
      if (!on) {
        fish.length = 0;
        return;
      }
      if (fish.length) return;
      const n = beach.w < 700 ? 5 : 9;
      for (let i = 0; i < n; i++) {
        const back = i % 3 === 2;
        fish.push({ x: back ? beach.w + 60 + Math.random() * 300 : -80 - Math.random() * 460, y: beach.h * (0.16 + Math.random() * 0.72), v: (back ? -1 : 1) * (210 + Math.random() * 190), s: 0.7 + Math.random() * 1.1, p: Math.random() * TAU });
      }
      fish.push({ x: -160, y: beach.h * 0.58, v: 150, s: 2.1, p: 0, turtle: true });
    },

    draw(dt, viewTop = 0) {
      if (!bits.length && !feet.length && !fish.length) {
        if (used) {
          ctx.setTransform(1, 0, 0, 1, 0, 0);
          ctx.clearRect(0, 0, canvas.width, canvas.height);
        }
        used = false;
        return;
      }
      used = true;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.setTransform(ratio, 0, 0, ratio, 0, -viewTop * ratio);

      for (let i = fish.length - 1; i >= 0; i--) {
        const f = fish[i];
        f.x += f.v * dt;
        f.p += dt * (f.turtle ? 5 : 12);
        const y = f.y + Math.sin(f.p * 0.3) * 14;
        ctx.save();
        ctx.translate(f.x, y);
        ctx.scale(Math.sign(f.v) * f.s, f.s);
        ctx.globalAlpha = 0.26;
        ctx.fillStyle = '#06323f';
        ctx.beginPath();
        if (f.turtle) {
          const w = Math.sin(f.p) * 0.5;
          ctx.ellipse(0, 0, 27, 20, 0, 0, TAU);
          ctx.ellipse(33, 0, 9, 7, 0, 0, TAU);
          ctx.fill();
          for (const side of [-1, 1]) {
            ctx.beginPath();
            ctx.ellipse(14 - w * 8, side * 25, 8, 19, side * (0.7 + w), 0, TAU);
            ctx.ellipse(-20, side * 19, 6, 10, side * (-0.8 - w * 0.6), 0, TAU);
            ctx.fill();
          }
        } else {
          const w = Math.sin(f.p) * 5;
          ctx.moveTo(24, 0);
          ctx.bezierCurveTo(14, -10, -8, -9, -20, w * 0.4);
          ctx.lineTo(-34, -9 + w);
          ctx.lineTo(-29, w * 0.9);
          ctx.lineTo(-34, 9 + w);
          ctx.lineTo(-20, w * 0.4);
          ctx.bezierCurveTo(-8, 9, 14, 10, 24, 0);
          ctx.fill();
        }
        ctx.restore();
        if (f.x > beach.w + 420 || f.x < -640) fish.splice(i, 1);
      }

      for (let i = feet.length - 1; i >= 0; i--) {
        const f = feet[i];
        f.t += dt / 0.13;
        if (f.t >= 1) {
          feet.splice(i, 1);
          continue;
        }
        const k = 1 - f.t;
        const s = (f.size / 62) * (1 + k * 0.5);
        ctx.save();
        ctx.translate(f.x + k * 16, f.y + beach.tops[f.world] + k * 20);
        ctx.rotate(f.angle);
        ctx.scale(f.left ? -s : s, s);
        ctx.globalAlpha = 0.4 * f.t;
        ctx.drawImage(foot, -48, -48);
        ctx.restore();
      }

      for (let i = bits.length - 1; i >= 0; i--) {
        const b = bits[i];
        const top = b.world === 'screen' ? 0 : beach.tops[b.world];
        if (b.kind === 2) {
          b.life -= dt * b.fade;
          b.x += (b.vx + Math.sin(beach.now * 5 + b.seed) * 26) * dt;
          b.y += b.vy * dt;
          if (b.life <= 0) {
            bits.splice(i, 1);
            continue;
          }
          ctx.globalAlpha = Math.min(1, b.life * 2.4) * 0.85;
          ctx.strokeStyle = WATER[0];
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(b.x, b.y, b.size * mix(1.25, 1, b.life), 0, TAU);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(b.x - b.size * 0.35, b.y - b.size * 0.35, b.size * 0.2, 0, TAU);
          ctx.stroke();
          continue;
        }
        if (b.kind === 3) {
          b.life -= dt * b.fade;
          b.vy += 120 * dt;
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          if (b.life <= 0) {
            bits.splice(i, 1);
            continue;
          }
          ctx.globalAlpha = b.life * 0.85;
          ctx.fillStyle = CHALK;
          ctx.fillRect(b.x, b.y + top, b.size, b.size);
          continue;
        }
        b.vz -= 620 * dt;
        b.z += b.vz * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        if (b.z <= 0) {
          b.z = 0;
          b.vx *= 0.2;
          b.vy *= 0.2;
          b.vz = 0;
          b.life -= dt * b.fade * 2.4;
        }
        if (b.life <= 0) {
          bits.splice(i, 1);
          continue;
        }
        const x = b.x;
        const y = b.y + top;
        if (b.z > 2) {
          ctx.globalAlpha = 0.2 * b.life;
          ctx.fillStyle = SHADE;
          ctx.beginPath();
          ctx.arc(x + b.z * 0.4, y + b.z * 0.3, b.size, 0, TAU);
          ctx.fill();
        }
        ctx.globalAlpha = b.life;
        ctx.fillStyle = b.tone;
        ctx.beginPath();
        ctx.arc(x, y - b.z, b.size * (1 + b.z * 0.006), 0, TAU);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    },
  };
}
