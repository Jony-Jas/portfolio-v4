// Jony's mark: a lifebuoy, and in it a snorkel that is a J. The cap stays above the water, as it should.
// The same drawing makes the header, the favicon and every file in brand/, so it takes its colours from outside.
const f = (x) => +x.toFixed(2);
const at = (r, deg, x = 50, y = 50) => `${f(x + r * Math.cos((deg * Math.PI) / 180))} ${f(y + r * Math.sin((deg * Math.PI) / 180))}`;
const circle = (r, sweep) => `M${50 - r} 50A${r} ${r} 0 1 ${sweep} ${50 + r} 50A${r} ${r} 0 1 ${sweep} ${50 - r} 50Z`;
const ring = (R, r) => circle(R, 1) + circle(r, 0);
/** A band wrapped around the ring. Its edges bulge, because the ring is round. */
const band = (R, r, mid, half, bulge = 3) => {
  const m = (R + r) / 2;
  return `M${at(r, mid - half)}Q${at(m, mid - half - bulge)} ${at(R, mid - half)}A${R} ${R} 0 0 1 ${at(R, mid + half)}Q${at(m, mid + half + bulge)} ${at(r, mid + half)}A${r} ${r} 0 0 0 ${at(r, mid - half)}Z`;
};
const arc = (r, from, to) => `M${at(r, from)}A${r} ${r} 0 0 1 ${at(r, to)}`;
/** The part of the pipe between two distances from its middle line. Minus is the inside of the bend, plus the outside. */
const pipe = ({ x, top, bend, turn, end }, a, b) => {
  const c = x - turn;
  const [near, far] = [f(turn + a), f(turn + b)];
  return `M${f(x + b)} ${top}V${bend}A${far} ${far} 0 0 1 ${f(c - far)} ${bend}V${end}H${f(c - near)}V${bend}A${near} ${near} 0 0 0 ${f(x + a)} ${bend}V${top}Z`;
};
const J = { x: 60.5, top: 28, bend: 57.5, turn: 11.5, end: 56 };
const CREAM = [45, 135, 225, 315];

/** Colours that come from the page, so a palette change in site.json reaches the logo too. */
const fromPage = (name) => `var(--${name})`;

export const logoDefs = (paint = fromPage, id = 'logo') => `
<linearGradient id="${id}-sea" x1=".3" y1=".1" x2=".62" y2="1"><stop offset="0" stop-color="${paint('lagoon-deep')}"/><stop offset="1" stop-color="${paint('navy')}"/></linearGradient>
<radialGradient id="${id}-red" gradientUnits="userSpaceOnUse" cx="50" cy="50" r="48"><stop offset=".655" stop-color="${paint('coral-deep')}"/><stop offset=".77" stop-color="${paint('coral')}"/><stop offset=".87" stop-color="${paint('coral')}"/><stop offset="1" stop-color="${paint('coral-deep')}"/></radialGradient>
<radialGradient id="${id}-cream" gradientUnits="userSpaceOnUse" cx="50" cy="50" r="48"><stop offset=".655" stop-color="${paint('wood-light')}"/><stop offset=".77" stop-color="${paint('cream')}"/><stop offset=".87" stop-color="${paint('cream')}"/><stop offset="1" stop-color="${paint('wood-light')}"/></radialGradient>
<linearGradient id="${id}-light" x1=".12" y1=".08" x2=".88" y2=".94"><stop offset="0" stop-color="#fff" stop-opacity=".3"/><stop offset=".42" stop-color="#fff" stop-opacity="0"/><stop offset=".6" stop-color="${paint('shade')}" stop-opacity="0"/><stop offset="1" stop-color="${paint('shade')}" stop-opacity=".26"/></linearGradient>
<clipPath id="${id}-hole"><circle cx="50" cy="50" r="32"/></clipPath>`;

/** The whole drawing, on a 100 by 100 field. Its groups have names so CSS can let it breathe. */
export function logoArt(paint = fromPage, id = 'logo') {
  const w = 5;
  const left = J.x - 2 * J.turn;
  const middle = J.x - J.turn;
  const surface = 35;
  const wave = (y) => `M-22 ${y}${'c7 -3.400 13 3.400 20.500 0s13.500 -3.400 20.500 0'.repeat(4)}`;
  const folds = [0, 1, 2, 3, 4, 5].map((i) => 14 + i * 30.4).map((a) => `M${at(J.turn - w + 0.9, a, middle, J.bend)}L${at(J.turn + w - 0.9, a, middle, J.bend)}`).join('');
  return `<g clip-path="url(#${id}-hole)"><circle cx="50" cy="50" r="32" fill="url(#${id}-sea)"/><g class="logo-water"><path d="${wave(surface)}V-10H-22Z" fill="${paint('lagoon-light')}"/><path d="${wave(surface)}" fill="none" stroke="${paint('foam')}" stroke-width="2.100"/></g><path d="${circle(32, 1)}M20.500 53.500A32 32 0 1 0 84.500 53.500A32 32 0 1 0 20.500 53.500Z" fill="${paint('navy')}" fill-opacity=".34" fill-rule="evenodd"/><g class="logo-bubbles" fill="none" stroke="${paint('lagoon-light')}" stroke-width="1.500"><circle cx="${left - 3.4}" cy="43.600" r="1.600"/><circle cx="${left + 3.6}" cy="41.200" r="2.400"/></g></g>
<g class="logo-ring"><path d="${ring(48, 31.5)}" fill="url(#${id}-red)" fill-rule="evenodd"/>${CREAM.map((a) => `<path d="${band(48, 31.5, a, 21)}" fill="url(#${id}-cream)"/>`).join('')}</g><path d="${ring(48, 31.5)}" fill="url(#${id}-light)" fill-rule="evenodd"/><path d="${arc(42.4, 200, 246)}${arc(42.4, 254, 258)}" fill="none" stroke="#fff" stroke-opacity=".78" stroke-width="2.600" stroke-linecap="round"/>
<g class="logo-pipe"><path d="${pipe(J, -w, w)}" fill="${paint('sun')}"/><path d="${pipe(J, w * 0.36, w)}" fill="${paint('sun-deep')}" fill-opacity=".62"/><path d="${pipe(J, -w * 0.64, -w * 0.14)}" fill="${paint('sun-light')}"/><path d="${folds}" stroke="${paint('navy')}" stroke-opacity=".6" stroke-width="1.500" stroke-linecap="round"/>
<path d="M54.300 34V26.500C54.300 21.600 66.700 21.600 66.700 26.500V34Q60.500 35.700 54.300 34Z" fill="${paint('coral')}"/><path d="M64 23.900C66 24.500 66.700 25.400 66.700 26.500V34L64 34.600Z" fill="${paint('coral-deep')}" fill-opacity=".62"/><path d="M57 31.600V27.200" stroke="#fff" stroke-opacity=".72" stroke-width="2" stroke-linecap="round"/><path d="M55.500 38.400Q60.500 40 65.500 38.400V41.200Q60.500 42.800 55.500 41.200Z" fill="${paint('coral')}"/>
<path d="M${left - 6.8} 52.500V49.600A1.900 1.900 0 0 1 ${left - 3} 49.600V52.500ZM${left + 3} 52.500V49.600A1.900 1.900 0 0 1 ${left + 6.8} 49.600V52.500Z" fill="${paint('lagoon-light')}"/><rect x="${left - 9.6}" y="51.500" width="19.200" height="5" rx="2.500" fill="${paint('film')}"/><path d="M${left - 8.4} 55.300Q${left} 56.700 ${left + 8.4} 55.300" fill="none" stroke="${paint('lagoon')}" stroke-opacity=".5" stroke-width="1.200" stroke-linecap="round"/></g>`;
}

/** For 32 pixels and less: the same idea in flat colours, with a thicker J and nothing around it. */
export function logoSmall(paint) {
  const j = { x: 61.5, top: 34, bend: 56, turn: 12.5, end: 53 };
  const w = 6.4;
  return `<circle cx="50" cy="50" r="34" fill="${paint('navy')}"/><path d="${ring(49, 33)}" fill="${paint('coral')}" fill-rule="evenodd"/>${CREAM.map((a) => `<path d="${band(49, 33, a, 21, 0)}" fill="${paint('cream')}"/>`).join('')}<path d="${pipe(j, -w, w)}" fill="${paint('sun')}"/><path d="M${j.x - w} 36V31.500A${w} ${w} 0 0 1 ${j.x + w} 31.500V36Z" fill="${paint('coral-light')}"/><rect x="26.500" y="48" width="20" height="6.500" rx="2" fill="${paint('film')}"/>`;
}

/** One colour, for stamps, engraving and watermarks. Everything is a filled shape and holes stay open. */
export function logoPlain(colour) {
  const w = 5;
  const left = J.x - 2 * J.turn;
  const thin = 2.6;
  const red = [0, 90, 180, 270].map((a) => band(48, 31.5, a, 22, -3)).join('');
  return `<g fill="${colour}"><path d="${ring(48, 48 - thin)}${ring(31.5 + thin, 31.5)}" fill-rule="evenodd"/><path d="${red}"/><path d="${pipe({ ...J, top: 43.5 }, -w, w)}"/><path d="M54.300 34.500V26.500C54.300 21.600 66.700 21.600 66.700 26.500V34.500ZM55.500 37.200H65.500V40.800H55.500Z"/><path d="M${left - 6.8} 50V47.600A1.900 1.900 0 0 1 ${left - 3} 47.600V50ZM${left + 3} 50V47.600A1.900 1.900 0 0 1 ${left + 6.8} 47.600V50Z"/><path d="M${left - 7.2} 49.200H${left + 7.2}A2.400 2.400 0 0 1 ${left + 7.2} 54H${left - 7.2}A2.400 2.400 0 0 1 ${left - 7.2} 49.200Z"/></g>`;
}

/** The mark in the header. */
export const logo = () => `<svg class="logo-mark" width="56" height="56" viewBox="0 0 100 100" aria-hidden="true" focusable="false">${logoArt()}</svg>`;
