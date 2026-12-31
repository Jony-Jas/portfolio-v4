// Reads site.json like a proofreader: what is broken, what looks off, what is still a placeholder.
import { drawingNames, hasDrawing } from './drawings.js';
import { sceneNames } from './art/scenes.js';
import { boardNames } from './art/surf.js';
import { defaults as labelDefaults } from './labels.js';
import { unknownLetters } from './handwriting.js';
import { href } from './html.js';
import { COUNT, moreOf, onShow, sections as renderers } from './sections.js';

const near = (word, options) => {
  const score = (a, b) => [...a].filter((c) => b.includes(c)).length / Math.max(a.length, b.length);
  const best = options.map((o) => [score(String(word), o), o]).sort((a, b) => b[0] - a[0])[0];
  return best && best[0] > 0.55 ? ` Did you mean "${best[1]}"?` : '';
};

// How much fits on a surfboard, a postcard, a plank and a photo.
const ROOM = { projects: [36, 130], blog: [40, 130], background: [18, 42], gallery: [14] };

export function checkContent(content) {
  const errors = [];
  const warnings = [];
  const todo = [];
  const types = Object.keys(renderers);

  if (!Array.isArray(content.sections) || !content.sections.length) {
    errors.push('"sections" has to be a list with at least one section in it.');
    return { errors, warnings, todo };
  }

  if (content.sections.every((s) => s.show === false)) errors.push('Every section is hidden. Show at least one of them.');

  // What the stick writes has to be in letters it knows: the Latin alphabet, accents included.
  const writable = (where, text, hand = content.beach?.handwriting || 'tech') => {
    const letters = unknownLetters(text, hand);
    if (letters.length) warnings.push(`${where}: the stick cannot write ${letters.slice(0, 6).join(' ')} in "${text}". It knows the Latin alphabet, and anything else becomes a question mark.`);
  };

  const ids = new Set();
  content.sections.forEach((s, i) => {
    const where = `Section ${i + 1}${s.id ? ` ("${s.id}")` : ''}`;
    if (!s.id) errors.push(`${where} needs an "id". It becomes the link, like #projects.`);
    else if (!/^[a-z][\w-]*$/i.test(s.id)) errors.push(`${where}: an id can only hold letters, numbers and dashes, and starts with a letter.`);
    else if (ids.has(s.id)) errors.push(`${where} has the same id as an earlier section.`);
    ids.add(s.id);
    if (!types.includes(s.type)) {
      errors.push(`${where} has an unknown type "${s.type}". Use one of: ${types.join(', ')}.${near(s.type, types)}`);
      return;
    }
    if (s.type === 'hero') {
      if (content.sections.slice(0, i).some((o) => o.show !== false)) warnings.push(`${where} is a cover. It always goes first, wherever it sits in the list.`);
      if (!s.name) errors.push(`${where} needs a "name".`);
    } else if (!s.title) {
      errors.push(`${where} needs a "title".`);
    }
    if (s.show === false) return;
    writable(where, s.title);
    if (s.type === 'hero') {
      writable(where, s.greeting);
      writable(where, s.name, 'script');
      if (!s.portrait?.image && !hasDrawing(s.portrait?.drawing || 'portrait')) warnings.push(`${where}: there is no content/drawings/${s.portrait.drawing}, so the portrait is a ring with initials.`);
      if (s.portrait?.image && !s.portrait.alt) warnings.push(`${where}: the portrait has no "alt" text.`);
    }
    if (s.type === 'sea') writable(where, s.signature, 'script');
    if (s.type === 'sea' && content.sections.slice(i + 1).some((o) => o.show !== false)) warnings.push(`${where} is the sea. It always goes last, wherever it sits in the list.`);
    if (['hero', 'sea'].includes(s.type) && content.sections.slice(0, i).some((o) => o.type === s.type && o.show !== false)) warnings.push(`${where} is a second "${s.type}". Only the first one is shown.`);

    if (COUNT[s.type] && 'showFirst' in s) {
      const { most } = COUNT[s.type];
      const all = (s.items || []).length;
      if (!(Number.isInteger(s.showFirst) && s.showFirst >= 1 && s.showFirst <= most)) warnings.push(`${where}: "showFirst" has to be a whole number ${most < Infinity ? `from 1 to ${most}` : 'from 1 up'}. Right now ${onShow(s).length} of ${all} are shown.`);
      else if (s.showFirst > all) warnings.push(`${where}: "showFirst" asks for ${s.showFirst}, but there are only ${all} in the list.`);
    }
    if (s.type === 'projects') {
      const more = String(s.moreLink ?? 'github').trim();
      if (more && !href(moreOf(s, content.social).url)) warnings.push(`${where}: "moreLink" is "${more}", which is neither the icon of one of your social links nor an address, so the button is left out.${near(more, (content.social || []).map((l) => l.icon))}`);
    }

    // What is not shown can stay unfinished.
    for (const item of onShow(s).flat()) {
      const name = item.name || item.title || item.caption || 'An item';
      const icon = item.icon || String(item.name).toLowerCase();
      if (s.type === 'skills' && !hasDrawing(icon)) {
        warnings.push(`${where}: "${name}" has no drawing yet, so it gets its initials in a ring.${near(icon, drawingNames())} To draw one, add content/drawings/${icon.replace(/[^\w.+-]+/g, '-')}.svg.`);
      }
      if (s.type === 'skills' && !item.name) errors.push(`${where}: every skill needs a "name".`);
      if (s.type === 'background' && !hasDrawing(item.icon)) warnings.push(`${where}: "${name}" has no drawing called "${item.icon || ''}".${near(item.icon || '', drawingNames())}`);
      if (s.type === 'gallery') writable(where, item.caption, 'tech');
      if (s.type === 'blog' && !item.image && item.card && !sceneNames.includes(item.card)) warnings.push(`${where}: "${name}" asks for a card called "${item.card}".${near(item.card, sceneNames)}`);
      const [titleRoom, textRoom] = ROOM[s.type] || [];
      if (titleRoom && name.length > titleRoom) warnings.push(`${where}: "${name}" is a long title. There is room for about ${titleRoom} characters.`);
      if (textRoom && String(item.text || '').length > textRoom) warnings.push(`${where}: the text of "${name}" is long. There is room for about ${textRoom} characters.`);
      if (s.type === 'gallery' && !item.image && item.scene && !sceneNames.includes(item.scene)) warnings.push(`${where}: "${name}" asks for a scene called "${item.scene}".${near(item.scene, sceneNames)}`);
      if (s.type === 'projects' && item.board && !boardNames.includes(item.board)) warnings.push(`${where}: "${name}" asks for a board called "${item.board}".${near(item.board, boardNames)}`);
      if (item.image && !item.alt) warnings.push(`${where}: "${name}" has an image without "alt" text.`);
      if (/^sample$/i.test(item.meta || '') || /^sample/i.test(item.name || '') || /^(sample|another sample|your |project (two|three|four|five|six)|still buried)/i.test(item.title || '') || (item.tags || []).some((t) => /^sample$/i.test(t))) todo.push(`${where}: "${name}" is a sample.`);
      else if (/^say (what|who|how)\b/i.test(item.text || '')) todo.push(`${where}: "${name}" still needs its text.`);
      else if ((item.output || []).some((row) => /^sample$/i.test(Array.isArray(row) ? row[0] : row))) todo.push(`${where}: "${name}" still shows sample lines.`);
    }
  });

  for (const s of content.social || []) {
    if (!hasDrawing(s.icon)) warnings.push(`Social link "${s.label}" has no drawing called "${s.icon}".${near(s.icon, drawingNames())}`);
    const button = content.sections.some((p) => p.type === 'projects' && p.show !== false && moreOf(p, content.social) === s);
    if (/your-handle|example\.com/.test(s.url || '')) todo.push(`Social link "${s.label}" still points at a placeholder: ${s.url}${button ? ' (the button under your projects leads there too)' : ''}`);
  }
  for (const [group, words] of Object.entries(content.labels || {})) {
    if (!labelDefaults[group]) {
      warnings.push(`"labels" has no group called "${group}".${near(group, Object.keys(labelDefaults))}`);
      continue;
    }
    for (const key of Object.keys(words)) {
      if (!(key in labelDefaults[group])) warnings.push(`"labels.${group}" has no word called "${key}".${near(key, Object.keys(labelDefaults[group]))}`);
    }
  }

  const site = content.site || {};
  if (!/^https?:\/\/[^/]/.test(site.url || '')) todo.push('"site.url" is empty. With your web address in it, search engines get the canonical link and a sitemap, and shared links get their picture.');
  if ((site.title || '').length > 60) warnings.push(`"site.title" has ${site.title.length} characters. Search results cut it off after about 60.`);
  const long = (site.description || '').length;
  if (!long) warnings.push('"site.description" is empty. It is the text under your name in search results.');
  else if (long < 70 || long > 160) warnings.push(`"site.description" has ${long} characters. Between 70 and 160 fits best under your name in search results.`);

  const text = JSON.stringify(content.sections.filter((s) => s.show !== false));
  const visible = content.sections.filter((s) => s.show !== false).map((s) => s.id);
  for (const [, id] of text.matchAll(/"url":"#([^"]*)"/g)) {
    if (id !== 'next' && !visible.includes(id)) warnings.push(`A link points at #${id}, but that section is ${ids.has(id) ? 'hidden' : 'not in the list'}, so the link is left out.`);
  }
  for (const m of new Set(text.match(/Add your [^"]+/g) || [])) todo.push(`Still says "${m}".`);
  for (const m of new Set(text.match(/https?:\/\/(?:www\.)?example\.com[^"]*/g) || [])) todo.push(`A link still points at a placeholder: ${m}`);
  const sea = content.sections.find((s) => s.type === 'sea' && s.show !== false);
  if (sea?.email && /example\.com$/.test(sea.email)) todo.push(`The contact address is still ${sea.email}.`);
  if (sea && sea.form !== false) {
    const key = String(sea.web3formsKey || '').trim();
    if (!key) todo.push('The contact form opens the visitor’s mail app. To let it send by itself, get a free key at web3forms.com and put it in "web3formsKey".');
    else if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(key)) warnings.push('"web3formsKey" does not look like a key from Web3Forms. It has 36 characters, like 1a2b3c4d-1a2b-1a2b-1a2b-1a2b3c4d5e6f.');
    if (key && !sea.email) warnings.push('The contact form has no "email" to fall back on, so a note that cannot be sent is lost.');
  }
  return { errors, warnings, todo };
}
