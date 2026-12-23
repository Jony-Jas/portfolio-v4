// A drawn sea. Only browsers that cannot paint the real one ever see it.
import { line, n, random } from './tools.js';

const W = 1600;
const H = 700;

export function drawnSea(className) {
  const r = random(23);
  const edge = (y, amp) => {
    const p = [];
    for (let x = -120; x <= W + 120; x += 124) p.push([x, y + Math.sin(x / 190 + y) * amp + (r() - 0.5) * amp * 1.3]);
    return line(p);
  };
  const band = ([y, amp, fill, opacity], i) => {
    const d = edge(y, amp);
    const foam = i ? `<path d="${d}" stroke-width="${n(15 - i * 2)}" stroke-opacity="${n(0.92 - i * 0.12)}"/><path d="${d}" transform="translate(0 ${20 + i * 5})" stroke-width="4" stroke-opacity=".5" stroke-dasharray="38 22 12 30 70 18"/>` : '';
    return `<g class="swell swell-${i}"><path d="${d}L${W + 120} ${H + 60}L-120 ${H + 60}Z" fill="var(--${fill})" fill-opacity="${opacity}"/><g fill="none" stroke="var(--foam)" stroke-linecap="round">${foam}</g></g>`;
  };
  const bands = [[26, 15, 'damp', 0.34], [70, 20, 'film', 0.9], [138, 22, 'shallow', 1], [252, 24, 'mid', 1], [404, 26, 'deep', 1]];
  return `<div class="drawn-sea ${className}" aria-hidden="true"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMin slice" focusable="false">${bands.map(band).join('')}</svg></div>`;
}
