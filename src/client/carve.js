// Turns inline SVG line art into stick strokes the sand can dig.
// Works on anything: handwriting, icons, the portrait, or an SVG you add yourself.

const SHAPES = 'path, circle, ellipse, line, polyline, polygon, rect';

// Small repeatable wobble so a stroke never has a machine-made edge.
function wobble(x, seed) {
  const i = Math.floor(x);
  const f = x - i;
  const h = (n) => {
    const s = Math.sin(n * 127.1 + seed * 311.7) * 43758.5453;
    return s - Math.floor(s);
  };
  const t = f * f * (3 - 2 * f);
  return h(i) * (1 - t) + h(i + 1) * t;
}

const TAKES = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, Z: 0 };

/**
 * The lines of a path as points close together, one list for every time the pen comes down. Null when it has arcs in it.
 * The browser's getPointAtLength walks the whole path for every single point, which takes too long for handwriting.
 */
function follow(d, step) {
  const lines = [];
  let out = [];
  let [x, y, startX, startY, bendX, bendY] = [0, 0, 0, 0, 0, 0];
  const curve = (x1, y1, x2, y2, x3, y3) => {
    const n = Math.max(1, Math.ceil((Math.hypot(x1 - x, y1 - y) + Math.hypot(x2 - x1, y2 - y1) + Math.hypot(x3 - x2, y3 - y2)) / step));
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      const u = 1 - t;
      const [a, b, c, e] = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
      out.push([a * x + b * x1 + c * x2 + e * x3, a * y + b * y1 + c * y2 + e * y3]);
    }
    [bendX, bendY, x, y] = [x2, y2, x3, y3];
  };
  const straight = (x1, y1) => {
    [bendX, bendY, x, y] = [x1, y1, x1, y1];
    out.push([x, y]);
  };
  let before = '';
  for (const [, letter, rest] of d.matchAll(/([mlhvcsqtaz])([^mlhvcsqtaz]*)/gi)) {
    const kind = letter.toUpperCase();
    if (kind === 'A') return null;
    const own = letter !== kind; // small letters count from where the pen is
    const all = (rest.match(/[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi) || []).map(Number);
    const take = TAKES[kind];
    let i = 0;
    do {
      const n = all.slice(i, i + take).map((v, k) => (own ? v + (kind === 'V' || (kind !== 'H' && k % 2) ? y : x) : v));
      if (n.length < take) break;
      if (kind === 'M' && !i) {
        [x, y, startX, startY, bendX, bendY] = [n[0], n[1], n[0], n[1], n[0], n[1]];
        out = [[x, y]];
        lines.push(out);
      } else if (kind === 'M' || kind === 'L') straight(n[0], n[1]);
      else if (kind === 'H') straight(n[0], y);
      else if (kind === 'V') straight(x, n[0]);
      else if (kind === 'Z') straight(startX, startY);
      else if (kind === 'C') curve(...n);
      else if (kind === 'S') curve(...('CS'.includes(before) ? [2 * x - bendX, 2 * y - bendY] : [x, y]), ...n);
      else {
        // One bend instead of two: the same curve with two bends has them at two thirds of the way.
        const [qx, qy] = kind === 'Q' ? n : 'QT'.includes(before) ? [2 * x - bendX, 2 * y - bendY] : [x, y];
        const [ex, ey] = n.slice(-2);
        curve(x + (qx - x) / 1.5, y + (qy - y) / 1.5, ex + (qx - ex) / 1.5, ey + (qy - ey) / 1.5, ex, ey);
        [bendX, bendY] = [qx, qy];
      }
      before = kind;
      i += take;
    } while (take && i < all.length);
  }
  return lines.filter((line) => line.length > 1);
}

/** The same line with a point every 3.5 px. */
function even(line, scale) {
  const far = [0];
  for (let i = 1; i < line.length; i++) far.push(far[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  const total = far.at(-1);
  const n = Math.max(1, Math.round((total * scale) / 3.5));
  const points = [];
  for (let i = 0, k = 1; i <= n; i++) {
    const at = (total * i) / n;
    while (k < line.length - 1 && far[k] < at) k++;
    const f = Math.min(1, Math.max(0, (at - far[k - 1]) / (far[k] - far[k - 1] || 1)));
    points.push([line[k - 1][0] + (line[k][0] - line[k - 1][0]) * f, line[k - 1][1] + (line[k][1] - line[k - 1][1]) * f]);
  }
  return points;
}

/** The strokes of a shape, in its own units. The stick lifts where the line does. */
function strokes(shape, scale) {
  const lines = shape.tagName === 'path' ? follow(shape.getAttribute('d') || '', 1.2 / scale) : null;
  if (lines) return lines.map((line) => even(line, scale));
  const total = shape.getTotalLength();
  const n = Math.max(1, Math.round((total * scale) / 3.5));
  const out = [[]];
  for (let i = 0; i <= n; i++) {
    const { x, y } = shape.getPointAtLength((total * i) / n);
    const last = out.at(-1).at(-1);
    if (last && Math.hypot(x - last[0], y - last[1]) > (total / n) * 1.6) out.push([]); // too far for one step, so the pen was in the air
    out.at(-1).push([x, y]);
  }
  return out;
}

// Drop points that lie on a straight run.
function thin(points, tolerance) {
  if (points.length < 3) return points;
  const keep = new Uint8Array(points.length);
  keep[0] = keep[points.length - 1] = 1;
  const stack = [[0, points.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    const [ax, ay] = points[a];
    const [bx, by] = points[b];
    const dx = bx - ax;
    const dy = by - ay;
    const len = Math.hypot(dx, dy) || 1e-6;
    let worst = 0;
    let at = -1;
    for (let i = a + 1; i < b; i++) {
      const [px, py] = points[i];
      const off = Math.hypot(dx, dy) < 1e-3 ? Math.hypot(px - ax, py - ay) : Math.abs((px - ax) * dy - (py - ay) * dx) / len;
      if (off > worst) {
        worst = off;
        at = i;
      }
    }
    if (worst > tolerance || (at > 0 && b - a > 9)) {
      keep[at] = 1;
      stack.push([a, at], [at, b]);
    }
  }
  return points.filter((_, i) => keep[i]);
}

/**
 * Reads every drawn shape under `root` and returns the strokes in px from root's top-left corner.
 * data: x0 y0 x1 y1 | half-width half-width | time time | kind
 */
export function trace(root) {
  const box = root.getBoundingClientRect();
  const lines = [];
  let seed = 1;

  for (const shape of root.querySelectorAll(SHAPES)) {
    if (shape.closest('defs, clipPath, mask, symbol') || shape.getAttribute('stroke') === 'none') continue;
    const m = shape.getScreenCTM();
    if (!m) continue;
    const scale = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)) || 1;
    const half = ((parseFloat(getComputedStyle(shape).strokeWidth) || 1) * scale) / 2;
    let drawn = [];
    try {
      drawn = strokes(shape, scale);
    } catch {
      continue; // an empty or broken shape
    }
    for (const stroke of drawn) {
      const points = stroke.map(([x, y]) => [m.a * x + m.c * y + m.e - box.left, m.b * x + m.d * y + m.f - box.top]);
      lines.push({ points: thin(points, 0.22), half, seed: seed++ });
    }
  }

  // Lay the strokes out in time: drawing takes as long as it is long, plus a lift between strokes.
  let clock = 0;
  let last = null;
  for (const line of lines) {
    const start = line.points[0];
    if (last) clock += 18 + Math.hypot(start[0] - last[0], start[1] - last[1]) * 0.22;
    line.at = clock;
    let s = 0;
    line.s = [0];
    for (let i = 1; i < line.points.length; i++) {
      s += Math.hypot(line.points[i][0] - line.points[i - 1][0], line.points[i][1] - line.points[i - 1][1]);
      line.s.push(s);
    }
    line.length = Math.max(s, 2);
    clock += line.length;
    last = line.points[line.points.length - 1];
  }
  const total = clock || 1;

  const out = [];
  const marks = [];
  for (const line of lines) {
    const { points, half, s, length, at } = line;
    const pen = (i) => {
      const enter = Math.min(1, 0.72 + (s[i] / (half * 2.6)) * 0.28);
      const leave = Math.min(1, 0.58 + ((length - s[i]) / (half * 3.2)) * 0.42);
      return half * (0.88 + 0.22 * wobble(s[i] * 0.035, line.seed)) * (length < half * 3 ? 1 : enter * leave);
    };
    if (points.length === 1) points.push([points[0][0] + 0.01, points[0][1]]);
    for (let i = 1; i < points.length; i++) {
      const t0 = (at + s[i - 1]) / total;
      const t1 = (at + s[i]) / total;
      out.push(...points[i - 1], ...points[i], pen(i - 1), pen(i), t0, t1, 0);
      marks.push([t0, t1, points[i - 1], points[i]]);
    }
  }

  return {
    data: new Float32Array(out),
    length: total,
    width: box.width,
    height: box.height,
    /** Where the stick is when `p` of the drawing is done: [x, y, touching]. */
    tip(p) {
      if (!marks.length) return [0, 0, false];
      let lo = 0;
      let hi = marks.length - 1;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (marks[mid][1] < p) lo = mid + 1;
        else hi = mid;
      }
      const [t0, t1, a, b] = marks[lo];
      if (p < t0 && lo > 0) {
        // in the air, on the way to the next stroke
        const [, was, , from] = marks[lo - 1];
        const k = (p - was) / Math.max(1e-6, t0 - was);
        const e = k * k * (3 - 2 * k);
        return [from[0] + (a[0] - from[0]) * e, from[1] + (a[1] - from[1]) * e - Math.sin(k * Math.PI) * 14, false];
      }
      const k = Math.max(0, Math.min(1, (p - t0) / Math.max(1e-6, t1 - t0)));
      return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, true];
    },
  };
}
