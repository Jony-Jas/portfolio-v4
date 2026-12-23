// The crab. Legs and claws are separate groups so src/client/crab.js can walk it around.
const CLAW = 'M0 2C-10 2 -17 -5 -18 -15C-19 -25 -13 -34 -4 -37C-6 -29 -4 -24 1 -21C5 -19 9 -20 11 -23C15 -14 11 1 0 2Z';
const PINCER = 'M0 0C-3 -7 -1 -15 6 -19C13 -15 15 -7 12 1C9 6 3 5 0 0Z';

const claw = (side) => `<g class="crab-claw crab-claw-${side}"><path class="crab-arm" d="M0 0L0 0" stroke="var(--coral-deep)" stroke-width="8.500" stroke-linecap="round" stroke-linejoin="round" fill="none"/><g class="crab-hand"><g ${side === 'r' ? 'transform="scale(-1 1)"' : ''}><path d="${CLAW}" fill="var(--coral-deep)" transform="translate(1 1.600)"/><path d="${CLAW}" fill="url(#g-crab)"/><path d="M-14 -14C-13 -22 -10 -27 -7 -30" stroke="#fff" stroke-opacity=".55" stroke-width="3" stroke-linecap="round" fill="none"/><g class="crab-pincer" transform="translate(-1 -20)"><path d="${PINCER}" fill="var(--coral-deep)" transform="translate(.8 1.200)"/><path d="${PINCER}" fill="url(#g-crab)"/></g></g></g></g>`;

const legs = (side) => [0, 1, 2].map((i) => `<path class="crab-leg crab-leg-${side}${i}" d="M0 0" fill="none" stroke="var(--coral-deep)" stroke-width="${6 - i * 0.4}" stroke-linecap="round" stroke-linejoin="round"/>`).join('');

const eye = (side, x) => `<g class="crab-eye crab-eye-${side}"><path class="crab-stalk" d="M${x} -20L${x * 1.18} -33" stroke="var(--coral-deep)" stroke-width="6.500" stroke-linecap="round"/><g class="crab-ball" transform="translate(${n1(x * 1.2)} -37)"><circle r="9.600" fill="var(--coral-deep)"/><circle r="8.300" fill="#fffdf6"/><g class="crab-pupil"><circle r="4.900" fill="#2a1a12"/><circle cx="-1.700" cy="-1.800" r="1.700" fill="#fff"/></g><path class="crab-lid" d="M0 0" fill="var(--coral)"/><path class="crab-lash" d="M-5.500 1.500Q0 6 5.500 1.500" fill="none" stroke="var(--coral-deep)" stroke-width="2.600" stroke-linecap="round" opacity="0"/></g></g>`;
const n1 = (x) => +x.toFixed(1);

const BODY = 'M-33 -1C-34 -17 -18 -26 0 -26C18 -26 34 -17 33 -1C32 15 18 25 0 25C-18 25 -32 15 -33 -1Z';

export function crab() {
  return `<div class="crab" id="crab" aria-hidden="true"><svg class="crab-svg" viewBox="-80 -80 160 160" focusable="false">
<g class="crab-shade"><ellipse cx="6" cy="27" rx="46" ry="15" fill="url(#g-blob)"/></g>
<g class="crab-ring crab-ring-back"><path d="M-46 8C-46 -8 -24 -17 0 -17C24 -17 46 -8 46 8" fill="none" stroke="var(--cream)" stroke-width="17"/><path d="M-46 8C-46 -8 -24 -17 0 -17C24 -17 46 -8 46 8" fill="none" stroke="var(--sun)" stroke-width="17" stroke-dasharray="19 19"/></g>
<g class="crab-legs crab-legs-l">${legs('l')}</g><g class="crab-legs crab-legs-r">${legs('r')}</g>
<g class="crab-body">
${claw('l')}${claw('r')}
${eye('l', -10)}${eye('r', 10)}
<path d="${BODY}" fill="var(--coral-deep)"/><path d="${BODY}" fill="url(#g-crab)" transform="translate(-.8 -2.200) scale(.975)"/>
<path d="M-24 -11C-19 -18 -10 -21 -1 -21.500" stroke="#fff" stroke-opacity=".6" stroke-width="4" stroke-linecap="round" fill="none"/>
<g fill="#fff" fill-opacity=".34"><circle cx="9" cy="-15" r="2.300"/><circle cx="16" cy="-10" r="1.700"/><circle cx="3" cy="-11" r="1.500"/></g>
<g fill="var(--coral-deep)" fill-opacity=".55"><ellipse cx="-20" cy="6" rx="5.500" ry="3.600"/><ellipse cx="20" cy="6" rx="5.500" ry="3.600"/></g>
<path class="crab-mouth" d="M-6.500 5C-4 10 4 10 6.500 5" fill="none" stroke="#5d1218" stroke-width="2.600" stroke-linecap="round"/>
</g>
<g class="crab-ring crab-ring-front"><path d="M-46 8C-46 24 -24 33 0 33C24 33 46 24 46 8" fill="none" stroke="var(--sun-deep)" stroke-width="18" transform="translate(0 1.600)"/><path d="M-46 8C-46 24 -24 33 0 33C24 33 46 24 46 8" fill="none" stroke="var(--cream)" stroke-width="17"/><path d="M-46 8C-46 24 -24 33 0 33C24 33 46 24 46 8" fill="none" stroke="var(--sun)" stroke-width="17" stroke-dasharray="19 19" stroke-dashoffset="9"/><path d="M-43 13C-36 25 -16 28 0 28" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="3" stroke-linecap="round"/></g>
<g class="crab-dune" opacity="0"><path d="M-62 34C-58 20 -44 12 -28 10C-14 8 12 8 26 10C44 12 58 20 62 34C50 46 26 50 0 50C-26 50 -50 46 -62 34Z" fill="url(#g-dune)"/><path d="M-44 18C-30 11 20 10 40 17" fill="none" stroke="var(--sand-light)" stroke-width="3" stroke-linecap="round"/></g>
<g class="crab-zzz" fill="none" stroke="var(--ink)" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"><path d="M22 -50h7l-7 9h7"/><path d="M34 -62h9l-9 11h9"/></g>
</svg></div>`;
}

/** A tiny one for the map. */
export const crabMark = () => `<svg viewBox="-54 -54 108 88" aria-hidden="true" focusable="false"><g fill="none" stroke="var(--coral-deep)" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"><path d="M-28 6L-44 4L-50 20M-26 13L-40 15L-42 30M28 6L44 4L50 20M26 13L40 15L42 30"/><path d="M-26 -8L-37 -18M26 -8L37 -18"/></g><g transform="translate(-37 -18) scale(.72)"><path d="${CLAW}" fill="var(--coral)"/></g><g transform="translate(37 -18) scale(-.72 .72)"><path d="${CLAW}" fill="var(--coral)"/></g><path d="M-10 -20L-12 -34M10 -20L12 -34" stroke="var(--coral-deep)" stroke-width="6"/><path d="${BODY}" fill="url(#g-crab)"/><g fill="var(--foam)"><circle cx="-12" cy="-36" r="9"/><circle cx="12" cy="-36" r="9"/></g><g fill="var(--ink)"><circle cx="-11" cy="-34" r="4.800"/><circle cx="13" cy="-34" r="4.800"/></g><path d="M-6 5C-4 9 4 9 6 5" fill="none" stroke="var(--ink)" stroke-width="2.600" stroke-linecap="round"/></svg>`;

export const crabDefs = `
<linearGradient id="g-dune" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--sand-light)"/><stop offset=".55" stop-color="var(--sand)"/><stop offset="1" stop-color="var(--sand)" stop-opacity="0"/></linearGradient>
<radialGradient id="g-crab" cx=".34" cy=".24" r=".95"><stop offset="0" stop-color="var(--coral-light)"/><stop offset=".5" stop-color="var(--coral)"/><stop offset="1" stop-color="var(--coral-deep)"/></radialGradient>
<radialGradient id="g-blob"><stop offset="0" stop-color="var(--shade)" stop-opacity=".5"/><stop offset=".55" stop-color="var(--shade)" stop-opacity=".34"/><stop offset="1" stop-color="var(--shade)" stop-opacity="0"/></radialGradient>`;
