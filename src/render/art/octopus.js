// The postman. Eight arms are handy when there are cards to deliver.
// Arms, eyes, cap and letter are separate groups so src/client/parts/postman.js can move them.
import { line, n, thing } from './tools.js';

/** Points along a soft curve through p, evenly enough for a clean outline. */
function along(p, steps = 9) {
  const out = [];
  for (let i = 0; i < p.length - 1; i++) {
    const [a, b, c, e] = [p[Math.max(0, i - 1)], p[i], p[i + 1], p[Math.min(p.length - 1, i + 2)]];
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      out.push([0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - e[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + e[k]) * t ** 3)));
    }
  }
  return [...out, p.at(-1)];
}

/** An arm that gets thinner towards its curled tip. side: where the suckers are, 1 or -1. */
function arm(points, { from = 23, to = 8, side = 1, suckers = true } = {}) {
  const p = along(points);
  const last = p.length - 1;
  const edge = p.map(([x, y], i) => {
    const [ax, ay] = p[Math.max(0, i - 1)];
    const [bx, by] = p[Math.min(last, i + 1)];
    const long = Math.hypot(bx - ax, by - ay) || 1;
    return { x, y, nx: -(by - ay) / long, ny: (bx - ax) / long, w: (from + (to - from) * (i / last) ** 0.75) / 2 };
  });
  const outline = (k) => {
    const left = edge.map((e) => [e.x + e.nx * e.w * k, e.y + e.ny * e.w * k]);
    const right = edge.map((e) => [e.x - e.nx * e.w * k, e.y - e.ny * e.w * k]).reverse();
    const r = n((to / 2) * k);
    return `${line(left)}A${r} ${r} 0 0 0 ${n(right[0][0])} ${n(right[0][1])}${line(right).replace('M', 'L')}Z`;
  };
  const dots = suckers ? edge.filter((_, i) => i > last * 0.2 && i < last * 0.97 && i % 5 === 2)
    .map((e) => `<circle cx="${n(e.x + e.nx * e.w * 0.36 * side)}" cy="${n(e.y + e.ny * e.w * 0.36 * side)}" r="${n(e.w * 0.36)}"/>`).join('') : '';
  return `<path d="${outline(1)}" fill="var(--coral-deep)"/><path d="${outline(0.86)}" fill="url(#g-octopus-arm)" transform="translate(-1.2 -1.6)"/>${when(dots, `<g fill="var(--pink-light)" fill-opacity=".9">${dots}</g>`)}`;
}
const when = (x, text) => (x ? text : '');

const HEAD = 'M-41 -16C-57 -46 -47 -92 0 -93C47 -92 57 -46 41 -16C39 4 24 13 0 13C-24 13 -39 4 -41 -16Z';

const letter = `<g class="octopus-letter"><g transform="translate(91 -61) rotate(11)">
<rect x="-26" y="-18" width="52" height="36" rx="3" fill="var(--sand-dark)"/><rect x="-26.500" y="-19" width="52" height="36" rx="3" fill="var(--cream)"/>
<path d="M-26 -16L-1 4L25 -16" fill="none" stroke="var(--sand-dark)" stroke-width="2.200" stroke-linejoin="round" stroke-linecap="round"/>
<path d="M-25 15L-8 -1M24 15L6 -1" fill="none" stroke="var(--sand-dark)" stroke-width="1.600" stroke-linecap="round" stroke-opacity=".7"/>
<path d="M-1 8.500C-9 2.500 -6.500 -4 -1 -.6C4.500 -4 7 2.500 -1 8.500Z" fill="var(--coral)"/></g></g>`;

const eye = (x) => `<g transform="translate(${x} -29)"><circle r="12.400" fill="var(--coral-deep)" fill-opacity=".55" cx=".8" cy="1.200"/><g class="octopus-eye"><circle r="11.400" fill="var(--foam)"/><g class="octopus-pupil"><circle r="6.600" fill="var(--ink)"/><circle cx="-2.300" cy="-2.600" r="2.300" fill="var(--foam)"/></g></g></g>`;

const cap = `<g class="octopus-cap"><g transform="translate(3 -83) rotate(7)">
<path d="M-33 4C-37 -14 -27 -25 0 -26C27 -25 37 -14 33 4C22 -3 -22 -3 -33 4Z" fill="var(--navy)"/>
<path d="M-30 -5C-29 -16 -20 -21.500 -4 -22.500" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="3.400" stroke-linecap="round"/>
<path d="M-33 3C-22 -4.500 22 -4.500 33 3L32 9C20 2 -20 2 -32 9Z" fill="var(--sun)"/>
<path d="M-31 8C-20 1.500 20 1.500 31 8C27 17.500 -27 17.500 -31 8Z" fill="var(--navy)"/><path d="M-24 9.500C-12 5.500 12 5.500 24 9.500" fill="none" stroke="#fff" stroke-opacity=".24" stroke-width="2.200" stroke-linecap="round"/>
<circle cy="-11" r="6.200" fill="var(--sun)"/><path d="M-3.600 -13L0 -10.200L3.600 -13M-3.600 -8.800V-13H3.600V-8.800Z" fill="none" stroke="var(--navy)" stroke-width="1.400" stroke-linejoin="round" stroke-linecap="round"/></g></g>`;

export function octopus(attrs = '') {
  const wave = arm([[-28, -4], [-56, 4], [-82, -10], [-92, -38], [-80, -56], [-68, -46]], { from: 22, to: 8, side: -1 });
  const post = arm([[28, -4], [54, 6], [78, -4], [90, -28], [88, -46], [80, -52]], { from: 22, to: 8, side: 1 });
  const art = `
<g class="octopus-ink" fill="var(--navy)"><path d="M-60 40C-78 30 -70 8 -50 14C-44 -4 -14 -4 -10 12C8 0 34 6 32 24C52 22 62 44 44 54C48 70 22 80 10 70C-4 84 -30 80 -32 66C-50 74 -72 58 -60 40Z"/><circle cx="-84" cy="26" r="7"/><circle cx="70" cy="30" r="5.500"/><circle cx="-76" cy="66" r="4.500"/><circle cx="60" cy="74" r="8"/></g>
<g class="octopus-arm octopus-post"><g class="octopus-throw">${letter}${post}</g></g><g class="octopus-arm octopus-wave"><g class="octopus-greet">${wave}</g></g>
<g class="octopus-arm octopus-low-1">${arm([[-24, -2], [-48, 24], [-77, 33], [-100, 20], [-97, 3], [-85, 8]], { side: -1 })}</g>
<g class="octopus-arm octopus-low-2">${arm([[24, -2], [49, 25], [78, 34], [101, 20], [98, 3], [86, 8]], { side: 1 })}</g>
<g class="octopus-arm octopus-low-3">${arm([[-16, 2], [-31, 34], [-54, 60], [-79, 64], [-88, 50], [-77, 46]], { from: 24, side: -1 })}</g>
<g class="octopus-arm octopus-low-4">${arm([[16, 2], [31, 34], [55, 58], [80, 61], [88, 47], [77, 43]], { from: 24, side: 1 })}</g>
<g class="octopus-arm octopus-low-5">${arm([[-6, 3], [-12, 36], [-25, 62], [-24, 78], [-8, 81], [-5, 71]], { from: 24, side: -1 })}</g>
<g class="octopus-arm octopus-low-6">${arm([[4, 3], [9, 36], [20, 61], [38, 74], [51, 66], [45, 57]], { from: 24, side: 1 })}</g>
<g class="octopus-head"><path d="${HEAD}" fill="var(--coral-deep)"/><path d="${HEAD}" fill="url(#g-octopus)" transform="translate(-1.600 -2.800) scale(.965)"/>
<path d="M-38 -44C-37 -64 -28 -78 -12 -84" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="5" stroke-linecap="round"/>
<g fill="#fff" fill-opacity=".3"><circle cx="31" cy="-58" r="4.200"/><circle cx="36" cy="-47" r="2.600"/><circle cx="23" cy="-66" r="2.200"/></g>
<g class="octopus-blush" fill="var(--coral-deep)" fill-opacity=".5"><ellipse cx="-30" cy="-13" rx="6.800" ry="4.200"/><ellipse cx="29" cy="-13" rx="6.800" ry="4.200"/></g>
${eye(-16)}${eye(16)}<path d="M-6.500 -12C-4 -6.500 4 -6.500 6.500 -12" fill="none" stroke="#5d1218" stroke-width="2.800" stroke-linecap="round"/>${cap}</g>`;
  const shape = `<path d="${HEAD}"/>${[[-24, 0, -48, 30, -98, 22], [24, 0, 49, 30, 98, 22], [-16, 4, -32, 52, -82, 60], [16, 4, 32, 50, 82, 57], [-6, 6, -10, 48, -20, 74], [4, 6, 8, 54, 46, 70], [-28, -4, -56, 4, -90, -44], [28, -4, 54, 6, 90, -44]].map(([a, b, c, d, e, f]) => `<path d="M${a} ${b}Q${c} ${d} ${e} ${f}" fill="none" stroke="currentColor" stroke-width="17" stroke-linecap="round"/>`).join('')}`;
  return thing('octopus', { box: [-118, -118, 244, 206], art, shape, size: 172, shadow: [8, 11, 5], strength: 0.36, attrs });
}

export const octopusDefs = `
<radialGradient id="g-octopus" cx=".34" cy=".2" r=".95"><stop offset="0" stop-color="var(--coral-light)"/><stop offset=".48" stop-color="var(--coral)"/><stop offset="1" stop-color="var(--coral-deep)"/></radialGradient>
<linearGradient id="g-octopus-arm" x1="0" y1="0" x2=".5" y2="1"><stop offset="0" stop-color="var(--coral-light)"/><stop offset=".45" stop-color="var(--coral)"/><stop offset="1" stop-color="var(--coral)"/></linearGradient>`;
