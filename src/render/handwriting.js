// Writes any text as stick strokes. Runs at build time, so the page ships plain SVG.
import fs from 'node:fs';

const cache = new Map();
function hand(name) {
  if (!cache.has(name)) {
    const file = new URL(`./hand/${name}.json`, import.meta.url);
    if (!fs.existsSync(file)) throw new Error(`There is no handwriting called "${name}". Use "tech", "script" or "elfin".`);
    cache.set(name, JSON.parse(fs.readFileSync(file, 'utf8')));
  }
  return cache.get(name);
}

const swap = { '’': "'", '‘': "'", '`': "'", '…': '...', '—': '–', '‑': '-', '\u00a0': ' ' };
const GAP = 0.25; // between words, in em; the same number is in base.css
const TOP = 830;
const BOTTOM = 330;

function shift(d, dx) {
  if (!dx) return d;
  // Absolute coordinates only (M, L, C) with one relative nudge for dots (l1 0).
  return d.replace(/([MLC])([^MLCl]+)/g, (_, command, numbers) =>
    command + numbers.trim().split(/\s+/).map((n, i) => (i % 2 ? n : +n + dx)).join(' '));
}

const clean = (text) => [...String(text)].map((c) => swap[c] ?? c).join('');

function strokes(text, font, tracking) {
  let x = 0;
  let d = '';
  for (const c of text) {
    const glyph = font.g[c] || font.g[c.normalize('NFD')[0]] || font.g['?'];
    d += shift(glyph[1], x);
    x += glyph[0] + tracking;
  }
  return { d, width: x - tracking };
}

const HEART = 'M330 -20C170 -140 10 -260 30 -420C50 -560 240 -600 330 -400C420 -600 610 -560 630 -420C650 -260 490 -140 330 -20';

function word(text, font, tracking) {
  const heart = text === '<3';
  const { d, width: inner } = heart ? { d: HEART, width: 660 } : strokes(text, font, tracking);
  const pad = 60;
  const width = Math.max(120, inner) + pad * 2;
  return { em: width / 1000, svg: `<svg class="hand${heart ? ' hand-heart' : ''}" viewBox="${-pad} ${-TOP} ${width} ${TOP + BOTTOM}" style="--w:${(width / 1000).toFixed(3)}" aria-hidden="true" focusable="false"><path d="${d}"/></svg>` };
}

/** Splits a line in two parts of about the same width. */
function halves(words) {
  if (words.length < 3) return [words];
  const wide = (part) => part.reduce((sum, w) => sum + w.em + GAP, 0);
  const cuts = words.slice(1).map((_, i) => [words.slice(0, i + 1), words.slice(i + 1)]);
  return cuts.sort((a, b) => Math.max(...a.map(wide)) - Math.max(...b.map(wide)))[0];
}

/** The letters this hand has no strokes for, like an emoji or another alphabet. */
export function unknownLetters(text, name = usual) {
  const { g } = hand(name);
  return [...new Set(clean(String(text ?? '').replace(/<3/g, '')).replace(/\s/g, ''))].filter((c) => !g[c] && !g[c.normalize('NFD')[0]]);
}

let usual = 'tech';
/** Which hand writes the headings. Set from "handwriting" in site.json. */
export const setHand = (name) => { usual = name || 'tech'; };

/**
 * Returns one <span class="hand-line"> per line; words wrap on their own, longer lines break near
 * the middle first. "<3" becomes a heart.
 * `text` may be a string or an array of lines.
 */
export function handwrite(text, { font = usual, tracking = font === 'tech' ? 14 : 0 } = {}) {
  const f = hand(font);
  const lines = Array.isArray(text) ? text : [text];
  return lines
    .map((line) => {
      const words = clean(line).split(/\s+/).filter(Boolean).map((w) => word(w, f, tracking));
      const total = words.reduce((sum, w) => sum + w.em, 0) + Math.max(0, words.length - 1) * GAP;
      return `<span class="hand-line" style="--longest:${Math.max(0.1, ...words.map((w) => w.em)).toFixed(3)};--line:${Math.max(0.1, total).toFixed(3)}">${halves(words).map((half) => (words.length > 2 ? `<span class="hand-half">${half.map((w) => w.svg).join('')}</span>` : half.map((w) => w.svg).join(''))).join('')}</span>`;
    })
    .join('');
}

/** A few letters as plain path data, scaled to fit a box. Used for icons that have no drawing yet. */
export function initials(text, { x = 50, y = 50, width = 46, height = 40, pen = 7, font = 'tech' } = {}) {
  const f = hand(font);
  const { d, width: w } = strokes(clean(text), f, 20);
  const cap = 690;
  const k = Math.min(width / w, height / cap);
  return `<g transform="translate(${(x - (w * k) / 2).toFixed(2)} ${(y + (cap * k) / 2).toFixed(2)}) scale(${k.toFixed(4)})"><path d="${d}" stroke-width="${(pen / k).toFixed(1)}"/></g>`;
}
