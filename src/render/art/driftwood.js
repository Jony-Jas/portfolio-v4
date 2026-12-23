// The board at the end of the beach. A wave has broken it in two: the copyright is cut into one half, the way back to
// the shore into the other. Seen from above like everything else, light from the top left.
// Shapes with a data-name are read by parts/adrift.js.
import { at, blob, line, n, random } from './tools.js';

const LONG = 1090;
const H = 150;
const KNOT = [547, 85]; // the weak spot, close to where it broke
const r = random(41);

/** Both halves have the same splinters, so they would still fit together. */
const BREAK = [[584, 15], [603, 24], [574, 34], [598, 47], [566, 58], [608, 72], [580, 84], [596, 97], [570, 108], [592, 121], [573, 130]];
const rail = (from, to, y) => Array.from({ length: Math.floor((to - from) / 52) + 1 }, (_, i) => [from + i * 52, y + (r() - 0.5) * 7]);
const halves = {
  first: {
    view: [0, 620],
    shape: blob([...rail(40, 560, 20), ...BREAK, ...rail(40, 560, H - 22).reverse(), [20, H - 25], [13, 108], [17, 86], [11, 62], [16, 40], [22, 22]], 0.62),
    cracks: [[[14, 74], [70, 71], [122, 76], [70, 77]], [[590, 60], [534, 58], [492, 54], [532, 63]], [[594, 112], [552, 111], [518, 115], [552, 116]]],
    light: 'M30 25C190 17 420 26 560 21',
    nails: [[38, 44], [37, 104]],
  },
  second: {
    view: [558, 532],
    shape: blob([...rail(626, 1042, 20), [1067, 22], [1073, 40], [1069, 62], [1076, 86], [1071, 108], [1066, H - 25], ...rail(626, 1042, H - 22).reverse(), ...BREAK.slice().reverse()], 0.62),
    cracks: [[[588, 37], [628, 36], [668, 40], [628, 42]], [[592, 90], [630, 92], [662, 89], [630, 96]], [[1074, 76], [1030, 73], [990, 77], [1030, 79]]],
    light: 'M612 21C740 17 900 27 1050 23',
    nails: [[1050, 45], [1051, 106]],
  },
};

const nail = ([x, y], s = 4) => `<ellipse cx="${n(x + 1.4)}" cy="${n(y + 3.4)}" rx="${n(s * 1.1)}" ry="${n(s * 1.9)}" fill="var(--wood-deep)" fill-opacity=".34"/><circle cx="${x}" cy="${y}" r="${s}" fill="var(--stone-deep)"/><circle cx="${n(x - s * 0.28)}" cy="${n(y - s * 0.32)}" r="${n(s * 0.36)}" fill="#fff" fill-opacity=".7"/>`;

/** What the wood looks like, all the way along. Each half shows its own part of it. */
function face() {
  let streaks = '';
  for (let i = 0; i < 16; i++) {
    const x = 60 + r() * 900;
    const y = 34 + r() * 78;
    const long = 60 + r() * 120;
    streaks += `<path d="${blob([[x, y], [x + long * 0.5, y - 3 - r() * 4], [x + long, y + 1], [x + long * 0.5, y + 4 + r() * 4]])}" fill="${i % 3 ? 'var(--wood-deep)' : '#fff'}" fill-opacity="${i % 3 ? 0.1 : 0.2}"/>`;
  }
  // Long lines that part around the knot.
  let grain = '';
  for (let i = 0; i < 12; i++) {
    const y = 20 + (110 * (i + 0.5)) / 12 + (r() - 0.5) * 3;
    const p = [];
    for (let x = 6; x <= LONG; x += Math.abs(x - KNOT[0]) < 130 ? 28 : 58) {
      const part = Math.exp(-(((x - KNOT[0]) / 58) ** 2)) * Math.sign(y - KNOT[1] || 1) * Math.max(0, 17 - Math.abs(y - KNOT[1]) * 0.42);
      p.push([x, y + part + Math.sin(x / (74 + i * 9) + i * 1.9) * 2.6 + (r() - 0.5) * 1.6]);
    }
    grain += `<path d="${line(p)}" stroke-width="${n(1.1 + r() * 1.7)}" stroke-opacity="${n(0.18 + r() * 0.24)}"/>`;
  }
  const [x, y] = KNOT;
  const knot = `<ellipse cx="${x}" cy="${y}" rx="8" ry="4.6" fill="var(--wood-deep)" fill-opacity=".62" stroke="none"/><ellipse cx="${x}" cy="${y}" rx="15" ry="8.600" stroke-opacity=".5" stroke-width="2"/><ellipse cx="${x}" cy="${y}" rx="25" ry="13" stroke-opacity=".3" stroke-width="1.700"/>`;
  const weed = [[548, 128, 18], [530, 131, 12], [564, 126, 14]].map(([a, b, s], i) => `<path d="${blob(Array.from({ length: 6 }, (_, k) => at(s * (0.7 + r() * 0.5), k * 60)).map(([u, v]) => [a + u * 1.6, b + v * 0.42]))}" fill="var(--leaf${i % 2 ? '' : '-deep'})" fill-opacity=".62"/>`).join('');
  return `${streaks}<g fill="none" stroke="var(--wood-deep)" stroke-linecap="round">${grain}${knot}</g><path d="M-10 118C200 111 380 126 600 117S920 125 1110 114V170H-10Z" fill="var(--wood-deep)" fill-opacity=".26"/>${weed}<path d="M8 132C190 125 400 137 600 128S930 137 1084 127" stroke="var(--wood-deep)" stroke-opacity=".4" stroke-width="5" fill="none"/>`;
}

export function driftwood(which) {
  const { view, shape, cracks, light, nails } = halves[which];
  return `<svg class="driftwood-art" viewBox="${view[0]} 0 ${view[1]} ${H}" preserveAspectRatio="none" focusable="false" aria-hidden="true">
<path data-name="side" d="${shape}" fill="var(--wood-deep)" transform="translate(3 9)"/>
<path data-name="edge" d="${shape}" fill="var(--wood-light)"/><path d="${shape}" fill="url(#g-drift)"/>
<g clip-path="url(#clip-drift-${which})"><use href="#drift-face"/></g>
${cracks.map((p) => `<path d="${blob(p, 0.7)}" fill="var(--wood-deep)" fill-opacity=".8"/>`).join('')}<path d="${light}" stroke="#fff" stroke-opacity=".55" stroke-width="3" fill="none" stroke-linecap="round"/>${nails.map((p) => nail(p)).join('')}</svg>`;
}

export const driftDefs = `
<linearGradient id="g-drift" x1="0" y1="0" x2=".25" y2="1"><stop offset="0" stop-color="var(--wood)" stop-opacity=".12"/><stop offset=".55" stop-color="var(--wood)" stop-opacity=".42"/><stop offset="1" stop-color="var(--wood)" stop-opacity=".85"/></linearGradient>
${Object.entries(halves).map(([name, { shape }]) => `<clipPath id="clip-drift-${name}"><path d="${shape}"/></clipPath>`).join('')}
<g id="drift-face">${face()}</g>`;
