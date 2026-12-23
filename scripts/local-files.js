// Files that site.json points at, like /resume.pdf or /photos/beach.jpg, live in the public folder.
import fs from 'node:fs';
import path from 'node:path';

const folder = path.resolve(import.meta.dirname, '../public');

/** Every address in the content that starts with a slash, and what is wrong with it, if anything. */
export function checkFiles(content) {
  const missing = new Set();
  const placeholders = new Set();
  const visit = (value) => {
    if (value && typeof value === 'object') {
      if (value.show === false) return;
      for (const [key, inner] of Object.entries(value)) if (key !== '$schema') visit(inner);
    } else if (typeof value === 'string' && /^\.?\/[^/\s]\S*$/.test(value)) {
      const name = decodeURI(value.replace(/^\.?\//, '').replace(/[?#].*$/, ''));
      const file = path.join(folder, name);
      if (!fs.existsSync(file)) missing.add(name);
      else if (/\.pdf$/i.test(name) && fs.statSync(file).size < 200_000 && fs.readFileSync(file, 'latin1').includes('(Placeholder resume)')) placeholders.add(name);
    }
  };
  visit(content);
  return {
    warnings: [...missing].map((name) => `"/${name}" is linked, but there is no public/${name}.`),
    todo: [...placeholders].map((name) => `public/${name} is a placeholder. Put your own file there with the same name.`),
  };
}
