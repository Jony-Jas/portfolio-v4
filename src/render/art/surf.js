// Surfboards, driftwood planks and the laptop: the big things that carry real text.
import { at, blob, line, n, random } from './tools.js';

// ── surfboards ──────────────────────────────────────────────────────────────────────────────
// Drawn lying down, nose to the right. Phones stand the same board up, nose to the sky.
const STAND = 'translate(0 1120) rotate(-90)';
const UNSTAND = 'rotate(90) translate(0 -1120)'; // art that keeps its own way up on a standing board
const SLIM = 0.416; // a standing board is stretched this much sideways, so round things start out slim
const round = (y, art) => `<g transform="${UNSTAND}"><g transform="translate(120 ${y}) scale(${SLIM} 1)">${art}</g></g>`;
const STAR = '<path d="M0 -36L8 -10L36 -10L14 6L22 32L0 16L-22 32L-14 6L-36 -10L-8 -10Z" fill="var(--sun)"/>';
const BOARD = 'M14 120C18 66 70 34 170 20C330 -2 640 -4 830 22C960 40 1062 76 1108 120C1062 164 960 200 830 218C640 244 330 242 170 220C70 206 18 174 14 120Z';
const inset = (k) => `translate(${n(560 * (1 - k))} ${n(120 * (1 - k * 0.98))}) scale(${k} ${k * 0.98})`;

const designs = {
  sunset: () => {
    const bands = [['var(--pink)', 372], ['var(--coral)', 306], ['var(--sun-deep)', 236], ['var(--sun)', 164], ['var(--cream)', 88]];
    return `<rect width="1120" height="240" fill="var(--cream)"/>${bands.map(([c, r]) => `<circle cx="1120" cy="120" r="${r}" fill="${c}"/>`).join('')}<path d="M0 0H96V240H0Z" fill="var(--coral)"/><path d="M96 0H118V240H96Z" fill="var(--sun)"/><path d="M130 0H138V240H130Z" fill="var(--pink)"/>`;
  },
  wave: (standing) => {
    const roll = (y, a, len, phase) => {
      let d = `M-20 ${y}`;
      for (let x = -20 + phase; x < 1160; x += len) d += `C${n(x + len * 0.3)} ${n(y - a)} ${n(x + len * 0.42)} ${n(y - a)} ${n(x + len * 0.5)} ${n(y - a * 0.2)}C${n(x + len * 0.62)} ${n(y + a * 0.5)} ${n(x + len * 0.8)} ${n(y + a * 0.4)} ${n(x + len)} ${y}`;
      return `${d}L1160 ${standing ? 1160 : 260}L-20 ${standing ? 1160 : 260}Z`;
    };
    const swell = (y, a, len, phase, fill, width) => {
      const d = roll(y, a, len, phase);
      return `<path d="${d}" fill="var(--${fill})"/><path d="${d.split('L1160')[0]}" fill="none" stroke="var(--cream)" stroke-width="${width}"/>`;
    };
    if (standing) return `<rect width="1120" height="240" fill="var(--lagoon-light)"/><g transform="${UNSTAND}"><path d="M-10 0L250 0L250 250C190 214 80 196 -10 236Z" fill="var(--cream)" fill-opacity=".5"/>${swell(872, 24, 172, -60, 'lagoon', 6)}${swell(946, 20, 138, -20, 'lagoon-deep', 4)}</g>${round(196, '<circle r="44" fill="var(--sun)"/><path d="M-62 0H62M-54 14H54M-42 28H42" stroke="var(--cream)" stroke-opacity=".8" stroke-width="5"/>')}`;
    return `<rect width="1120" height="240" fill="var(--lagoon-light)"/><path d="M700 -10C800 40 880 60 1130 40L1130 -10Z" fill="var(--cream)" fill-opacity=".5"/>${swell(188, 26, 212, -60, 'lagoon', 6)}${swell(212, 20, 164, -20, 'lagoon-deep', 4)}<circle cx="1000" cy="104" r="44" fill="var(--sun)"/><path d="M940 104H1060M948 118H1052M960 132H1040" stroke="var(--lagoon-light)" stroke-width="5"/>`;
  },
  classic: (standing) => `<rect width="1120" height="240" fill="var(--cream)"/><path d="M930 0C900 80 900 160 930 240L1130 240L1130 0Z" fill="var(--navy)"/><path d="M906 0C876 80 876 160 906 240" fill="none" stroke="var(--coral)" stroke-width="9"/><path d="M0 0L150 0C176 80 176 160 150 240L0 240Z" fill="var(--navy)"/><path d="M174 0C200 80 200 160 174 240" fill="none" stroke="var(--coral)" stroke-width="9"/>${standing ? round(132, STAR) : `<g transform="translate(1000 118)">${STAR}</g>`}`,
  palm: () => {
    const r = random(8);
    const leaf = (x, y, a, s) => {
      const p = [at(0, 0), at(s * 0.5, a - 26), at(s, a), at(s * 0.5, a + 26)].map(([u, v]) => [u + x, v + y]);
      return `<path d="${blob(p, 0.9)}"/>`;
    };
    let s = '';
    for (let i = 0; i < 44; i++) {
      const x = i < 24 ? 830 + r() * 300 : -20 + r() * 170;
      s += `<g fill="var(--leaf${['', '-deep', '-light'][i % 3]})">${leaf(x, r() * 240, r() * 360, 60 + r() * 40)}</g>`;
    }
    return `<rect width="1120" height="240" fill="var(--sun-light)"/>${s}<path d="M812 0C784 80 784 160 812 240" fill="none" stroke="var(--cream)" stroke-width="8"/><path d="M160 0C186 80 186 160 160 240" fill="none" stroke="var(--cream)" stroke-width="8"/>`;
  },
  retro: (standing) => {
    // Five colours that run along the rail and turn up towards the nose, each one lying on the last.
    const band = (i) => {
      const o = i * (standing ? 13 : 15);
      const low = (standing ? 200 : 186) + o;
      return `M-20 ${low - 26}C200 ${low + 4} 520 ${low + 12} 700 ${low - 14}C${850 + o} ${low - 40} ${880 + o * 1.6} ${70 + o} ${912 + o * 2.2} -20L1160 -20V260H-20Z`;
    };
    return `<rect width="1120" height="240" fill="var(--cream)"/>${['sun', 'sun-deep', 'coral', 'lagoon', 'navy'].map((c, i) => `<path d="${band(i)}" fill="var(--${c})"/>`).join('')}`;
  },
  reef: (standing) => {
    const r = random(31);
    // A coral grows by splitting in two, again and again.
    const grow = (x, y, a, length, width) => {
      const [dx, dy] = at(length, a);
      const [ex, ey] = [n(x + dx), n(y + dy)];
      const own = `<path d="M${n(x)} ${n(y)}L${ex} ${ey}" stroke-width="${n(width)}"/>`;
      return width < 5 ? own : own + grow(ex, ey, a - 18 - r() * 20, length * 0.8, width * 0.76) + grow(ex, ey, a + 16 + r() * 22, length * 0.78, width * 0.76);
    };
    const fish = (colour) => `<path d="M-26 0C-14 -17 14 -17 26 0C14 17 -14 17 -26 0Z" fill="var(--${colour})"/><path d="M-20 0L-42 -13C-37 -5 -37 5 -42 13Z" fill="var(--${colour})"/><circle cx="13" cy="-4" r="3" fill="var(--navy)"/><path d="M2 -12C-3 -5 -3 5 2 12" fill="none" stroke="var(--cream)" stroke-width="3" stroke-linecap="round"/>`;
    const school = [[912, 84, 'lagoon-deep', 1], [992, 142, 'sun-deep', 0.86], [118, 96, 'lagoon-deep', 0.8]];
    const corals = `<g fill="none" stroke="var(--coral)" stroke-linecap="round">${grow(884, 262, -84, 50, 15)}${grow(1010, 252, -108, 34, 12)}</g><g fill="none" stroke="var(--coral-deep)" stroke-linecap="round">${grow(950, 258, -96, 40, 13)}${grow(60, 236, -70, 34, 12)}</g><g fill="none" stroke="var(--pink-deep)" stroke-linecap="round">${grow(140, 262, -98, 34, 12)}</g>`;
    const bubbles = [[948, 66, 8], [972, 48, 5], [860, 118, 6], [86, 60, 6]].map(([x, y, s]) => (standing ? '' : `<circle cx="${x}" cy="${y}" r="${s}" fill="none" stroke="var(--cream)" stroke-width="3.5"/>`)).join('');
    const swimmers = school.map(([x, y, colour, k], i) => (standing ? round([226, 308, 1010][i], `<g transform="translate(${[26, -22, 8][i]} 0) scale(${k * 1.15})">${fish(colour)}</g>`) : `<g transform="translate(${x} ${y}) scale(${k})">${fish(colour)}</g>`)).join('');
    return `<rect width="1120" height="240" fill="var(--pink-light)"/>${corals}${bubbles}${swimmers}`;
  },
};
export const boardNames = Object.keys(designs);

export function surfboard(design = 'sunset') {
  const paint = designs[design] || designs.sunset;
  const body = (art) => `<g clip-path="url(#clip-board)">${art}<path d="M30 118.500H172M860 118.500H1094" stroke="var(--wood)" stroke-width="3" stroke-opacity=".5"/><path d="${BOARD}" fill="none" stroke="#8a4a18" stroke-opacity=".17" stroke-width="26" transform="translate(-4 -9)"/></g><path d="${BOARD}" fill="none" stroke="var(--cream)" stroke-width="3.5"/><path d="M52 92C78 58 130 42 190 33C340 13 640 11 820 35C900 46 970 62 1022 84" fill="none" stroke="#fff" stroke-opacity=".62" stroke-width="7" stroke-linecap="round"/><path d="M1040 92L1052 98" stroke="#fff" stroke-opacity=".62" stroke-width="7" stroke-linecap="round"/>`;
  const view = (box, inner, name) => `<svg class="board-art ${name}" viewBox="${box}" preserveAspectRatio="none" focusable="false" aria-hidden="true">${inner}</svg>`;
  const upright = (inner) => `<g transform="${STAND}">${inner}</g>`;
  const shade = `<path d="${BOARD}" fill="var(--shade)"/>`;
  return view('0 0 1120 240', shade, 'board-shade lying') + view('0 0 1120 240', body(paint(false)), 'lying') + view('0 0 240 1120', upright(shade), 'board-shade upright') + view('0 0 240 1120', upright(body(paint(true))), 'upright');
}

// ── driftwood planks ────────────────────────────────────────────────────────────────────────
export function plank(seed, paint = 'cream') {
  const r = random(seed * 97 + 5);
  const W = 640;
  const H = 128;
  const rough = (y, amp, from, to, step) => {
    const p = [];
    for (let x = from; step > 0 ? x <= to : x >= to; x += step) p.push([x, y + (r() - 0.5) * amp]);
    return p;
  };
  const right = [[W - 4, 14], [W - 9 - r() * 5, 34], [W - 2, 52], [W - 12 - r() * 6, 72], [W - 3, 94], [W - 8, 116]];
  const left = [[7, 114], [2, 92], [12 + r() * 5, 74], [3, 54], [9 + r() * 6, 34], [5, 15]];
  const outline = [...rough(7, 5, 24, W - 24, 74), ...right, ...rough(H - 7, 5, W - 24, 24, -74), ...left];
  const wood = blob(outline, 0.72);
  const coat = blob([...rough(13, 7, 30, W - 34, 46), ...right.map(([x, y]) => [x - 9 - r() * 9, y]), ...rough(H - 13, 7, W - 34, 30, -46), ...left.map(([x, y]) => [x + 9 + r() * 9, y])], 0.8);
  let grain = '';
  for (let i = 0; i < 9; i++) {
    const y0 = 15 + i * 12.4 + r() * 4;
    const p = [];
    for (let x = 14; x < W - 14; x += 49) p.push([x, y0 + Math.sin(x / (90 + i * 13) + i * 1.7) * 3.4 + (r() - 0.5) * 2.4]);
    grain += `<path d="${line(p)}" stroke-width="${n(1 + r() * 1.6)}" stroke-opacity="${n(0.14 + r() * 0.2)}"/>`;
  }
  const kx = 566 + r() * 16;
  const ky = 54 + r() * 20;
  const knot = `<g class="plank-knot" fill="none" stroke="var(--wood-deep)"><ellipse cx="${n(kx)}" cy="${n(ky)}" rx="15" ry="7" stroke-opacity=".34" stroke-width="2"/><ellipse cx="${n(kx)}" cy="${n(ky)}" rx="26" ry="12" stroke-opacity=".22" stroke-width="1.6"/><ellipse cx="${n(kx)}" cy="${n(ky)}" rx="6" ry="3" fill="var(--wood-deep)" fill-opacity=".5"/></g>`;
  let chips = '';
  for (let i = 0; i < 9; i++) {
    const x = 20 + r() * (W - 40);
    const y = r() > 0.5 ? 14 + r() * 7 : H - 14 - r() * 7;
    chips += `<path d="${blob(Array.from({ length: 5 }, (_, k) => at(5 + r() * 9, k * 72)).map(([a, b]) => [x + a * 2.4, y + b * 0.46]))}" fill="var(--wood)" fill-opacity=".85"/>`;
  }
  const nail = (x, y) => `<circle cx="${x + 1}" cy="${y + 1.6}" r="4.6" fill="#3a1408" fill-opacity=".35"/><circle cx="${x}" cy="${y}" r="4" fill="var(--stone-deep)"/><circle cx="${x - 1}" cy="${y - 1.2}" r="1.5" fill="#fff" fill-opacity=".7"/>`;
  return `<svg class="plank-art plank-shade" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" focusable="false" aria-hidden="true"><path d="${wood}" fill="var(--shade)"/></svg><svg class="plank-art" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" focusable="false" aria-hidden="true"><path d="${wood}" fill="var(--wood-deep)"/><path d="${wood}" fill="var(--wood)" transform="translate(0 -3.6)"/><path d="${coat}" fill="var(--${paint})" fill-opacity=".94" transform="translate(0 -3.600)"/>${chips}<g fill="none" stroke="var(--wood-deep)" stroke-linecap="round">${grain}</g>${knot}<path d="M22 9.500C200 6 440 12 618 8" stroke="#fff" stroke-opacity=".5" stroke-width="2.4" fill="none" stroke-linecap="round"/>${nail(25, 26)}${nail(26, H - 30)}${nail(W - 30, 25)}${nail(W - 29, H - 30)}</svg>`;
}

// ── laptop, open on the sand ────────────────────────────────────────────────────────────────
export function laptop() {
  let keys = '';
  const rows = [[14, 0], [14, 0.4], [13, 0.7], [12, 1.1], [9, 0]];
  rows.forEach(([count, shift], row) => {
    const y = 470 + row * 15.4;
    const spread = 1 + row * 0.018;
    const w = (560 / count) * spread;
    for (let i = 0; i < count; i++) {
      const wide = row === 4 && i === 4;
      const x = 380 - 280 * spread + i * w + shift;
      if (row === 4 && (i === 3 || i === 5)) continue;
      const kx = wide ? x - w : x;
      const kw = (wide ? w * 3 : w) - 4;
      keys += `<rect x="${n(kx + 2)}" y="${n(y)}" width="${n(kw)}" height="12.400" rx="2.600"/>`;
    }
  });
  const lid = 'M44 0H716Q738 0 738 22V444H22V22Q22 0 44 0Z';
  const deck = 'M22 446H738L759 594Q761 612 742 612H18Q-1 612 1 594Z';
  const top = `<path d="${lid}" fill="#c9d0d2"/><path d="M46 4H714Q734 4 734 24V446H26V24Q26 4 46 4Z" fill="#10182a"/>`;
  const base = `<path d="${deck}" fill="#aeb8bb"/><path d="M22 446H738L757 584Q759 602 742 602H18Q1 602 3 584Z" fill="#dde3e4"/><path d="M22 446H738L739.500 456H20.500Z" fill="#8d999d"/><path d="M96 462H664L672 550H88Z" fill="#c3cbce"/><g fill="#2a3346">${keys}</g><path d="M292 556H468L472 594H288Z" fill="#ccd4d6" stroke="#aeb8bb" stroke-width="1.600"/><path d="M5 580L23 452" stroke="#fff" stroke-opacity=".7" stroke-width="2.400"/><g fill="var(--sand)"><circle cx="668" cy="582" r="2.400"/><circle cx="678" cy="575" r="1.500"/><circle cx="689" cy="586" r="2"/><circle cx="655" cy="590" r="1.500"/><circle cx="700" cy="572" r="1.300"/><circle cx="60" cy="592" r="1.800"/><circle cx="72" cy="586" r="1.300"/></g>`;
  const svg = (name, box, inner) => `<svg class="${name}" viewBox="${box}" preserveAspectRatio="none" focusable="false" aria-hidden="true">${inner}</svg>`;
  return {
    shade: svg('laptop-shade', '0 0 760 614', `<path d="${lid}${deck}" fill="var(--shade)"/>`),
    lid: svg('laptop-top', '0 0 760 446', top),
    deck: svg('laptop-deck', '0 446 760 168', base),
  };
}

export const surfDefs = `<clipPath id="clip-board"><path d="${BOARD}"/></clipPath>`;
