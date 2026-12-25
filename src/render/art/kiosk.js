// The board where the answers are chalked up, under an awning like the one of an ice cream stand.
// It comes in pieces that share a width of 760 units, so the slate in the middle can grow with the text.
import { at, blob, line, n, random } from './tools.js';

const r = random(52);

/** A sawn board: straight, but not quite. */
function sawn(x, y, w, h) {
  const j = () => (r() - 0.5) * 3.4;
  const lying = w >= h;
  const k = Math.max(2, Math.round((lying ? w : h) / 120));
  const p = [];
  for (let i = 0; i <= k; i++) p.push(lying ? [x + (w * i) / k, y + j()] : [x + w + j(), y + (h * i) / k]);
  for (let i = k; i >= 0; i--) p.push(lying ? [x + (w * i) / k, y + h + j()] : [x + j(), y + (h * i) / k]);
  return blob(p, 0.34);
}

/** Lines in the wood, lengthwise. */
function veins(x, y, w, h, rows) {
  const lying = w >= h;
  let s = '';
  for (let i = 0; i < rows; i++) {
    const across = (i + 0.5) / rows + (r() - 0.5) * 0.06;
    const [from, to] = [r() * 0.12, 1 - r() * 0.12];
    const p = Array.from({ length: 8 }, (_, k) => {
      const along = from + ((to - from) * k) / 7;
      const sway = Math.sin(along * 5 + i * 1.9) * 1.8 + (r() - 0.5) * 1.6;
      return lying ? [x + w * along, y + h * across + sway] : [x + w * across + sway, y + h * along];
    });
    s += `<path d="${line(p)}" stroke-width="${n(1 + r() * 1.5)}" stroke-opacity="${n(0.16 + r() * 0.2)}"/>`;
  }
  return `<g fill="none" stroke="var(--wood-deep)" stroke-linecap="round">${s}</g>`;
}

function beam(x, y, w, h, rows = 3) {
  const d = sawn(x, y, w, h);
  return `<path d="${d}" fill="var(--wood-deep)" transform="translate(${w >= h ? '2 6' : '4 1'})"/><path d="${d}" fill="var(--wood)"/><path d="${d}" fill="var(--wood-light)" fill-opacity=".42"/>${veins(x + 4, y + 3, w - 8, h - 6, rows)}`;
}

/** Sand that has blown against a post: lit from the top left, and gone where it meets the ground. */
function heap(x, y, size) {
  let grains = '';
  for (let i = 0; i < 26; i++) {
    const t = r() * 2 - 1;
    const [a, b] = [t * 84, 26 - r() * 34 * (1 - Math.abs(t) ** 1.6)];
    grains += `<circle cx="${n(a)}" cy="${n(b)}" r="${n(0.7 + r() * 0.8)}" fill="var(--${['wood', 'sand-light', 'wood-deep'][i % 3]})" fill-opacity="${n(0.2 + r() * 0.3)}"/>`;
  }
  return `<g transform="translate(${x} ${y}) scale(${size})"><path d="M-104 30C-84 10 -62 4 -46 -6C-32 -16 -16 -13 -4 -12C10 -11 24 -17 40 -8C58 2 84 8 108 30C60 40 -60 40 -104 30Z" fill="url(#g-heap)"/>${grains}</g>`;
}

const piece = (name, box, art, stretch = false) => `<svg class="${name}" viewBox="${box}"${stretch ? ' preserveAspectRatio="none"' : ''} focusable="false" aria-hidden="true">${art}</svg>`;

// ── the awning ──────────────────────────────────────────────────────────────────────────────
const STRIPES = 9;
const top = (i) => 78 + (604 * i) / STRIPES;
const hem = (i) => 18 + (724 * i) / STRIPES;

function awning() {
  let cloth = '';
  let frills = ''; // each one moves by itself when there is wind
  for (let i = 0; i < STRIPES; i++) {
    const [a, b] = [hem(i), hem(i + 1)];
    const paint = i % 2 ? 'cream' : 'coral';
    const arc = `A${n((b - a) / 2)} 25 0 0 1 ${n(a)} 115`;
    cloth += `<path d="M${n(top(i))} 22H${n(top(i + 1))}L${n(b)} 116H${n(a)}Z" fill="var(--${paint})"/>`;
    frills += `<g class="kiosk-frill"><path d="M${n(a)} 115H${n(b)}${arc}Z" fill="var(--${paint})"/><path d="M${n(b)} 115${arc}" fill="none" stroke="var(--${i % 2 ? 'wood' : 'coral-deep'})" stroke-opacity="${i % 2 ? 0.5 : 0.9}" stroke-width="4"/></g>`;
  }
  return piece('kiosk-awning', '0 0 760 150', `${frills}${cloth}<path d="M78 22H682L742 116H18Z" fill="url(#g-awning)"/>${beam(70, 10, 620, 20, 2)}`);
}

// ── the slate and what holds it ─────────────────────────────────────────────────────────────
const post = () => piece('kiosk-post', '0 0 36 480', beam(0, 0, 36, 480), true);

/** A wave and a cone, because of the awning. */
function doodle() {
  const wave = [];
  for (let x = 26; x <= 480; x += 22) wave.push([x, 82 + Math.sin(x / 25) * 5 + (r() - 0.5) * 2]);
  const chalk = (d, tone, w) => `<path d="${d}" stroke="var(--${tone})" stroke-width="${w}"/>`;
  return piece('kiosk-doodle', '0 0 564 110', `<g fill="none" stroke-linecap="round" stroke-linejoin="round">${chalk(line(wave), 'lagoon-light', 4.5)}${chalk('M517 48L532 84L547 48M523 61L541 57M527 73L538 70M512 48H552', 'sun', 4)}${chalk('M515 45C507 25 524 11 533 14C547 9 559 26 550 45', 'pink-light', 4)}${chalk('M533 13C532 7 536 3 541 4', 'coral-light', 3.6)}</g>`);
}

// ── the ledge, where sponge and chalk lie ───────────────────────────────────────────────────
function ledge() {
  return piece('kiosk-ledge', '0 536 760 148', `${beam(70, 552, 36, 100)}${beam(654, 552, 36, 100)}${beam(98, 540, 564, 22)}${beam(52, 556, 656, 30)}<path d="M64 561H694" stroke="#fff" stroke-opacity=".5" stroke-width="3" stroke-linecap="round"/><path d="M300 553L326 555" stroke="var(--sun)" stroke-width="11" stroke-linecap="round"/>${heap(90, 648, 0.9)}${heap(674, 650, 0.94)}`);
}

const sponge = () => `<span class="kiosk-tool kiosk-sponge" aria-hidden="true">${piece('', '0 0 74 36', `<rect y="5" width="74" height="30" rx="8" fill="var(--sun-deep)"/><rect width="74" height="28" rx="8" fill="var(--sun)"/><g fill="var(--sun-deep)" fill-opacity=".75">${[[14, 10, 2.8], [27, 18, 2.1], [38, 8, 2.4], [50, 17, 2.9], [61, 9, 2.1], [18, 21, 1.8], [44, 23, 1.7]].map(([x, y, s]) => `<circle cx="${x}" cy="${y}" r="${s}"/>`).join('')}</g><path d="M10 4H58" stroke="#fff" stroke-opacity=".55" stroke-width="3" stroke-linecap="round"/>`)}</span>`;
/** The tip that writes is the left end. */
const stick = () => `<span class="kiosk-tool kiosk-chalk" aria-hidden="true">${piece('', '0 0 48 12', '<rect x=".5" y=".5" width="47" height="11" rx="4.500" fill="var(--cream)"/><path d="M4 9.500H44" stroke="var(--wood)" stroke-opacity=".5" stroke-width="2.400" stroke-linecap="round"/>')}</span>`;

/** The awning keeps its shape, so its shadow does too. The rest is stretched along with the slate. */
const shade = () => piece('kiosk-shade', '0 0 760 684', '<path d="M70 60H690V586H708V592H52V586H70ZM74 580H106L150 650H118ZM656 580H688L732 650H700Z" fill="var(--shade)"/>', true) + piece('kiosk-shade is-roof', '0 0 760 150', '<path d="M78 10H682L742 116Q742 142 700 142H60Q18 142 18 116Z" fill="var(--shade)"/>');

/** `answers` is the HTML that stands on the slate. */
export const kiosk = (answers) => `<div class="kiosk" data-kiosk>
        ${shade()}${awning()}
        <div class="kiosk-board">${post()}${post()}<div class="kiosk-slate"><i class="kiosk-smear"></i>${answers}${doodle()}</div></div>
        ${ledge()}${sponge()}${stick()}
      </div>`;

export const kioskDefs = `<linearGradient id="g-awning" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".3"/><stop offset=".4" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="var(--shade)" stop-opacity=".22"/></linearGradient><linearGradient id="g-heap" x1=".2" y1="0" x2=".45" y2="1"><stop offset="0" stop-color="var(--sand-light)"/><stop offset=".45" stop-color="var(--sand)"/><stop offset=".72" stop-color="var(--sand-deep)" stop-opacity=".75"/><stop offset="1" stop-color="var(--sand-deep)" stop-opacity="0"/></linearGradient>`;
