// Things people leave on a beach. Drawn from straight above, light from the top left.
// Colours are CSS tokens, so a palette change in site.json reaches the art too.
import { at, blob, line, n, random, thing } from './tools.js';

const LIGHT = -135; // where the sun is, in degrees
const facing = (deg) => Math.cos(((deg - LIGHT) * Math.PI) / 180);
const tint = (k, strength = 0.24) => (k > 0 ? `fill="#fff" fill-opacity="${n(k * strength * 100) / 100}"` : `fill="#3a1408" fill-opacity="${n(-k * strength * 130) / 100}"`);

// ── umbrella ────────────────────────────────────────────────────────────────────────────────
export function umbrella(attrs = '') {
  const tier = (R, flip, sag) => {
    let s = '';
    for (let i = 0; i < 8; i++) {
      const a = i * 45 - 22.5;
      const mid = a + 22.5;
      const [x0, y0] = at(R, a);
      const [x1, y1] = at(R, a + 45);
      const [cx, cy] = at(R * sag, mid);
      const [mx, my] = at(R * (0.5 + sag * 0.462), mid);
      const fill = (i + flip) % 2 ? 'var(--cream)' : 'var(--coral)';
      s += `<path d="M0 0L${x0} ${y0}Q${cx} ${cy} ${x1} ${y1}Z" fill="${fill}"/>`;
      s += `<path d="M0 0L${x0} ${y0}Q${n((x0 + cx) / 2)} ${n((y0 + cy) / 2)} ${mx} ${my}Z" ${tint(facing(mid - 34))}/>`;
      s += `<path d="M0 0L${mx} ${my}Q${n((x1 + cx) / 2)} ${n((y1 + cy) / 2)} ${x1} ${y1}Z" ${tint(facing(mid + 34))}/>`;
    }
    for (let i = 0; i < 8; i++) {
      const [x, y] = at(R, i * 45 - 22.5);
      s += `<path d="M0 0L${x} ${y}" stroke="#fff" stroke-opacity=".34" stroke-width="1.6"/>`;
    }
    return s;
  };
  let hem = '';
  for (let i = 0; i < 8; i++) {
    const a = i * 45 - 22.5;
    const [x0, y0] = at(190, a);
    const [x1, y1] = at(190, a + 45);
    const [cx, cy] = at(190 * 0.93, a + 22.5);
    hem += `<path d="M${x0} ${y0}Q${cx} ${cy} ${x1} ${y1}" fill="none" stroke="${i % 2 ? 'var(--coral)' : 'var(--cream)'}" stroke-width="7" stroke-opacity=".9"/>`;
  }
  const art = `${tier(190, 0, 0.93)}${hem}<circle cx="7" cy="9" r="60" fill="#3a1408" fill-opacity=".2"/>${tier(62, 1, 0.95)}<circle cx="2" cy="3" r="11" fill="#3a1408" fill-opacity=".3"/><circle r="9.5" fill="var(--sun)"/><circle cx="-3" cy="-3.4" r="3.4" fill="#fff" fill-opacity=".8"/>`;
  const shape = `<path d="${Array.from({ length: 8 }, (_, i) => `${i ? 'L' : 'M'}${at(190, i * 45 - 22.5).join(' ')}`).join('')}Z"/>`;
  return thing('umbrella', { box: [-200, -200, 400, 400], art, shape, size: 300, shadow: [34, 44, 9], strength: 0.36, attrs });
}

// ── towel ───────────────────────────────────────────────────────────────────────────────────
export function towel(attrs = '') {
  const outline = 'M14 20C64 13 148 15 208 20C203 120 212 268 206 404C146 411 74 405 12 408C6 286 19 142 14 20Z';
  let stripes = '';
  [[34, 26], [88, 26], [142, 26]].forEach(([x, w], i) => {
    const b = Math.sin(i * 2) * 3;
    stripes += `<path d="M${x} 8C${x + 4 + b} 140 ${x - 5} 280 ${x + 1} 420L${x + w + 1} 420C${x + w - 5} 280 ${x + w + 4 + b} 140 ${x + w} 8Z" fill="var(--cream)"/>`;
  });
  stripes += '<path d="M190 8C194 140 186 280 191 420L197 420C193 280 199 140 196 8Z M20 8C24 140 14 280 21 420L25 420C20 280 28 140 25 8Z" fill="var(--sun)"/>';
  const fringe = Array.from({ length: 26 }, (_, i) => {
    const x = 18 + i * 7.4;
    const w = Math.sin(i * 1.9) * 2;
    return `M${n(x)} ${n(19 - Math.sin((i / 25) * 3.14) * 4)}L${n(x + w)} 6M${n(x)} 405L${n(x - w)} ${n(419 + w)}`;
  }).join('');
  const art = `<path d="${fringe}" stroke="var(--cream)" stroke-width="2.6" stroke-linecap="round" fill="none"/><path d="${outline}" fill="var(--coral)"/><g clip-path="url(#clip-towel)">${stripes}<path d="M-6 150C70 168 150 118 230 146L230 172C150 146 74 196 -6 178Z" fill="#fff" fill-opacity=".2"/><path d="M-6 178C74 196 150 146 230 172L230 188C150 164 74 212 -6 196Z" fill="#3a1408" fill-opacity=".12"/><path d="M-6 300C60 288 160 326 230 304L230 322C160 344 60 306 -6 318Z" fill="#3a1408" fill-opacity=".1"/><path d="M-6 288C60 276 160 314 230 292L230 304C160 326 60 288 -6 300Z" fill="#fff" fill-opacity=".18"/></g><path d="${outline}" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="2"/>`;
  return thing('towel', { box: [0, 0, 220, 424], art, shape: `<path d="${outline}"/>`, size: 190, shadow: [4, 5, 3], strength: 0.4, attrs });
}

export function sunglasses(attrs = '') {
  const lens = (x) => `<path d="M${x} 30C${x + 2} 14 ${x + 54} 12 ${x + 58} 28C${x + 60} 52 ${x + 44} 62 ${x + 30} 62C${x + 12} 62 ${x - 1} 50 ${x} 30Z"`;
  const art = `<path d="M17 28C20 -2 24 -30 30 -46C33 -53 39 -56 44 -55M143 28C140 -2 136 -30 130 -46C127 -53 121 -56 116 -55" stroke="var(--navy)" stroke-width="6" fill="none" stroke-linecap="round"/>${lens(14)} fill="url(#g-lens)" stroke="var(--navy)" stroke-width="7"/>${lens(88)} fill="url(#g-lens)" stroke="var(--navy)" stroke-width="7"/><path d="M72 30C76 22 84 22 88 30" stroke="var(--navy)" stroke-width="7" fill="none"/><path d="M26 26C32 20 42 20 48 22M100 26C106 20 116 20 122 22" stroke="#fff" stroke-opacity=".75" stroke-width="4" stroke-linecap="round" fill="none"/>`;
  return thing('sunglasses', { box: [4, -62, 152, 132], art, size: 88, shadow: [4, 6, 3], strength: 0.42, attrs });
}

export function sunscreen(attrs = '') {
  const art = `<path d="M12 8L68 8L62 124L18 124Z" fill="var(--sun)"/><path d="M12 8L30 8L31 124L18 124Z" fill="#fff" fill-opacity=".34"/><path d="M58 8L68 8L62 124L53 124Z" fill="#7a3a06" fill-opacity=".2"/><path d="M12 8L68 8L67.4 18L12.6 18Z" fill="#7a3a06" fill-opacity=".16"/><circle cx="40" cy="58" r="17" fill="var(--coral)"/><path d="M40 32L40 37M58.4 39.6L54.8 43.2M66 58L61 58M58.4 76.4L54.8 72.8M40 84L40 79M21.6 76.4L25.2 72.8M14 58L19 58M21.6 39.6L25.2 43.2" stroke="var(--coral)" stroke-width="4" stroke-linecap="round"/><path d="M26 98L54 98M30 107L50 107" stroke="#7a3a06" stroke-opacity=".5" stroke-width="3" stroke-linecap="round"/><rect x="17" y="122" width="46" height="24" rx="5" fill="var(--cream)"/><path d="M24 124L24 144M32 124L32 144M40 124L40 144M48 124L48 144M56 124L56 144" stroke="#3a1408" stroke-opacity=".14" stroke-width="2.4"/>`;
  return thing('sunscreen', { box: [4, 2, 72, 150], art, size: 50, shadow: [5, 7, 3.5], strength: 0.4, attrs });
}

// ── flip-flops: two separate things, so the sea can take them one at a time ─────────────────
export function flipflop(side = 'left', attrs = '') {
  const flip = side === 'left' ? '' : 'transform="translate(100 0) scale(-1 1)"';
  const sole = 'M46 6C72 4 92 24 90 62C88 92 78 112 78 142C80 176 76 206 48 208C20 208 16 178 20 146C22 116 10 96 10 64C10 28 22 8 46 6Z';
  const bed = 'M46 14C68 12 84 30 82 62C80 90 70 112 70 142C72 174 68 199 48 200C27 200 24 174 28 146C30 116 18 94 18 64C18 34 27 15 46 14Z';
  const art = `<g ${flip}><path d="${sole}" fill="var(--lagoon-deep)" transform="translate(3 4)"/><path d="${sole}" fill="var(--lagoon)"/><path d="${bed}" fill="var(--lagoon-light)"/><path d="M30 40C40 34 60 34 70 42M26 56C40 48 60 48 75 57M34 168C42 173 56 173 64 168M33 180C42 186 56 186 64 180" stroke="var(--lagoon)" stroke-width="3" stroke-linecap="round" fill="none"/><path d="M46 46C44 74 22 92 17 106M46 46C54 74 74 90 82 104" stroke="#3a1408" stroke-opacity=".2" stroke-width="13" stroke-linecap="round" fill="none" transform="translate(4 6)"/><path d="M46 46C44 74 22 92 17 106M46 46C54 74 74 90 82 104" stroke="var(--coral)" stroke-width="12" stroke-linecap="round" fill="none"/><path d="M43 50C40 72 24 86 18 100M49 52C56 74 70 86 78 98" stroke="#fff" stroke-opacity=".45" stroke-width="3" stroke-linecap="round" fill="none"/><circle cx="46" cy="45" r="6.4" fill="var(--sun)"/></g>`;
  return thing(`flipflop flipflop-${side}`, { box: [0, 0, 100, 216], art, shape: `<g ${flip}><path d="${sole}"/></g>`, size: 52, shadow: [5, 7, 3.5], strength: 0.42, attrs });
}

// ── starfish and shells ─────────────────────────────────────────────────────────────────────
export function starfish(colour = 'sun', attrs = '', seed = 3) {
  const r = random(seed);
  const points = [];
  for (let k = 0; k < 5; k++) {
    const t = -90 + 72 * k + (r() - 0.5) * 9;
    const R = 96 + r() * 10;
    points.push(at(48, t - 23), at(R * 0.8, t - 9.5), at(R, t - 2.5), at(R, t + 3), at(R * 0.8, t + 10), at(48, t + 23));
  }
  const body = blob(points, 0.95);
  let bumps = '';
  for (let k = 0; k < 5; k++) {
    const t = -90 + 72 * k;
    [22, 36, 50, 63, 75, 86].forEach((d, i) => {
      const [x, y] = at(d, t + (r() - 0.5) * 5);
      const s = 5.6 - i * 0.6;
      bumps += `<circle cx="${n(x + 1.2)}" cy="${n(y + 1.6)}" r="${n(s)}" fill="var(--${colour}-deep)" fill-opacity=".55"/><circle cx="${x}" cy="${y}" r="${n(s)}" fill="var(--${colour}-light)"/>`;
      if (i < 4) {
        for (const side of [-1, 1]) {
          const [a, b] = at(d + 7, t + side * (21 - i * 4));
          bumps += `<circle cx="${a}" cy="${b}" r="${n(2.9 - i * 0.35)}" fill="var(--${colour}-light)" fill-opacity=".75"/>`;
        }
      }
    });
  }
  const art = `<path d="${body}" fill="var(--${colour}-deep)"/><path d="${body}" fill="var(--${colour})" transform="translate(-2.6 -3.2) scale(.955)"/><path d="${body}" fill="#fff" fill-opacity=".16" transform="translate(-6 -8) scale(.74)"/>${bumps}`;
  return thing('starfish', { box: [-110, -110, 220, 220], art, shape: `<path d="${body}"/>`, size: 96, shadow: [4, 6, 3], strength: 0.42, attrs });
}

export function scallop(colour = 'pink', attrs = '') {
  const ribs = 9;
  const spread = 132;
  const hinge = [0, 78];
  const from = (R, deg) => {
    const [x, y] = at(R, deg);
    return [n(hinge[0] + x), n(hinge[1] + y)];
  };
  let s = '';
  let edge = `M${hinge.join(' ')}`;
  for (let i = 0; i < ribs; i++) {
    const a = -90 - spread / 2 + (spread / ribs) * i;
    const b = a + spread / ribs;
    const R = 158 - Math.abs(i - 4) ** 1.7 * 2.6;
    const [x0, y0] = from(R - 6, a);
    const [x1, y1] = from(R - 6, b);
    const [cx, cy] = from(R + 9, (a + b) / 2);
    const [mx, my] = from(R + 1.5, (a + b) / 2);
    s += `<path d="M${hinge.join(' ')}L${x0} ${y0}Q${cx} ${cy} ${x1} ${y1}Z" fill="var(--${colour})"/>`;
    s += `<path d="M${hinge.join(' ')}L${mx} ${my}Q${n((cx + x1) / 2)} ${n((cy + y1) / 2)} ${x1} ${y1}Z" fill="var(--${colour}-deep)" fill-opacity=".5"/>`;
    s += `<path d="M${hinge.join(' ')}L${n(x0 + (mx - x0) * 0.6)} ${n(y0 + (my - y0) * 0.6)}" stroke="var(--${colour}-light)" stroke-width="4" stroke-linecap="round"/>`;
    edge += `${i ? '' : `L${x0} ${y0}`}Q${cx} ${cy} ${x1} ${y1}`;
  }
  edge += 'Z';
  const band = (R, o) => {
    const [x0, y0] = from(R, -90 - spread / 2);
    const [x1, y1] = from(R, -90 + spread / 2);
    return `<path d="M${x0} ${y0}A${R} ${R} 0 0 1 ${x1} ${y1}" fill="none" stroke="var(--${colour}-deep)" stroke-opacity="${o}" stroke-width="5"/>`;
  };
  const ears = 'M-34 66C-30 54 30 54 34 66L24 92C12 98 -12 98 -24 92Z';
  const art = `<path d="${ears}" fill="var(--${colour}-deep)"/><path d="M-32 65C-26 55 26 55 32 65L25 80L-25 80Z" fill="var(--${colour}-light)"/>${s}${band(74, 0.3)}${band(108, 0.26)}${band(134, 0.22)}`;
  return thing('scallop', { box: [-150, -96, 300, 200], art, shape: `<path d="${edge}"/><path d="${ears}"/>`, size: 104, shadow: [5, 7, 3.5], strength: 0.42, attrs });
}

export function auger(colour = 'sun', attrs = '') {
  let s = '';
  let shape = '';
  const turns = 9;
  let x = 0;
  for (let i = 0; i < turns; i++) {
    const w = 44 * 0.83 ** i;
    const h = 46 * 0.82 ** i;
    const d = `M${n(x)} ${n(-h)}C${n(x + w * 0.62)} ${n(-h * 1.12)} ${n(x + w * 1.15)} ${n(-h * 0.7)} ${n(x + w)} ${n(-h * 0.6)}L${n(x + w * 0.86)} ${n(h * 0.86)}C${n(x + w * 0.5)} ${n(h * 1.2)} ${n(x - w * 0.12)} ${n(h * 1.12)} ${n(x - w * 0.16)} ${n(h * 0.9)}Z`;
    shape += `<path d="${d}"/>`;
    s = `<path d="${d}" fill="var(--${i % 2 ? colour : `${colour}-light`})"/><path d="M${n(x + w * 0.1)} ${n(h * 0.2)}L${n(x + w * 0.9)} ${n(h * 0.1)}L${n(x + w * 0.86)} ${n(h * 0.86)}C${n(x + w * 0.5)} ${n(h * 1.2)} ${n(x - w * 0.12)} ${n(h * 1.12)} ${n(x - w * 0.16)} ${n(h * 0.9)}Z" fill="var(--${colour}-deep)" fill-opacity=".5"/><path d="M${n(x + w * 0.12)} ${n(-h * 0.72)}C${n(x + w * 0.4)} ${n(-h * 0.86)} ${n(x + w * 0.7)} ${n(-h * 0.74)} ${n(x + w * 0.86)} ${n(-h * 0.5)}" stroke="#fff" stroke-opacity=".7" stroke-width="${n(4 * 0.86 ** i)}" fill="none" stroke-linecap="round"/>${s}`;
    x += w * 0.8;
  }
  const mouth = '<path d="M4 -40C-30 -34 -40 8 -20 36C-10 48 2 46 2 40C-8 20 -6 -14 8 -36Z" fill="var(--cream)"/><path d="M-2 -28C-22 -18 -26 10 -12 32C-10 10 -10 -10 -2 -28Z" fill="var(--pink-deep)" fill-opacity=".6"/>';
  return thing('auger', { box: [-44, -58, 256, 116], art: s + mouth, shape, size: 108, shadow: [4, 6, 3], strength: 0.42, attrs });
}

export function snail(colour = 'pink', attrs = '') {
  const spiral = [];
  for (let i = 0; i <= 44; i++) {
    const t = i / 44;
    spiral.push(at(62 * (1 - t) ** 0.8 + 3, -30 + t * 900).map((v, j) => v + (j ? -6 : 10) * (1 - t) - 8 * t + 6));
  }
  const body = 'M-66 6C-66 -46 -22 -72 22 -66C64 -60 78 -22 72 14C68 46 40 68 4 70C-20 72 -40 66 -52 52C-70 58 -86 40 -66 6Z';
  const art = `<path d="${body}" fill="var(--${colour}-deep)"/><path d="${body}" fill="var(--${colour})" transform="translate(-3 -4) scale(.95)"/><path d="${line(spiral)}" fill="none" stroke="var(--${colour}-deep)" stroke-width="6" stroke-linecap="round"/><path d="${line(spiral)}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="3" stroke-linecap="round" transform="translate(-3 -3.4)"/><path d="M-62 14C-84 44 -58 58 -46 46C-52 34 -56 22 -54 8Z" fill="var(--cream)"/><path d="M-60 20C-72 42 -58 48 -52 42C-56 34 -58 28 -60 20Z" fill="${`var(--${colour}-deep)`}" fill-opacity=".7"/>`;
  return thing('snail', { box: [-92, -80, 180, 160], art, shape: `<path d="${body}"/>`, size: 84, shadow: [5, 7, 3.5], strength: 0.42, attrs });
}

export function pebble(seed = 1, tone = 'stone', attrs = '') {
  const r = random(seed);
  const p = Array.from({ length: 7 }, (_, i) => at(36 + r() * 12, i * 51.4 + r() * 14)).map(([x, y]) => [x, y * 0.78]);
  const d = blob(p);
  const art = `<path d="${d}" fill="var(--${tone}-deep)"/><path d="${d}" fill="var(--${tone})" transform="translate(-2.4 -2.8) scale(.93)"/><path d="${d}" fill="#fff" fill-opacity=".22" transform="translate(-9 -10) scale(.45)"/>`;
  return thing('pebble', { box: [-52, -46, 104, 92], art, shape: `<path d="${d}"/>`, size: 30, shadow: [3, 4, 2], strength: 0.42, attrs });
}

export function seaweed(attrs = '') {
  const strand = (seed, x, len, lean) => {
    const r = random(seed);
    const mid = Array.from({ length: 7 }, (_, i) => [x + lean * (i / 6) ** 1.4 * 80 + Math.sin(i * 1.5 + seed) * 9, 150 - (len / 6) * i]);
    let leaves = '';
    for (let i = 1; i < 7; i++) {
      const [a, b] = mid[i];
      for (const s of [-1, 1]) {
        const l = 26 - i * 2 + r() * 8;
        leaves += `<path d="M${n(a)} ${n(b)}C${n(a + s * l * 0.4)} ${n(b - 14)} ${n(a + s * l)} ${n(b - 16)} ${n(a + s * l * 1.1)} ${n(b - 26)}C${n(a + s * l * 0.7)} ${n(b - 6)} ${n(a + s * l * 0.3)} ${n(b + 2)} ${n(a)} ${n(b)}Z" fill="var(--leaf${s > 0 ? '' : '-deep'})"/>`;
      }
    }
    return `${leaves}<path d="${line(mid)}" fill="none" stroke="var(--leaf-deep)" stroke-width="6" stroke-linecap="round"/><path d="${line(mid)}" fill="none" stroke="var(--leaf-light)" stroke-width="2" stroke-linecap="round" transform="translate(-1.4 -1)"/>`;
  };
  const art = strand(5, 60, 130, 0.5) + strand(9, 76, 104, -0.7) + strand(2, 52, 90, -1.1);
  return thing('seaweed', { box: [-50, -4, 190, 166], art, size: 110, shadow: [3, 4, 2], strength: 0.38, attrs });
}

// ── life vest ───────────────────────────────────────────────────────────────────────────────
export function vest(attrs = '') {
  const half = (flip) => `<g ${flip ? 'transform="translate(240 0) scale(-1 1)"' : ''}><path d="M112 78C92 62 78 34 74 8C58 4 40 6 30 14C36 52 28 84 14 104C8 150 8 210 16 250C44 262 84 264 112 258Z" fill="url(#g-vest)"/><path d="M74 8C58 4 40 6 30 14C31 24 31 34 30 44C44 38 62 36 79 38C76 28 75 18 74 8Z" fill="var(--cream)"/><path d="M14 104C22 98 26 88 29 78C60 84 90 92 112 100L112 118C78 108 46 102 11 126Z" fill="#fff" fill-opacity=".16"/><path d="M12 200C40 210 80 214 112 212L112 258C84 264 44 262 16 250Z" fill="#6b1408" fill-opacity=".14"/></g>`;
  const strap = (y) => `<path d="M10 ${y}C70 ${y + 9} 170 ${y + 9} 230 ${y}L231 ${y + 17}C170 ${y + 26} 70 ${y + 26} 9 ${y + 17}Z" fill="var(--navy)"/><path d="M10 ${y + 2}C70 ${y + 11} 170 ${y + 11} 230 ${y + 2}" stroke="#fff" stroke-opacity=".2" stroke-width="2" fill="none"/><rect x="98" y="${y - 1}" width="44" height="27" rx="6" fill="var(--sun)"/><path d="M120 ${y + 1}L120 ${y + 24}" stroke="#7a3a06" stroke-opacity=".5" stroke-width="3"/>`;
  const art = `${half(false)}${half(true)}<path d="M120 80L120 258" stroke="#6b1408" stroke-opacity=".5" stroke-width="4"/>${strap(134)}${strap(182)}`;
  return thing('vest', { box: [0, 0, 240, 270], art, size: 150, shadow: [6, 8, 4], strength: 0.4, attrs });
}

// ── bottle with a note ──────────────────────────────────────────────────────────────────────
export function bottle(attrs = '') {
  const glass = 'M70 14C96 12 206 12 224 20C240 28 244 40 262 41L318 42C324 42 326 46 326 54C326 62 324 66 318 66L262 67C244 68 240 82 224 88C206 96 96 96 70 94C30 92 10 80 10 54C10 28 30 16 70 14Z';
  const art = `<path d="${glass}" fill="var(--lagoon-light)" fill-opacity=".62"/><path d="M46 38C46 32 60 30 130 30C176 30 196 34 196 54C196 74 176 78 130 78C60 78 46 76 46 70C40 60 40 48 46 38Z" fill="var(--cream)"/><path d="M52 34C44 46 44 62 52 74C60 62 60 46 52 34Z" fill="var(--sand-deep)"/><path d="M112 29C116 44 116 64 112 79L122 79C126 64 126 44 122 29Z" fill="var(--coral)"/><path d="${glass}" fill="none" stroke="var(--lagoon-deep)" stroke-opacity=".5" stroke-width="3"/><path d="M34 30C60 22 150 20 214 27" stroke="#fff" stroke-opacity=".85" stroke-width="6" stroke-linecap="round" fill="none"/><path d="M30 78C70 88 170 88 216 80" stroke="var(--lagoon-deep)" stroke-opacity=".3" stroke-width="8" stroke-linecap="round" fill="none"/><rect x="310" y="41" width="12" height="26" rx="3" fill="var(--lagoon-light)"/><g class="cork"><path d="M322 43L346 41C350 41 351 46 351 54C351 62 350 67 346 67L322 65Z" fill="var(--wood)"/><path d="M322 43L346 41C349 41 350 43 350.6 47L322 48Z" fill="#fff" fill-opacity=".34"/></g>`;
  return thing('bottle', { box: [0, 0, 360, 108], art, shape: `<path d="${glass}"/>`, size: 190, shadow: [5, 8, 4], strength: 0.34, attrs });
}

// ── the stick that does all the drawing ─────────────────────────────────────────────────────
export function stick(attrs = '') {
  const art = `<path d="M4 206C10 190 52 128 74 100C96 70 128 28 150 6L160 13C142 42 112 84 88 114C66 142 26 194 11 212Z" fill="var(--wood-deep)"/><path d="M4 206C10 190 52 128 74 100C96 70 128 28 150 6L154 9C134 32 104 74 80 104C58 132 20 188 7 209Z" fill="var(--wood)"/><path d="M92 82C84 66 84 50 78 40L85 38C92 48 94 62 101 72Z" fill="var(--wood-deep)"/><path d="M40 156C60 128 84 98 100 76M112 58C124 42 134 28 144 18" stroke="var(--wood-light)" stroke-opacity=".7" stroke-width="2.4" stroke-linecap="round" fill="none"/><path d="M4 206C6 199 12 189 20 177L30 184C22 196 15 206 11 212Z" fill="var(--damp)"/>`;
  return thing('stick', { box: [0, 0, 164, 216], art, size: 118, shadow: [16, 12, 3], strength: 0.3, attrs });
}

// ── medal, pin, flag ────────────────────────────────────────────────────────────────────────
export function medal(attrs = '') {
  const teeth = Array.from({ length: 24 }, (_, i) => at(i % 2 ? 44 : 49, i * 15));
  const star = Array.from({ length: 10 }, (_, i) => at(i % 2 ? 9.5 : 23, -90 + i * 36));
  const art = `<path d="M-30 26L-44 88L-22 78L-8 94L2 34Z" fill="var(--lagoon)"/><path d="M30 26L44 88L22 78L8 94L-2 34Z" fill="var(--lagoon-deep)"/><path d="${blob(teeth, 0.5)}" fill="var(--sun-deep)"/><circle r="40" fill="var(--sun)"/><circle r="31" fill="none" stroke="var(--sun-deep)" stroke-width="2.6"/><path d="M-37 -14A40 40 0 0 1 10 -38.6L4 -28A29 29 0 0 0 -27 -10Z" fill="#fff" fill-opacity=".5"/><path d="M${star.map((p) => p.join(' ')).join('L')}Z" fill="var(--cream)" stroke="var(--sun-deep)" stroke-width="2.4" stroke-linejoin="round"/>`;
  return thing('medal', { box: [-54, -54, 108, 152], art, size: 74, shadow: [5, 7, 3], strength: 0.4, attrs });
}

export function pushpin(attrs = '') {
  const art = `<ellipse cx="33" cy="40" rx="20" ry="17" fill="var(--coral-deep)"/><ellipse cx="31" cy="37" rx="19" ry="16" fill="var(--coral)"/><ellipse cx="25" cy="27" rx="12" ry="11" fill="var(--coral-deep)"/><ellipse cx="23" cy="24" rx="15" ry="13" fill="var(--coral)"/><ellipse cx="18" cy="19" rx="6" ry="4.4" fill="#fff" fill-opacity=".78" transform="rotate(-24 18 19)"/>`;
  return thing('pushpin', { box: [4, 6, 54, 54], art, size: 40, shadow: [9, 11, 2.5], strength: 0.42, attrs });
}

/** A pennant on a stick, planted beside the path. The cloth is its own group so it can wave. */
export function flag(colour = 'coral', attrs = '') {
  const art = `<ellipse cx="18" cy="156" rx="17" ry="6.5" fill="var(--sand-deep)"/><path d="M15 6L22 6L21 158L15 158Z" fill="var(--wood)"/><path d="M19 6L22 6L21 158L18.6 158Z" fill="var(--wood-deep)"/><circle cx="18.5" cy="6" r="6" fill="var(--sun)"/><g class="cloth"><path d="M22 14C48 6 66 26 92 18C108 13 118 18 128 22C116 34 104 40 94 46C106 52 114 60 124 70C98 76 78 62 54 72C42 77 32 76 22 72Z" fill="var(--${colour})"/><path d="M22 14C48 6 66 26 92 18C108 13 118 18 128 22L118 29C96 24 84 34 62 27C46 22 34 22 22 28Z" fill="#fff" fill-opacity=".26"/><path d="M22 58C42 64 52 54 72 54C90 54 104 62 116 62L124 70C98 76 78 62 54 72C42 77 32 76 22 72Z" fill="#3a1408" fill-opacity=".16"/></g>`;
  return thing('flag', { box: [-2, -4, 136, 170], art, size: 104, shadow: [12, 5, 3], strength: 0.26, attrs });
}

// ── bucket and spade ────────────────────────────────────────────────────────────────────────
export function bucket(attrs = '') {
  const art = `<path d="M20 60C20 4 150 4 150 60" fill="none" stroke="var(--cream)" stroke-width="7"/><circle cx="85" cy="72" r="68" fill="var(--coral-deep)"/><circle cx="83" cy="70" r="66" fill="var(--coral)"/><circle cx="84" cy="72" r="55" fill="#7c1c22"/><circle cx="86" cy="76" r="50" fill="var(--sand-deep)"/><path d="M42 62C54 44 84 38 104 44C122 50 132 62 134 76C120 62 96 60 80 66C66 72 50 74 42 62Z" fill="var(--sand)"/><path d="M27 42A66 66 0 0 1 96 6" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="6" stroke-linecap="round"/>`;
  return thing('bucket', { box: [8, -2, 154, 152], art, size: 104, shadow: [12, 16, 6], strength: 0.4, attrs });
}

export function spade(attrs = '') {
  const art = `<path d="M22 6L62 6C68 6 70 10 70 15C70 21 67 24 62 24L52 24L50 98C64 102 78 112 80 128C82 160 66 196 42 208C18 196 2 160 4 128C6 112 20 102 34 98L32 24L22 24C17 24 14 21 14 15C14 10 16 6 22 6Z" fill="var(--sun-deep)" transform="translate(3 3)"/><path d="M22 6L62 6C68 6 70 10 70 15C70 21 67 24 62 24L52 24L50 98C64 102 78 112 80 128C82 160 66 196 42 208C18 196 2 160 4 128C6 112 20 102 34 98L32 24L22 24C17 24 14 21 14 15C14 10 16 6 22 6Z" fill="var(--sun)"/><path d="M42 112C54 114 66 122 67 134C68 156 58 180 42 192C26 180 16 156 17 134C18 122 30 114 42 112Z" fill="var(--sun-deep)" fill-opacity=".5"/><path d="M12 132C14 118 24 108 36 105M37 26L38 96" stroke="#fff" stroke-opacity=".7" stroke-width="4" stroke-linecap="round" fill="none"/>`;
  return thing('spade', { box: [0, 0, 88, 216], art, size: 58, shadow: [6, 8, 3.5], strength: 0.4, attrs });
}

/** Gradients and clips the objects share. Printed once at the top of the page. */
export const objectDefs = `
<linearGradient id="g-lens" x1="0" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="var(--lagoon-light)"/><stop offset=".45" stop-color="var(--lagoon-deep)"/><stop offset="1" stop-color="var(--navy)"/></linearGradient>
<linearGradient id="g-vest" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--coral-light)"/><stop offset=".5" stop-color="var(--coral)"/><stop offset="1" stop-color="var(--coral-deep)"/></linearGradient>
<clipPath id="clip-towel"><path d="M14 20C64 13 148 15 208 20C203 120 212 268 206 404C146 411 74 405 12 408C6 286 19 142 14 20Z"/></clipPath>`;
