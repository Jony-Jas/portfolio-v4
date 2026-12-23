// Line drawings from content/drawings. Drop an SVG in there and use its file name in site.json.
import fs from 'node:fs';
import path from 'node:path';
import { initials } from './handwriting.js';

const folder = path.resolve(import.meta.dirname, '../../content/drawings');

export const drawingNames = () =>
  fs.readdirSync(folder).filter((f) => f.endsWith('.svg')).map((f) => f.slice(0, -4)).sort();

const file = (name) => path.join(folder, `${path.basename(String(name), '.svg')}.svg`);
export const hasDrawing = (name) => !!name && fs.existsSync(file(name));

function read(name) {
  const source = fs.readFileSync(file(name), 'utf8');
  const open = source.match(/<svg[^>]*>/i)?.[0] || '';
  const inner = source
    .slice(source.indexOf(open) + open.length, source.lastIndexOf('</svg>'))
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\son\w+="[^"]*"/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
  return {
    box: open.match(/viewBox="([^"]+)"/i)?.[1] || '0 0 100 100',
    pen: open.match(/stroke-width="([^"]+)"/i)?.[1] || '7',
    inner,
  };
}

/** Inline line art. An unknown name still gets a mark: a ring with its initials, written with the stick. */
export function drawing(name, label = name, className = '') {
  const art = hasDrawing(name)
    ? read(name)
    : { box: '0 0 100 100', pen: '7', inner: `<circle cx="50" cy="50" r="43"/>${initials(String(label || '?').replace(/[^\p{L}\p{N}+#]/gu, '').slice(0, 2))}` };
  return `<svg class="line ${className}" viewBox="${art.box}" stroke-width="${art.pen}" aria-hidden="true" focusable="false">${art.inner}</svg>`;
}

/** Something the stick draws into the sand. `label` is what a screen reader hears, if anything. */
export function carve(inner, { tag = 'span', className = '', label = '', order = '', pace = '', attrs = '' } = {}) {
  const spoken = label ? `role="img" aria-label="${label}"` : 'aria-hidden="true"';
  return `<${tag} class="carve ${className}" data-carve="${order}"${pace ? ` data-pace="${pace}"` : ''} ${spoken} ${attrs}>${inner}</${tag}>`;
}
