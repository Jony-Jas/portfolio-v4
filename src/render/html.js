// Tiny helpers for writing HTML from content. Everything from site.json passes through esc() or href().

const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
export const esc = (text) => String(text ?? '').replace(/[&<>"]/g, (c) => map[c]);

let targets = null;
/** The sections that are shown. A link to any other one, like "#blog" while it is hidden, is left out. */
export const setTargets = (ids) => { targets = new Set(ids); };

/** Only links a visitor can safely follow. Anything else becomes no link at all. */
export function href(url) {
  const u = String(url ?? '').trim();
  if (u[0] === '#' && targets && !targets.has(u.slice(1))) return '';
  if (!/^(https?:\/\/|mailto:|tel:|\/(?!\/)|\.\/|#)/i.test(u)) return '';
  // "/resume.pdf" becomes "./resume.pdf", so the site also works from a sub-folder (GitHub Pages).
  return esc(u.replace(/^\/(?!\/)/, './'));
}

/** A link, written as attributes. Whatever leaves this page opens in a new tab, so the beach stays where it was.
    Mail links do not: they open the mail app, and the new tab would stay behind empty. */
export function goes(url, rel = '') {
  const to = href(url);
  if (!/^(https?:\/\/|\.\/)/i.test(to)) return `href="${to}"`;
  return `href="${to}" target="_blank" rel="${`${rel} noopener`.trim()}" aria-describedby="new-tab"`;
}

export const when = (test, html) => (test ? html : '');
export const list = (items, fn, glue = '') => (items || []).map(fn).join(glue);

/** Running text. A lone "I" or "a" stays with the word after it, so it never hangs at the end of a line. */
export const prose = (text) => esc(text).replace(/(^|\s)([Ia]) (?=\S)/g, '$1$2\u00a0');

/** One blank line in JSON text ("\n\n") starts a new paragraph. Arrays work too. */
export const paragraphs = (text, className = '') =>
  (Array.isArray(text) ? text : String(text ?? '').split(/\n\s*\n/))
    .filter(Boolean)
    .map((p) => `<p${className ? ` class="${className}"` : ''}>${prose(p)}</p>`)
    .join('');
