// Pictures for photos and postcards. Swap any of them for your own file with "image" in site.json.
import { at, line, n, random } from './tools.js';

let ids = 0;
const uid = (name) => `s-${name}-${++ids}`;
export const resetScenes = () => { ids = 0; };

const fade = (id, stops, dir = 'x1="0" y1="0" x2="0" y2="1"') =>
  `<linearGradient id="${id}" ${dir}>${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}"${a < 1 ? ` stop-opacity="${a}"` : ''}/>`).join('')}</linearGradient>`;
const glow = (id, stops) =>
  `<radialGradient id="${id}">${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}"${a < 1 ? ` stop-opacity="${a}"` : ''}/>`).join('')}</radialGradient>`;

/** A band of water: wavy on top, straight below. */
function band(w, y, amp, len, bottom, phase = 0) {
  let d = `M${-len} ${n(y)}`;
  for (let x = -len + phase; x < w + len; x += len) {
    d += `C${n(x + len * 0.25)} ${n(y - amp)} ${n(x + len * 0.3)} ${n(y - amp)} ${n(x + len * 0.5)} ${n(y)}S${n(x + len * 0.8)} ${n(y + amp)} ${n(x + len)} ${n(y)}`;
  }
  return `${d}L${w + len} ${bottom}L${-len} ${bottom}Z`;
}

/** One palm leaf seen from the side, bending under its own weight. */
export function frond([x, y], angle, length, bend, fill, seed = 1, width = 0.34) {
  const r = random(seed);
  const spine = [];
  let px = x;
  let py = y;
  let a = angle;
  const steps = 22;
  for (let i = 0; i <= steps; i++) {
    spine.push([px, py, a]);
    px += (length / steps) * Math.cos((a * Math.PI) / 180);
    py += (length / steps) * Math.sin((a * Math.PI) / 180);
    a += (bend / steps) * (0.4 + (i / steps) * 1.4);
  }
  let d = '';
  for (let i = 2; i <= steps; i++) {
    const [sx, sy, sa] = spine[i];
    const t = i / steps;
    const l = length * width * Math.sin(Math.PI * Math.min(0.97, 0.16 + t * 0.82)) ** 0.7;
    for (const side of [-1, 1]) {
      const lean = sa + side * (58 - t * 34) + (r() - 0.5) * 9;
      const [tx, ty] = at(l * (0.86 + r() * 0.2), lean + side * -6 + (bend > 0 ? 8 : -8));
      const [mx, my] = at(l * 0.5, lean + side * 8);
      const [bx, by] = at(3.2 * (length / 160), sa);
      d += `M${n(sx - bx)} ${n(sy - by)}Q${n(sx + mx)} ${n(sy + my)} ${n(sx + tx)} ${n(sy + ty)}Q${n(sx + mx * 0.8 + bx)} ${n(sy + my * 0.8 + by)} ${n(sx + bx)} ${n(sy + by)}Z`;
    }
  }
  return `<path d="${d}" fill="${fill}"/><path d="${line(spine.map((p) => [p[0], p[1]]))}" fill="none" stroke="${fill}" stroke-width="${n(length / 46)}" stroke-linecap="round"/>`;
}

const gull = (x, y, s, c = '#fff', o = 1) =>
  `<path d="M${x - 14 * s} ${y - 3 * s}C${x - 9 * s} ${y - 9 * s} ${x - 3 * s} ${y - 6 * s} ${x} ${y}C${x + 3 * s} ${y - 6 * s} ${x + 9 * s} ${y - 9 * s} ${x + 14 * s} ${y - 3 * s}C${x + 8 * s} ${y - 6 * s} ${x + 3 * s} ${y - 2 * s} ${x} ${y + 3 * s}C${x - 3 * s} ${y - 2 * s} ${x - 8 * s} ${y - 6 * s} ${x - 14 * s} ${y - 3 * s}Z" fill="${c}" fill-opacity="${o}"/>`;

const cloud = (x, y, s, c = '#fff', o = 0.9) =>
  `<path d="M${x - 44 * s} ${y}C${x - 52 * s} ${y - 16 * s} ${x - 30 * s} ${y - 24 * s} ${x - 24 * s} ${y - 18 * s}C${x - 18 * s} ${y - 38 * s} ${x + 10 * s} ${y - 36 * s} ${x + 14 * s} ${y - 20 * s}C${x + 24 * s} ${y - 28 * s} ${x + 40 * s} ${y - 20 * s} ${x + 36 * s} ${y - 10 * s}C${x + 48 * s} ${y - 12 * s} ${x + 52 * s} ${y} ${x + 46 * s} ${y}Z" fill="${c}" fill-opacity="${o}"/>`;

const frame = (w, h, defs, body, title) =>
  `<svg class="scene" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${title}" focusable="false"><defs>${defs}</defs>${body}</svg>`;

const scenes = {
  tide(title = 'The tideline seen from above') {
    const s = uid('sand');
    const w = uid('sea');
    const edge = (o) => `M${150 + o} -10C${110 + o} 40 ${190 + o} 80 ${160 + o} 130C${132 + o} 178 ${186 + o} 214 ${150 + o} 262C${138 + o} 280 ${146 + o} 300 ${140 + o} 312`;
    const water = (o) => `${edge(o)}L312 312L312 -10Z`;
    return frame(300, 300, fade(s, [[0, '#f7e3b4'], [1, '#e6c585']], 'x1="0" y1="0" x2="1" y2="1"') + fade(w, [[0, '#53cfcd'], [1, '#148ea3']], 'x1="0" y1="0" x2="1" y2=".6"'),
      `<rect width="300" height="300" fill="url(#${s})"/><path d="${water(-22)}" fill="#c9a266" fill-opacity=".5"/><path d="${water(0)}" fill="#bfeedd"/><path d="${edge(0)}" fill="none" stroke="#fffdf6" stroke-width="7"/><path d="${water(30)}" fill="#86dfd2"/><path d="${edge(30)}" fill="none" stroke="#fffdf6" stroke-width="4" stroke-dasharray="46 9 14 7"/><path d="${water(70)}" fill="url(#${w})"/><path d="${edge(70)}" fill="none" stroke="#fffdf6" stroke-opacity=".9" stroke-width="3" stroke-dasharray="70 14 22 9"/><path d="${edge(112)}" fill="none" stroke="#fffdf6" stroke-opacity=".5" stroke-width="2" stroke-dasharray="34 26"/>
      <g transform="translate(62 82)"><ellipse cx="9" cy="12" rx="27" ry="26" fill="#6b431b" fill-opacity=".28"/>${Array.from({ length: 8 }, (_, i) => `<path d="M0 0L${at(26, i * 45).join(' ')}A26 26 0 0 1 ${at(26, i * 45 + 45).join(' ')}Z" fill="${i % 2 ? '#fff6e2' : '#ef5450'}"/>`).join('')}<circle r="3" fill="#ffc543"/></g>
      <rect x="86" y="108" width="19" height="42" rx="2" fill="#6b431b" fill-opacity=".25" transform="rotate(24 95 129) translate(4 5)"/><g transform="rotate(24 95 129)"><rect x="86" y="108" width="19" height="42" rx="1.5" fill="#fff6e2"/><path d="M90.5 108V150M96 108V150M101 108V150" stroke="#2bb0bb" stroke-width="2.6"/></g>
      <path d="M58 262l5 -11M68 250l5 -11M66 240l5 -11M77 228l5 -11M76 217l5 -11" stroke="#a97c42" stroke-width="4.4" stroke-linecap="round" stroke-opacity=".6"/>`, title);
  },

  sunset(title = 'The sun going down behind the sea') {
    const s = uid('sky');
    const w = uid('sea');
    const g = uid('sun');
    const glints = Array.from({ length: 13 }, (_, i) => {
      const y = 186 + i * 8.6;
      const half = 9 + i * 3.4 + Math.sin(i * 2.4) * 8;
      const x = 168 + Math.sin(i * 1.7) * 7;
      return `<path d="M${n(x - half)} ${n(y)}Q${n(x)} ${n(y - 3.6)} ${n(x + half)} ${n(y)}Q${n(x)} ${n(y + 3.6)} ${n(x - half)} ${n(y)}Z" fill="#ffe9a8" fill-opacity="${n((0.95 - i * 0.05) * 100) / 100}"/>`;
    }).join('');
    return frame(300, 300, fade(s, [[0, '#4a3a78'], [0.3, '#c9527a'], [0.62, '#ff8a5c'], [1, '#ffd37a']]) + fade(w, [[0, '#f08a63'], [0.35, '#a34a70'], [1, '#2d2b5c']]) + glow(g, [[0, '#fff3c4'], [0.4, '#ffe08a', 0.7], [1, '#ffb45c', 0]]),
      `<rect width="300" height="300" fill="url(#${s})"/><circle cx="168" cy="158" r="112" fill="url(#${g})"/><circle cx="168" cy="158" r="35" fill="#fff0bd"/><path d="M14 92C60 82 120 96 178 86C130 104 60 104 14 92ZM150 58C200 48 250 60 296 52C250 72 196 70 150 58Z" fill="#ffc1a1" fill-opacity=".5"/><rect y="176" width="300" height="124" fill="url(#${w})"/>${glints}<path d="M-10 300C10 262 60 250 112 262C140 270 150 288 156 300Z" fill="#1d1838"/><path d="M46 266C52 220 46 160 66 98" stroke="#1d1838" stroke-width="7" fill="none" stroke-linecap="round"/>${[[-160, 82, 60], [-118, 76, 70], [-62, 80, 78], [-18, 86, 84], [-196, 66, -62], [28, 62, 60]].map(([a, l, b], i) => frond([66, 98], a, l, b * (a < -90 ? -1 : 1), '#1d1838', i + 3)).join('')}${gull(222, 104, 0.8, '#2b1f45')}${gull(246, 90, 0.55, '#2b1f45')}${gull(206, 84, 0.45, '#2b1f45')}`, title);
  },

  palm(title = 'Palm leaves against the sky') {
    const s = uid('sky');
    const g = uid('sun');
    return frame(300, 300, fade(s, [[0, '#2f9fc0'], [1, '#aee9dd']]) + glow(g, [[0, '#fffbe6'], [0.3, '#fff3bf', 0.75], [1, '#fff3bf', 0]]),
      `<rect width="300" height="300" fill="url(#${s})"/>${cloud(224, 226, 1.1, '#fff', 0.75)}${cloud(120, 262, 0.7, '#fff', 0.6)}<circle cx="212" cy="86" r="92" fill="url(#${g})"/><circle cx="212" cy="86" r="22" fill="#fffbe6"/>${gull(238, 178, 0.7)}${gull(214, 166, 0.5)}
      ${[[-6, 210, 52], [24, 190, 44], [58, 176, 30], [-34, 176, 46], [92, 150, -26]].map(([a, l, b], i) => frond([-14, 20], a, l, b, i % 2 ? '#1f6b4c' : '#2f8a5d', i + 2, 0.3)).join('')}
      ${[[206, 170, -40], [232, 190, -34], [180, 150, -46], [262, 150, 26]].map(([a, l, b], i) => frond([316, 312], a, l, b, i % 2 ? '#17543c' : '#277650', i + 9, 0.3)).join('')}<circle cx="6" cy="34" r="13" fill="#7d5430"/><circle cx="24" cy="24" r="12" fill="#946539"/><path d="M0 28C2 24 6 23 10 25" stroke="#c99b66" stroke-width="2.4" fill="none" stroke-linecap="round"/>`, title);
  },

  night(title = 'The sea under the moon') {
    const s = uid('sky');
    const w = uid('sea');
    const g = uid('moon');
    const r = random(12);
    const stars = Array.from({ length: 52 }, () => `<circle cx="${n(r() * 300)}" cy="${n(r() * 138)}" r="${n(0.5 + r() * 1.3)}" fill="#fff6d8" fill-opacity="${n(0.4 + r() * 0.6)}"/>`).join('');
    const sparks = Array.from({ length: 46 }, () => {
      const a = r() * 6.28;
      const d = 16 + r() * 60;
      return `<circle cx="${n(108 + Math.cos(a) * d * 1.3)}" cy="${n(232 + Math.sin(a) * d * 0.5)}" r="${n(0.7 + r() * 1.8)}" fill="#7ffcf0" fill-opacity="${n(0.35 + r() * 0.6)}"/>`;
    }).join('');
    const glade = Array.from({ length: 14 }, (_, i) => `<path d="M${n(214 - 6 - i * 2.4 + Math.sin(i * 2) * 5)} ${154 + i * 9}h${n(12 + i * 4.8 + Math.cos(i * 3) * 6)}" stroke="#fff0c0" stroke-width="${n(2 + i * 0.16)}" stroke-linecap="round" stroke-opacity="${n(0.9 - i * 0.05)}"/>`).join('');
    return frame(300, 300, fade(s, [[0, '#0b1430'], [1, '#2b5a86']]) + fade(w, [[0, '#1f6a86'], [1, '#081c36']]) + glow(g, [[0, '#fff6d8', 0.7], [1, '#fff6d8', 0]]),
      `<rect width="300" height="300" fill="url(#${s})"/>${stars}<circle cx="214" cy="66" r="80" fill="url(#${g})"/><circle cx="214" cy="66" r="25" fill="#fff6d8"/><circle cx="206" cy="60" r="5" fill="#e6d6a4" fill-opacity=".7"/><circle cx="221" cy="73" r="3.6" fill="#e6d6a4" fill-opacity=".7"/><path d="M-6 146C40 120 74 134 104 146Z" fill="#0d2242"/><rect y="146" width="300" height="154" fill="url(#${w})"/>${glade}${sparks}<path d="M70 236C86 226 130 226 146 236M58 246C86 232 134 232 160 246" stroke="#aefaf2" stroke-opacity=".6" stroke-width="2.4" fill="none" stroke-linecap="round"/><circle cx="108" cy="224" r="9" fill="#081226"/><path d="M92 238C96 230 120 230 124 238Z" fill="#081226"/>`, title);
  },

  boat(title = 'A small sailing boat') {
    const s = uid('sky');
    const w = uid('sea');
    return frame(300, 300, fade(s, [[0, '#7fd6dc'], [1, '#fdf1cf']]) + fade(w, [[0, '#46c3c5'], [1, '#0f7f97']]),
      `<rect width="300" height="300" fill="url(#${s})"/><circle cx="66" cy="76" r="24" fill="#ffd35c"/>${cloud(212, 80, 1, '#fff', 0.95)}${cloud(106, 120, 0.7, '#fff', 0.8)}<path d="M186 170C206 146 236 142 262 152C280 158 292 164 304 170Z" fill="#5aa57a"/><path d="M222 152C224 142 226 136 232 130" stroke="#7d5430" stroke-width="3" fill="none"/>${[[-150, 20, -60], [-90, 18, 60], [-30, 22, 60]].map(([a, l, b], i) => frond([232, 130], a, l, b, '#2f7d57', i + 1)).join('')}<rect y="168" width="300" height="132" fill="url(#${w})"/><path d="${band(300, 196, 5, 74, 310)}" fill="#fff" fill-opacity=".16"/>
      <g class="scene-boat"><path d="M140 96L140 214L74 206C98 178 124 140 140 96Z" fill="#fff6e2"/><path d="M148 84L148 214L212 204C204 160 182 118 148 84Z" fill="#ef5450"/><path d="M148 122C172 128 190 132 199 138L204 158C186 150 170 146 148 142Z" fill="#fff6e2"/><path d="M144 74L144 224" stroke="#7d5430" stroke-width="5" stroke-linecap="round"/><path d="M144 74L166 80L144 88Z" fill="#ffc543"/><path d="M70 218L224 218C216 240 200 250 178 250L110 250C90 250 76 238 70 218Z" fill="#14233f"/><path d="M72 224L222 224" stroke="#ffc543" stroke-width="4"/></g>
      <path d="${band(300, 246, 6, 62, 310, 20)}" fill="#1b93a8"/><path d="${band(300, 270, 6, 84, 310, 44)}" fill="#0f7f97"/><path d="M52 244C70 238 86 246 104 240M190 246C208 238 224 248 242 240" stroke="#fffdf6" stroke-width="4" stroke-linecap="round" fill="none"/>${gull(120, 58, 0.7)}${gull(142, 48, 0.5)}`, title);
  },

  // postcard fronts
  javascript(title = 'The letters JS rising out of the sea like a sun') {
    const s = uid('sky');
    const w = uid('sea');
    const c = uid('clip');
    const rays = Array.from({ length: 24 }, (_, i) => (i % 2 ? '' : `<path d="M200 214L${at(420, i * 15 - 3.75).map((v, j) => n(v + (j ? 214 : 200))).join(' ')}L${at(420, i * 15 + 3.75).map((v, j) => n(v + (j ? 214 : 200))).join(' ')}Z" fill="#fff3bf" fill-opacity=".5"/>`)).join('');
    const word = (attrs) => `<text x="200" y="244" text-anchor="middle" font-family="var(--font-print)" font-size="186" ${attrs}>JS</text>`;
    return frame(400, 400, fade(s, [[0, '#ffb52e'], [1, '#ffe07a']]) + fade(w, [[0, '#1c4a6b'], [1, '#14233f']]) + `<clipPath id="${c}"><path d="${band(400, 252, 9, 104, 410)}"/></clipPath>`,
      `<rect width="400" height="400" fill="url(#${s})"/>${rays}${word('fill="#c5333f" transform="translate(7 8)"')}${word('fill="#fff6e2"')}<path d="${band(400, 252, 9, 104, 410)}" fill="url(#${w})"/><g clip-path="url(#${c})"><g transform="translate(0 506) scale(1 -1)" opacity=".34">${word('fill="#ffe07a"')}</g></g><path d="${band(400, 292, 7, 90, 410, 30)}" fill="#2bb0bb" fill-opacity=".5"/><path d="${band(400, 330, 8, 118, 410, 60)}" fill="#2bb0bb" fill-opacity=".6"/><path d="${band(400, 366, 7, 96, 410, 10)}" fill="#93e0d8" fill-opacity=".7"/>${[[60, 270], [286, 276], [130, 312], [330, 320], [40, 350], [226, 352]].map(([x, y]) => `<path d="M${x} ${y}q14 -5 28 0t28 0" stroke="#fffdf6" stroke-width="3.4" stroke-linecap="round" fill="none"/>`).join('')}${gull(84, 84, 1.2, '#14233f')}${gull(122, 66, 0.8, '#14233f')}`, title);
  },

  lighthouse(title = 'A striped lighthouse at dusk') {
    const s = uid('sky');
    const b = uid('beam');
    const w = uid('sea');
    const r = random(4);
    const stars = Array.from({ length: 34 }, () => `<circle cx="${n(r() * 400)}" cy="${n(r() * 190)}" r="${n(0.8 + r() * 1.4)}" fill="#fff6d8" fill-opacity="${n(0.4 + r() * 0.6)}"/>`).join('');
    return frame(400, 400, fade(s, [[0, '#14233f'], [0.55, '#22668a'], [1, '#f2a56f']]) + fade(b, [[0, '#fff0b8', 0.9], [1, '#fff0b8', 0]], 'x1="0" y1="0" x2="1" y2="0"') + fade(w, [[0, '#2b8aa0'], [1, '#0f3f5c']]),
      `<rect width="400" height="400" fill="url(#${s})"/>${stars}<g class="scene-beam"><path d="M232 96L430 26L430 150L232 106Z" fill="url(#${b})"/></g><rect y="300" width="400" height="100" fill="url(#${w})"/><path d="M112 330C124 288 158 270 196 268L252 268C296 272 322 296 334 336C290 352 160 352 112 330Z" fill="#2c2a44"/><path d="M130 326C142 296 168 280 200 276C184 296 176 312 176 334C158 334 142 332 130 326Z" fill="#fff" fill-opacity=".1"/><path d="M196 122L248 122L262 284L182 284Z" fill="#fff6e2"/><path d="M193.500 152L250.600 152L254 192L190 192ZM186.800 232L257.500 232L261 272L183 272Z" fill="#ef5450"/><path d="M230 122L248 122L262 284L236 284Z" fill="#14233f" fill-opacity=".2"/><rect x="188" y="114" width="68" height="11" rx="3" fill="#14233f"/><rect x="202" y="82" width="40" height="33" fill="#fff0b8"/><path d="M212 82V115M222 82V115M232 82V115" stroke="#14233f" stroke-width="3"/><path d="M196 84L248 84L222 58Z" fill="#c5333f"/><circle cx="222" cy="56" r="4" fill="#ffc543"/><path d="M212 284L212 258C212 250 232 250 232 258L232 284Z" fill="#14233f"/><rect x="216" y="202" width="12" height="18" rx="6" fill="#14233f"/><path d="${band(400, 338, 6, 82, 410)}" fill="#2bb0bb" fill-opacity=".55"/><path d="${band(400, 364, 7, 110, 410, 40)}" fill="#93e0d8" fill-opacity=".4"/><path d="M100 336q16 -7 32 0t32 0M270 340q16 -7 32 0t32 0" stroke="#fffdf6" stroke-width="4" stroke-linecap="round" fill="none"/>`, title);
  },

  waves(title = 'Rows of round waves') {
    const colours = ['#0f7488', '#fff6e2', '#1c93a5', '#fff6e2', '#4cc6c8', '#fff6e2', '#93e0d8'];
    const radii = [50, 44, 40, 31, 27, 17, 13];
    let s = '';
    for (let row = 0; row < 19; row++) {
      for (let col = -1; col < 6; col++) {
        const x = col * 100 + (row % 2 ? 50 : 0);
        const y = 118 + row * 25;
        s += `<g transform="translate(${x} ${y})">${radii.map((r, i) => `<circle r="${r}" fill="${row === 5 && col === 2 && i === 0 ? '#c5333f' : row === 5 && col === 2 && i === 2 ? '#ef5450' : row === 5 && col === 2 && i === 4 ? '#ff8b73' : row === 5 && col === 2 && i === 6 ? '#ffc543' : colours[i]}"/>`).join('')}</g>`;
      }
    }
    return frame(400, 400, '', `<rect width="400" height="400" fill="#ffd9a0"/><circle cx="292" cy="66" r="40" fill="#ef5450"/>${s}`, title);
  },

  /** The big postcard: whoever is typing over there looks familiar. */
  desk(title = 'A crab typing on a laptop at a table by the sea') {
    const s = uid('sky');
    const w = uid('sea');
    const sand = uid('sand');
    const lid = uid('lid');
    const rays = Array.from({ length: 18 }, (_, i) => `<path d="M452 232L${at(620, i * 20 - 4).map((v, j) => n(v + (j ? 232 : 452))).join(' ')}L${at(620, i * 20 + 5).map((v, j) => n(v + (j ? 232 : 452))).join(' ')}Z" fill="#fff" fill-opacity=".11"/>`).join('');
    const canopy = Array.from({ length: 7 }, (_, i) => {
      const x = (k) => 22 + k * 48;
      const top = [190, 26];
      return `<path d="M${top.join(' ')}C${n(190 + (x(i) - 190) * 0.55)} 34 ${n(x(i) + (190 - x(i)) * 0.1)} 78 ${x(i)} 128Q${x(i) + 24} 142 ${x(i + 1)} 128C${n(x(i + 1) + (190 - x(i + 1)) * 0.1)} 78 ${n(190 + (x(i + 1) - 190) * 0.55)} 34 ${top.join(' ')}Z" fill="${i % 2 ? '#fff6e2' : '#ef5450'}"/>`;
    }).join('');
    const claw = '<path d="M0 0C-15 -3 -23 -17 -17 -33C-14 -24 -8 -21 -2 -21C-5 -28 -2 -36 5 -39C15 -28 15 -5 0 0Z" fill="#ef5450"/><path d="M-13 -18C-10 -9 -4 -4 3 -4" stroke="#fff" stroke-opacity=".4" stroke-width="3" stroke-linecap="round" fill="none"/>';
    return frame(640, 440, fade(s, [[0, '#0e7a90'], [0.22, '#1d93a7'], [0.38, '#5fc0c8'], [0.53, '#bfe8da'], [1, '#fff0c9']]) + fade(w, [[0, '#3cbcc2'], [1, '#93e0d8']]) + fade(sand, [[0, '#f6dfae'], [1, '#e3bf80']]) + fade(lid, [[0, '#f4f7f7'], [1, '#c3cdd0']], 'x1="0" y1="0" x2="1" y2="1"'),
      `<rect width="640" height="440" fill="url(#${s})"/>${rays}<circle cx="452" cy="232" r="58" fill="#ffd35c"/>${cloud(98, 196, 0.95, '#fff', 0.9)}${cloud(618, 176, 0.7, '#fff', 0.85)}${gull(500, 142, 0.9)}${gull(528, 128, 0.6)}
      <rect y="232" width="640" height="86" fill="url(#${w})"/><g transform="translate(560 214)"><path d="M0 -40L0 14L-26 12C-14 -2 -6 -20 0 -40Z" fill="#fff6e2"/><path d="M4 -46L4 14L30 11C26 -8 16 -30 4 -46Z" fill="#ef5450"/><path d="M-26 17L32 17C28 26 22 29 14 29L-10 29C-18 29 -24 25 -26 17Z" fill="#14233f"/></g><path class="scene-wave" d="${band(640, 262, 4, 88, 330)}" fill="#fff" fill-opacity=".22"/><path class="scene-wave scene-wave-2" d="${band(640, 288, 5, 120, 330, 40)}" fill="#fff" fill-opacity=".28"/>
      <path d="M-10 312C120 292 260 316 400 304C500 296 580 306 650 300L650 450L-10 450Z" fill="#fffdf6"/><path d="M-10 322C120 302 260 326 400 314C500 306 580 316 650 310L650 450L-10 450Z" fill="url(#${sand})"/>
      <ellipse cx="318" cy="420" rx="236" ry="15" fill="#6b431b" fill-opacity=".26"/><path d="M186 30L196 420" stroke="#8d6239" stroke-width="9" stroke-linecap="round"/><path d="M188 60L196 420" stroke="#c99b66" stroke-width="3" stroke-linecap="round"/><g class="scene-canopy">${canopy}<path d="M190 26L190 15" stroke="#8d6239" stroke-width="7" stroke-linecap="round"/><path d="M190 26C250 38 330 70 358 128Q334 142 310 128C300 80 250 40 190 26Z" fill="#3a1408" fill-opacity=".14"/></g>
      <path d="M145 342L128 418M502 342L520 418M177 342L186 404M469 342L460 404" stroke="#7d5430" stroke-width="10" stroke-linecap="round"/>
      <g class="scene-crab"><path d="M262 296C262 258 292 244 322 244C352 244 382 258 382 296L382 330L262 330Z" fill="#ef5450"/><path d="M276 280C280 262 296 254 312 252" stroke="#fff" stroke-opacity=".4" stroke-width="5" stroke-linecap="round" fill="none"/><path d="M304 250L300 226M340 250L344 226" stroke="#c5333f" stroke-width="7" stroke-linecap="round"/><circle cx="299" cy="218" r="14" fill="#fff"/><circle cx="345" cy="218" r="14" fill="#fff"/><g class="scene-look"><circle cx="301" cy="222" r="7.4" fill="#2a1a12"/><circle cx="343" cy="222" r="7.4" fill="#2a1a12"/><circle cx="298.600" cy="219" r="2.6" fill="#fff"/><circle cx="340.600" cy="219" r="2.6" fill="#fff"/></g></g>
      <path d="M238 254L406 254Q414 254 413 262L408 326L236 326L231 262Q230 254 238 254Z" fill="url(#${lid})"/><path d="M238 254L406 254Q414 254 413 262L412.600 266L231.300 266L231 262Q230 254 238 254Z" fill="#fff" fill-opacity=".6"/><circle cx="322" cy="292" r="17" fill="#14233f"/><path d="M326 281L326 295C326 301 322 303 317 303M320 284L320 294C320 296 318 297 316 297" stroke="#ffb52e" stroke-width="3" stroke-linecap="round" fill="none"/><rect x="220" y="324" width="204" height="9" rx="4" fill="#9aa7ab"/>
      <g class="scene-claw scene-claw-l" transform="translate(226 324)">${claw}</g><g class="scene-claw scene-claw-r" transform="translate(420 324) scale(-1 1)">${claw}</g>
      <path d="M110 330L536 330Q544 330 544 338L544 344Q544 350 536 350L110 350Q102 350 102 344L102 338Q102 330 110 330Z" fill="#c99b66"/><path d="M110 330L536 330Q544 330 544 337L102 337Q102 330 110 330Z" fill="#ecd0a4"/>
      <g transform="translate(476 330)"><path d="M-20 -32C-22 -10 -14 0 0 0C14 0 22 -10 20 -32Z" fill="#8d6239"/><path d="M-20 -32C-20 -40 20 -40 20 -32C20 -26 -20 -26 -20 -32Z" fill="#fff6e2"/><path d="M4 -34L18 -66L30 -70" stroke="#ef5450" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M-26 -52C-20 -64 -4 -64 2 -54Z" fill="#2bb0bb"/><path d="M-12 -60L-6 -34" stroke="#7d5430" stroke-width="2"/></g>
      ${[[-40, 120, 40], [-70, 130, 30], [-16, 110, 46], [-100, 116, 20]].map(([a, l, b], i) => frond([14, 446], a, l, b, i % 2 ? '#25694d' : '#3c8f63', i + 4, 0.36)).join('')}${[[-140, 120, -40], [-112, 134, -28], [-166, 108, -46], [-84, 112, -16]].map(([a, l, b], i) => frond([632, 450], a, l, b, i % 2 ? '#25694d' : '#3c8f63', i + 14, 0.36)).join('')}`, title);
  },
};

export const sceneNames = Object.keys(scenes);
export function scene(name, title) {
  const draw = scenes[name] || scenes.waves;
  return title ? draw(title) : draw();
}
