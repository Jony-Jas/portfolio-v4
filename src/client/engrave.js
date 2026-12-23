// Cuts ordinary text and icons into wood. The words stay in the page for everyone who reads them another way;
// what you see is a picture of the cut, laid exactly over them.
import { $$, root } from './beach.js';
import { rgb } from './gl/gl.js';

/** Squared distance to the nearest zero, along one line (Felzenszwalb and Huttenlocher). */
function sweep(grid, offset, stride, length, f, v, z) {
  let k = 0;
  v[0] = 0;
  z[0] = -1e20;
  z[1] = 1e20;
  for (let q = 0; q < length; q++) f[q] = grid[offset + q * stride];
  for (let q = 1; q < length; q++) {
    let s;
    do {
      const r = v[k];
      s = (f[q] - f[r] + q * q - r * r) / (q - r) / 2;
    } while (s <= z[k] && --k > -1);
    k += 1;
    v[k] = q;
    z[k] = s;
    z[k + 1] = 1e20;
  }
  k = 0;
  for (let q = 0; q < length; q++) {
    while (z[k + 1] < q) k += 1;
    grid[offset + q * stride] = f[v[k]] + (q - v[k]) ** 2;
  }
}

/** For every pixel of a picture: how far it is to the nearest pixel that is empty, or with `outside`, to one that is not. */
export function distances({ data, width, height }, outside = false) {
  const n = width * height;
  const grid = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const a = outside ? 1 - data[i * 4 + 3] / 255 : data[i * 4 + 3] / 255;
    grid[i] = a >= 1 ? 1e20 : Math.max(0, a - 0.5) ** 2;
  }
  const longest = Math.max(width, height);
  const [f, v, z] = [new Float64Array(longest), new Uint16Array(longest), new Float64Array(longest + 1)];
  for (let x = 0; x < width; x++) sweep(grid, x, width, height, f, v, z);
  for (let y = 0; y < height; y++) sweep(grid, y * width, 1, width, f, v, z);
  for (let i = 0; i < n; i++) grid[i] = Math.sqrt(grid[i]);
  return grid;
}

/** The shape of an inline icon, as something a 2D canvas can draw. */
export function outline(shape) {
  if (shape.tagName === 'path') return new Path2D(shape.getAttribute('d'));
  const path = new Path2D();
  const [cx, cy, rx, ry] = ['cx', 'cy', 'rx', 'ry'].map((name) => Number(shape.getAttribute(name)));
  path.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  return path;
}

const PAD = 6; // px of room around the words, for the light on their edges
const step = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * Lays two pictures over the words in `host`: the cut, and the same cut full of seawater.
 * `host` has to lie straight while this runs, see parts/adrift.js.
 */
export function engrave(host, ratio) {
  for (const old of $$('.cut', host)) old.remove();
  const home = host.getBoundingClientRect();
  const width = Math.ceil((home.width + PAD * 2) * ratio);
  const height = Math.ceil((home.height + PAD * 2) * ratio);
  const pen = new OffscreenCanvas(width, height).getContext('2d', { willReadFrequently: true });
  const toPaper = [ratio, 0, 0, ratio, (PAD - home.left) * ratio, (PAD - home.top) * ratio];
  pen.setTransform(...toPaper);

  let size = 20;
  const words = document.createTreeWalker(host, NodeFilter.SHOW_TEXT);
  while (words.nextNode()) {
    const node = words.currentNode;
    const style = getComputedStyle(node.parentElement);
    size = parseFloat(style.fontSize);
    pen.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    const ascent = pen.measureText('x').fontBoundingBoxAscent;
    for (const word of node.data.matchAll(/\S+/g)) {
      const range = document.createRange();
      range.setStart(node, word.index);
      range.setEnd(node, word.index + word[0].length);
      const at = range.getBoundingClientRect();
      pen.fillText(word[0], at.left, at.top + ascent);
    }
  }
  for (const shape of $$('path, ellipse', host)) {
    pen.setTransform(new DOMMatrix(toPaper).multiply(shape.getScreenCTM()));
    pen.fill(outline(shape), shape.getAttribute('fill-rule') || 'nonzero');
  }

  // A chisel cuts a V: the further from the edge of a letter, the deeper.
  const deep = distances(pen.getImageData(0, 0, width, height));
  const reach = size * 0.105 * ratio;
  const at = (x, y) => (x < 0 || y < 0 || x >= width || y >= height ? 0 : Math.min(1, deep[y * width + x] / reach));
  const css = getComputedStyle(root);
  const tone = (name, k = 1) => rgb(css.getPropertyValue(`--${name}`).trim()).map((v) => v * 255 * k);
  const [dark, lit, light] = [tone('shade', 0.5), tone('wood-deep', 0.98), tone('cream')];
  const [low, high] = [tone('lagoon-deep', 0.42), tone('lagoon-deep', 0.72)];
  const [dry, wet] = [new ImageData(width, height), new ImageData(width, height)];
  const lean = [1.0 * ratio, 1.1 * ratio].map(Math.round);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const d = at(x, y);
      if (d <= 0) {
        // The edge that is turned to the sun.
        const edge = step(0.02, 0.4, at(x - lean[0], y - lean[1]));
        if (edge > 0) for (const picture of [dry, wet]) picture.data.set([...light, edge * 150], i);
        continue;
      }
      const gx = at(x + 1, y) - at(x - 1, y);
      const gy = at(x, y + 1) - at(x, y - 1);
      const facing = -(gx * 0.685 + gy * 0.729) / (Math.hypot(gx, gy) + 0.03);
      const k = step(-0.3, 0.95, facing);
      const down = 1.06 - step(0, 0.95, d) * 0.34;
      const alpha = step(0, 0.14, d) * 244;
      dry.data.set([...dark.map((v, c) => (v + (lit[c] - v) * k) * down), alpha], i);
      const glint = Math.sin(x * 0.11 / ratio + Math.sin(y * 0.19 / ratio) * 2.2) > 0.86 ? 34 : 0;
      wet.data.set([...low.map((v, c) => v + (high[c] - v) * d + glint), alpha], i);
    }
  }
  for (const [picture, name] of [[dry, 'cut'], [wet, 'cut cut-wet']]) {
    const canvas = document.createElement('canvas');
    canvas.className = name;
    canvas.width = width;
    canvas.height = height;
    canvas.style.cssText = `left:${-PAD}px;top:${-PAD}px;width:${width / ratio}px;height:${height / ratio}px`;
    canvas.setAttribute('aria-hidden', 'true');
    canvas.getContext('2d').putImageData(picture, 0, 0);
    host.append(canvas);
  }
}
