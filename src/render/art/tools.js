// Small helpers for drawing with code. Everything here runs at build time and returns SVG text.

/** Same numbers on every build, so the art never shifts between deploys. */
export function random(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const n = (x) => +x.toFixed(1);
export const at = (r, deg) => [n(r * Math.cos((deg * Math.PI) / 180)), n(r * Math.sin((deg * Math.PI) / 180))];

/** A closed, soft shape through the given points. */
export function blob(points, tension = 1) {
  const p = points;
  const k = tension / 6;
  let d = `M${n(p[0][0])} ${n(p[0][1])}`;
  for (let i = 0; i < p.length; i++) {
    const a = p[(i - 1 + p.length) % p.length];
    const b = p[i];
    const c = p[(i + 1) % p.length];
    const e = p[(i + 2) % p.length];
    d += `C${n(b[0] + (c[0] - a[0]) * k)} ${n(b[1] + (c[1] - a[1]) * k)} ${n(c[0] - (e[0] - b[0]) * k)} ${n(c[1] - (e[1] - b[1]) * k)} ${n(c[0])} ${n(c[1])}`;
  }
  return `${d}Z`;
}

/** An open, soft line through the given points. */
export function line(points, tension = 1) {
  const p = points;
  const k = tension / 6;
  let d = `M${n(p[0][0])} ${n(p[0][1])}`;
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[Math.max(0, i - 1)];
    const b = p[i];
    const c = p[i + 1];
    const e = p[Math.min(p.length - 1, i + 2)];
    d += `C${n(b[0] + (c[0] - a[0]) * k)} ${n(b[1] + (c[1] - a[1]) * k)} ${n(c[0] - (e[0] - b[0]) * k)} ${n(c[1] - (e[1] - b[1]) * k)} ${n(c[0])} ${n(c[1])}`;
  }
  return d;
}

const silhouette = (svg) =>
  svg
    .replace(/\s(fill|stroke)-opacity="[^"]*"/g, '')
    .replace(/\s(fill|stroke)="(?!none)[^"]*"/g, ' $1="currentColor"');

/**
 * An object that lies on the sand. The art is drawn twice: once as its own soft shadow.
 * size: natural width in px, shadow: [x, y, blur] in px, shape: a simpler outline for the shadow
 */
export function thing(name, { box, art, size, shape = '', shadow = [7, 9, 5], strength = 0.34, className = '', attrs = '', style = '' }) {
  const [x, y, w, h] = box;
  const view = `viewBox="${x} ${y} ${w} ${h}"`;
  const cast = shape || silhouette(art);
  return `<span class="thing thing-${name} ${className}" style="--w:${size};--ratio:${n(h / w * 1000) / 1000};--sx:${shadow[0]}px;--sy:${shadow[1]}px;--sb:${shadow[2]}px;--so:${strength};${style}" ${attrs} aria-hidden="true"><svg class="thing-shade" ${view} focusable="false">${cast}</svg><svg class="thing-art" ${view} focusable="false">${art}</svg></span>`;
}
