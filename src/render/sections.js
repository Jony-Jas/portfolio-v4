// One function per section type. Each takes a section from site.json and returns HTML.
// `path` holds the footprints' route through the section: "x y" pairs, 0..1 across and down. A y like 440px counts from the top.
import { esc, goes, href, list, paragraphs, prose, when } from './html.js';
import { handwrite, jot } from './handwriting.js';
import { carve, drawing, hasDrawing } from './drawings.js';
import * as art from './art/objects.js';
import { boardNames, plank, surfboard } from './art/surf.js';
import { kiosk } from './art/kiosk.js';
import { scene } from './art/scenes.js';
import { palm } from './art/shade.js';
import { octopus } from './art/octopus.js';
import { drawnSea } from './art/shore.js';
import { logoPlain } from './art/logo.js';
import { driftwood } from './art/driftwood.js';

const place = (left, top, turn = 0, scale = 1) => `style="left:${left}%;top:${top}%;--turn:${turn}deg;--scale:${scale}"`;
const prop = (thing, left, top, turn = 0, scale = 1, { className = '', attrs = '' } = {}) =>
  `<div class="prop ${className}" ${place(left, top, turn, scale)} ${attrs}>${thing}</div>`;

/** A heading written with the stick, with real text for everyone who is not looking at the sand. */
const heading = (s, { font, level = 2, className = '' } = {}) =>
  `<h${level} class="heading ${className}" id="${esc(s.id)}-title" tabindex="-1"><span class="sr-only">${esc(s.title)}</span>${carve(handwrite(s.title, { font }), { pace: 'write' })}</h${level}>`;

const intro = (s) => when(s.intro, `<p class="intro">${prose(s.intro)}</p>`);

const picture = (item, fallback, sizes = '') =>
  item.image && href(item.image)
    ? `<img class="scene" src="${href(item.image)}" alt="${esc(item.alt || item.caption || item.title || '')}" loading="lazy" decoding="async" ${sizes}>`
    : scene(item.scene || item.card || fallback, item.alt ? esc(item.alt) : '');

const button = (label, url, className = 'button') => {
  const to = href(url);
  return to
    ? `<a class="${className}" ${goes(url)}>${esc(label)}</a>`
    : '';
};

/** A link that is only words in the sand. Hovering lets the tide fill the line underneath. */
const sandLink = (label, url, attrs = '') =>
  `<a class="sand-link" ${goes(url)} ${attrs}><span>${esc(label)}</span>${carve('<svg viewBox="0 0 200 14" preserveAspectRatio="none" stroke-width="5"><path d="M3 8C36 3 70 12 104 7C138 3 168 11 197 6"/></svg>', { className: 'sand-line' })}</a>`;

export const socialLinks = (social, className = '') => `<ul class="social ${className}">${list(social, (s) => {
  const to = href(s.url);
  return to ? `<li><a class="social-link" ${goes(s.url, 'me')} data-fill>${carve(drawing(s.icon, s.label), { className: 'social-icon' })}<span class="social-name">${esc(s.label)}</span></a></li>` : '';
})}</ul>`;

/** What you see when "showFirst" is missing, and the most there can be. Without a line here a section always shows everything. */
export const COUNT = { projects: { usual: 3, most: 6 }, treasure: { usual: Infinity, most: Infinity } };
/** The items of a section that are shown: the first ones in the list, as many as "showFirst" says. The others wait in site.json. */
export const onShow = (s) => {
  const count = COUNT[s.type];
  return (s.items || []).slice(0, count && Math.min(count.most, Math.max(1, Math.round(Number(s.showFirst)) || count.usual)));
};

const wrap = (s, body, { path = '', small = '', className = '', attrs = '' } = {}) =>
  `<section class="section ${esc(s.type)} ${className}" id="${esc(s.id)}" ${s.title ? `aria-labelledby="${esc(s.id)}-title"` : ''} data-path="${path}" data-path-small="${small}" ${attrs}>${body}</section>`;

// ── the cover ───────────────────────────────────────────────────────────────────────────────
function hero(s, { nextId, social }) {
  const actions = list(s.actions, (a) => {
    const url = a.url === '#next' ? `#${nextId}` : a.url;
    if (!href(url)) return '';
    return a.style === 'primary' ? button(a.label, url) : sandLink(a.label, url);
  });
  const portrait = s.portrait || {};
  const src = href(portrait.image);
  const sun = carve(drawing('ring'), { className: 'hero-ring', order: 2 });
  const face = src && portrait.look === 'photo'
    ? `<img class="hero-photo" src="${src}" alt="${esc(portrait.alt)}">${sun}`
    : src
      ? `<img class="hero-sand" src="${src}" alt="${esc(portrait.alt)}" width="1024" height="1024" fetchpriority="high">${sun}`
      : carve(drawing(portrait.drawing || 'portrait', s.name, 'face'), { className: 'hero-face', label: esc(portrait.alt), order: 2, pace: 'portrait' });
  const html = `
<header class="hero" id="${esc(s.id)}" data-world="hero">
  ${drawnSea('drawn-sea-cover')}
  <div class="hero-words">
    <h1 class="hero-title" tabindex="-1" id="${esc(s.id)}-title"><span class="sr-only">${esc([s.greeting, s.name].filter(Boolean).join(' '))}</span>
      ${when(s.greeting, carve(handwrite(s.greeting || ''), { className: 'hero-hello', order: 0, pace: 'write' }))}
      ${carve(handwrite(s.name, { font: 'script' }), { className: 'hero-name', order: 1, pace: 'write' })}
    </h1>
    <p class="hero-intro">${prose(s.intro)}</p>
    <div class="hero-actions">${actions}</div>
  </div>
  <div class="hero-portrait">${face}</div>
  ${when(s.social !== false, socialLinks(social, 'hero-social'))}
  <div class="hero-props" aria-hidden="true">
    ${prop(art.towel('data-seat="box .96 .95"'), 37.5, 90, -13, 1, { className: 'hero-towel' })}
    ${prop(art.sunglasses(), 40.2, 78, 21, 1, { className: 'hero-glasses' })}
    ${prop(art.starfish('sun', 'data-seat="ellipse .7 .7"'), 55.6, 13.5, 14, 0.92, { className: 'hero-star' })}
    ${prop(art.starfish('pink', 'data-seat="ellipse .7 .7"', 7), 92.5, 71, -16, 0.86, { className: 'hero-star-pink' })}
    ${prop(art.scallop('pink', 'data-seat="ellipse .7 .7"'), 3.2, 63, -28, 0.56, { className: 'hero-shell' })}
    ${prop(art.pebble(2), 73.4, 79, 0, 0.9, { className: 'hero-pebble' })}${prop(art.pebble(5), 75.8, 81.4, 40, 0.6, { className: 'hero-pebble' })}
  </div>
</header>
<div class="hero-afloat" aria-hidden="true">
  ${prop(art.umbrella(), 16.5, 91, 8, 1, { className: 'hero-umbrella', attrs: 'data-float="1.1 -40"' })}
  ${prop(art.sunscreen('data-seat="box .8 .9"'), 48.2, 87, 26, 1, { className: 'hero-sunscreen', attrs: 'data-float=".8 150"' })}
  ${prop(art.flipflop('left', 'data-seat="ellipse .8 .9"'), 28.8, 92, -24, 1, { className: 'hero-flip-l', attrs: 'data-float=".95 -120"' })}
  ${prop(art.flipflop('right', 'data-seat="ellipse .8 .9"'), 32.2, 90, -6, 1, { className: 'hero-flip-r', attrs: 'data-float=".88 90"' })}
  <canvas class="ball" width="260" height="260" data-ball></canvas>
</div>`;
  return { html };
}

// ── what the wave leaves behind ─────────────────────────────────────────────────────────────
function about(s) {
  const body = `
  <div class="page about-grid">
    <div class="about-words">
      ${heading(s)}
      <p class="lead">${prose(s.lead)}</p>
      ${paragraphs(s.text, 'copy')}
    </div>
  </div>
  <div class="props" aria-hidden="true">
    ${prop(art.vest('data-seat="box .86 .9"'), 85.5, 70, 14, 1.12, { attrs: 'data-lift' })}
    ${prop(art.seaweed(), 70, 15, 24, 1.05)}
    ${prop(art.snail('pink', 'data-seat="ellipse .8 .8"'), 67, 95.5, -12, 0.9, { attrs: 'data-lift' })}
    ${prop(art.auger('sun', 'data-seat="ellipse .85 .8"'), 5, 90, 34, 0.86, { attrs: 'data-lift' })}
    ${prop(art.pebble(7), 74, 88, 10, 0.9)}${prop(art.pebble(11), 76.6, 85, 60, 0.6)}${prop(art.pebble(3), 44, 6, 0, 0.7)}
  </div>
  ${palm('right')}`;
  return { html: wrap(s, body, { path: '.95 .06, .86 .3, .74 .52, .7 .78, .56 1', small: '.92 .02, .94 .4, .9 .75, .94 1' }) };
}

// ── X marks the spot ────────────────────────────────────────────────────────────────────────
function treasure(s, { labels }) {
  const greeting = String(s.postcard || '').split(/\s+(?=my\b|the\b|a\b)/i);
  const item = (it, i) => {
    const id = `${esc(s.id)}-${i + 1}`;
    return `
    <li class="dig" data-dig>
      <h3 class="dig-head"><button class="dig-button" type="button" aria-expanded="true" aria-controls="${id}-note" data-fill>
        <span class="dig-spot">${carve(drawing('cross'), { className: 'dig-cross' })}<span class="dig-find">${art.medal()}</span></span>
        <span class="dig-title">${esc(it.title)}</span>
      </button></h3>
      <div class="dig-note" id="${id}-note"><p>${esc(it.text)}</p><p class="dig-meta">${esc(it.meta)}${when(href(it.url), ` <a class="text-link" ${goes(it.url)}>${esc(it.linkLabel || labels.links.achievement)}</a>`)}</p></div>
    </li>`;
  };
  const body = `
  <div class="page treasure-grid">
    <figure class="big-card" data-tilt>
      <div class="big-card-face">${picture({ image: s.image, alt: s.imageAlt, scene: 'desk' }, 'desk')}${when(s.postcard, `<figcaption class="big-card-words">${greeting.map((g) => `<span>${esc(g)}</span>`).join(' ')}</figcaption>`)}</div>
      ${art.pushpin('data-pin')}${art.pushpin('data-pin')}
    </figure>
    <div class="treasure-side">
      ${heading(s)}
      ${intro(s)}
      <ol class="digs">${list(onShow(s), item)}</ol>
    </div>
  </div>
  <div class="props" aria-hidden="true">${prop(art.starfish('sun', 'data-seat="ellipse .7 .7"', 21), 4.5, 7, 30, 0.9, { attrs: 'data-lift' })}${prop(art.pebble(13), 47, 90, 0, 0.8)}</div>`;
  return { html: wrap(s, body, { path: '.54 .02, .5 .22, .51 .5, .485 .78, .4 1', small: '.94 0, .93 .3, .95 .6, .92 1' }) };
}

// ── skills ──────────────────────────────────────────────────────────────────────────────────
function skills(s) {
  const items = s.items || [];
  // Lists inside the list are lines, the way they were written. A plain list of 18 sits as 7, 6, 5, like shells someone lined up.
  const written = items.some(Array.isArray);
  const widest = Math.max(1, Math.ceil((Math.sqrt(8 * items.length + 1) - 1) / 2 + 1));
  const rows = written ? items.map((line) => [line].flat()) : [];
  let rest = written ? [] : items.slice();
  let size = Math.min(8, widest);
  while (rest.length) {
    rows.push(rest.slice(0, size));
    rest = rest.slice(size);
    size = Math.max(3, size - 1);
  }
  const body = `
  <div class="page skills-page">
    ${heading(s, { className: 'is-centred' })}
    ${intro(s)}
    <ul class="skills-list">${rows.map((row) => `<li class="skills-row"><ul>${list(row, (it) => `<li class="skill" data-fill>${carve(drawing(it.icon || String(it.name || '').toLowerCase(), it.name), { className: 'skill-icon' })}<span class="skill-name">${esc(it.name)}</span></li>`)}</ul></li>`).join('')}</ul>
  </div>
  <div class="props" aria-hidden="true">${prop(art.scallop('sun', 'data-seat="ellipse .7 .7"'), 94.5, 14, 24, 0.86, { attrs: 'data-lift' })}${prop(art.starfish('pink', 'data-seat="ellipse .7 .7"', 5), 93, 88, 8, 1, { attrs: 'data-lift' })}${prop(art.pebble(17), 90, 20, 0, 0.7)}</div>`;
  return { html: wrap(s, body, { path: '.3 .06, .13 .18, .052 .32, .036 .6, .028 1', small: '.93 .04, .95 .5, .93 1' }) };
}

// ── background: planks, and a kiosk that chalks up the answers ──────────────────────────────
const PAINT = ['cream', 'lagoon-light', 'sun-light', 'pink-light'];
/** Words in chalk: drawn for the eye, real text for everyone and everything else. What the hand cannot write is printed. */
const chalk = (text) => {
  const drawn = jot(text);
  return drawn ? `<span class="sr-only">${esc(text)}</span><span class="jot" aria-hidden="true">${drawn}</span>` : `<span class="is-print">${esc(text)}</span>`;
};
/** ["Label", "Text"] becomes a row, plain "Text" a line of its own. */
function answer(output) {
  let html = '';
  let pairs = '';
  const close = () => {
    if (pairs) html += `<dl class="kiosk-rows">${pairs}</dl>`;
    pairs = '';
  };
  for (const row of output || []) {
    if (Array.isArray(row)) {
      pairs += `<div><dt>${chalk(row[0])}</dt><dd>${chalk(row[1])}</dd></div>`;
    } else {
      close();
      html += `<p class="kiosk-note">${chalk(row)}</p>`;
    }
  }
  close();
  return html;
}

function background(s, { labels }) {
  const items = s.items || [];
  const id = esc(s.id);
  const answers = list(items, (it, i) => `
          <div class="kiosk-panel${i ? '' : ' is-up'}" role="tabpanel" id="${id}-panel-${i}" aria-labelledby="${id}-tab-${i}" tabindex="0">
            <h3 class="kiosk-title">${esc(it.title)}</h3>
            ${answer(it.output)}
            ${when(href(it.url), `<p><a class="kiosk-link" ${goes(it.url)}>${chalk(it.linkLabel || labels.links.more)}</a></p>`)}
          </div>`);
  const body = `
  <div class="page">
    ${heading(s)}
    ${intro(s)}
    <div class="background-grid">
      <div class="planks" role="tablist" aria-label="${esc(s.title)}" aria-orientation="vertical">${list(items, (it, i) => `
        <button class="plank" type="button" role="tab" id="${id}-tab-${i}" aria-controls="${id}-panel-${i}" aria-selected="${i === 0}" ${i ? 'tabindex="-1"' : ''} style="--lean:${[-1.2, 0.9, -0.5, 1.3][i % 4]}deg">
          ${plank(i + 1, PAINT[i % PAINT.length])}
          <span class="plank-icon">${drawing(it.icon, it.title)}</span>
          <span class="plank-words"><span class="plank-title">${esc(it.title)}</span><span class="plank-text">${esc(it.text)}</span></span>
        </button>`)}</div>
      ${kiosk(answers)}
    </div>
  </div>`;
  return { html: wrap(s, body, { path: '.025 .04, .022 .35, .026 .7, .1 .93, .3 1', small: '.95 .03, .96 .5, .94 1' }) };
}

// ── projects, one surfboard each ────────────────────────────────────────────────────────────

/** Where "Show more projects" leads: one of the social links, named by its icon, or an address of its own. */
export function moreOf(s, social) {
  const name = String(s.moreLink ?? 'github').trim();
  const link = (social || []).find((l) => l.icon === name);
  if (link) return link;
  const host = name.match(/^https?:\/\/(?:www\.)?([^/?#]+)/i)?.[1] || '';
  return { url: name, label: host, icon: host === 'github.com' ? 'github' : '' };
}

/** The widest word of a title in the print face, in em and rounded up, so a board can set its title small enough never to break a word. */
const bands = [['jil.,:’', 0.4], ['Ift1/()', 0.5], ['cersvxJ#-', 0.6], ['BDGKNOQRTUVYZhn0234689', 0.8], ['HXw&', 1], ['MWm', 1.2]];
const widest = (title) => Math.max(1, ...String(title ?? '').split(/\s+|(?<=-)/).map((word) => [...word].reduce((em, letter) => em + (bands.find(([letters]) => letters.includes(letter))?.[1] ?? 0.7), 0)));

function projects(s, { labels, social }) {
  const look = (it, i) => it.board || boardNames[i % boardNames.length];
  const more = moreOf(s, social);
  const to = href(more.url);
  // The strokes know their own length as 1, so the stick can draw them again when someone points at the button.
  const icon = hasDrawing(more.icon) ? drawing(more.icon, more.label, 'button-icon').replaceAll('<path', '<path pathLength="1"') : '';
  const body = `
  <div class="page">
    <div class="split-head">${heading(s)}${intro(s)}</div>
    <ul class="boards">${list(onShow(s), (it, i) => `
      <li class="board board-${esc(look(it, i))}" data-board style="--lean:${[-1.6, 1.3, -0.8][i % 3]}deg">
        ${surfboard(look(it, i))}
        <article class="board-words">
          <h3 class="board-title" style="--n:${String(it.title || '').length};--widest:${widest(it.title).toFixed(1)}">${esc(it.title)}</h3>
          <p class="board-text">${esc(it.text)}</p>
          <div class="board-foot"><ul class="tags" aria-label="${esc(labels.spoken.tags)}">${list(it.tags, (t) => `<li>${esc(t)}</li>`)}</ul>${when(href(it.url), `<a class="board-link" ${goes(it.url)}>${esc(it.linkLabel || labels.links.project)}</a>`)}</div>
        </article>
      </li>`)}</ul>
    ${when(to, `<p class="boards-more"><a class="button" ${goes(more.url)}>${icon}${esc(labels.links.moreProjects)}<span class="sr-only">, ${esc(more.label)}</span></a></p>`)}
  </div>`;
  return { html: wrap(s, body, { path: '.42 .02, .52 .16, .58 .5, .27 .78, .2 1', small: '.93 0, .9 .5, .94 1' }) };
}

// ── the walk so far ─────────────────────────────────────────────────────────────────────────
function journey(s) {
  const items = s.items || [];
  const tones = ['coral', 'lagoon', 'sun', 'pink'];
  const step = 1 / items.length;
  // Down the left edge, under the first stop, and then past one flag after the other.
  const swing = (i) => `${i % 2 ? 0.545 : 0.455} ${(0.2 + (i + 0.5) * step * 0.78).toFixed(3)}`;
  const route = (items.length > 1
    ? ['.05 .03', '.024 230px', '.055 440px', '.3 515px', '.5 580px', ...items.slice(2).map((_, i) => swing(i + 2)), '.52 1']
    : ['.05 .03', '.024 .5', '.06 .85', '.3 1']).join(', ');
  const body = `
  <div class="page journey-page">
    ${heading(s, { className: 'is-centred' })}
    ${intro(s)}
    <ol class="milestones">${list(items, (it, i) => `
      <li class="milestone" data-milestone>
        ${art.flag(tones[i % 4])}
        <div class="milestone-words"><h3>${esc(it.title)}</h3><p>${esc(it.text)}</p><p class="milestone-when">${esc(it.when)}</p></div>
      </li>`)}</ol>
  </div>
  ${palm('left')}`;
  return { html: wrap(s, body, { path: route, small: '.9 0, .93 .3, .91 .6, .94 1' }) };
}

// ── photos ──────────────────────────────────────────────────────────────────────────────────
function gallery(s) {
  const spots = [[4, 6, -8], [27, 24, 5], [46, 2, -3], [64, 26, 8], [80, 5, -6], [14, 52, 6], [52, 54, -7], [74, 56, 4]];
  const body = `
  <div class="page">
    <div class="split-head">${heading(s)}${intro(s)}</div>
    <ul class="snaps" data-snaps>${list(s.items, (it, i) => {
      const [x, y, turn] = spots[i % spots.length];
      return `<li class="snap" data-snap style="left:min(${x}%, 100% - var(--snap) - 12px);top:${y}%;--turn:${turn}deg"><figure><div class="snap-photo">${picture(it, 'tide')}</div><figcaption><span class="sr-only">${esc(it.caption)}</span>${handwrite(it.caption, { font: 'tech' })}</figcaption></figure></li>`;
    })}</ul>
  </div>`;
  return { html: wrap(s, body, { path: '.5 0, .47 .22, .42 .5, .44 .8, .5 1', small: '.94 0, .9 .5, .94 1' }) };
}

// ── postcards ───────────────────────────────────────────────────────────────────────────────
const longDate = (d, language) => {
  const date = new Date(`${d}T12:00:00`);
  return Number.isNaN(+date) ? esc(d) : new Intl.DateTimeFormat(language, { year: 'numeric', month: 'long', day: 'numeric' }).format(date);
};
const markDate = (d) => {
  const date = new Date(`${d}T12:00:00`);
  if (Number.isNaN(+date)) return ['', String(d)];
  return [new Intl.DateTimeFormat('en', { day: 'numeric', month: 'short' }).format(date), String(date.getFullYear())];
};

function blog(s, { language, labels }) {
  const stamp = ['coral', 'lagoon', 'sun-deep'];
  const card = (it, i) => {
    const [day, year] = markDate(it.date);
    const to = href(it.url);
    return `
    <li class="card" data-card style="--lean:${[-1.3, 1.1, -0.7, 1.6][i % 4]}deg"><article class="card-paper">
      <div class="card-photo">${picture(it, 'waves')}</div>
      <div class="card-back">
        <span class="stamp" style="--tone:var(--${stamp[i % 3]})" aria-hidden="true">${drawing(['sun', 'star', 'heart'][i % 3])}</span>
        <svg class="postmark" viewBox="0 0 170 90" aria-hidden="true" focusable="false"><g fill="none" stroke="currentColor" stroke-width="2.400"><circle cx="44" cy="45" r="38"/><circle cx="44" cy="45" r="27" stroke-width="1.600"/><path d="M84 22q11 -7 22 0t22 0t22 0t22 0M87 38q11 -7 22 0t22 0t22 0t22 0M87 54q11 -7 22 0t22 0t22 0t22 0M84 70q11 -7 22 0t22 0t22 0t22 0"/></g><text x="44" y="43" text-anchor="middle">${esc(day)}</text><text x="44" y="58" text-anchor="middle">${esc(year)}</text></svg>
        <h3 class="card-title">${to ? `<a ${goes(it.url)}>${esc(it.title)}</a>` : esc(it.title)}</h3>
        <p class="card-text">${esc(it.text)}</p>
        <p class="card-date"><time datetime="${esc(it.date)}">${longDate(it.date, language)}</time></p>
      </div>
    </article></li>`;
  };
  const action = s.action?.label ? button(s.action.label, s.action.url) : '';
  const body = `
  <div class="page">
    <div class="split-head">${heading(s)}${intro(s)}</div>
  </div>
  <div class="cards" data-cards role="region" aria-label="${esc(s.title)}" tabindex="0"><ul>${list(s.items, card)}</ul></div>
  <div class="page cards-foot">
    <div class="cards-turn" data-by-hand><button type="button" class="round" data-turn="-1" data-fill aria-label="${esc(labels.spoken.previousPostcard)}">${carve(drawing('previous'), { className: 'round-icon' })}</button><button type="button" class="round" data-turn="1" data-fill aria-label="${esc(labels.spoken.nextPostcard)}">${carve(drawing('next'), { className: 'round-icon' })}</button></div>
    <div class="postman" data-postman aria-hidden="true">${octopus()}</div>
    ${action}
  </div>
  <div class="props" aria-hidden="true">${prop(art.snail('sun', 'data-seat="ellipse .8 .8"'), 95.5, 12, 18, 0.9, { attrs: 'data-lift' })}</div>`;
  return { html: wrap(s, body, { path: '.49 0, .52 .2, .5 .55, .54 .84, .7 .965', small: '.94 0, .9 .5, .94 1' }) };
}

// ── shells that talk ────────────────────────────────────────────────────────────────────────
const ARCS = '<svg viewBox="0 0 200 120" stroke-width="6"><path d="M70 104C74 78 126 78 130 104"/><path d="M42 98C52 48 148 48 158 98"/><path d="M14 92C28 18 172 18 186 92"/></svg>';
function words(s) {
  const shells = [() => art.scallop('pink', 'data-seat="ellipse .7 .7"'), () => art.snail('sun', 'data-seat="ellipse .8 .8"'), () => art.scallop('lagoon', 'data-seat="ellipse .7 .7"')];
  const body = `
  <div class="page words-page">
    <div class="split-head">${heading(s)}${intro(s)}</div>
    <ul class="shells">${list(s.items, (it, i) => `
      <li class="shell" data-shell data-fill>
        ${carve(ARCS, { className: 'shell-arcs' })}
        <div class="shell-body" data-lift>${shells[i % shells.length]()}</div>
        <figure><blockquote><p>${esc(it.quote)}</p></blockquote><figcaption><b>${esc(it.name)}</b> ${esc(it.role)}</figcaption></figure>
      </li>`)}</ul>
  </div>
  ${palm('left')}`;
  return { html: wrap(s, body, { path: '.93 .03, .977 .15, .981 .5, .981 .8, .976 1', small: '.94 0, .95 .5, .94 1' }) };
}

// ── a patch of sand for the visitor ─────────────────────────────────────────────────────────
function sandpad(s, { labels }) {
  const { ideas, ...stamps } = labels.sandpad;
  const body = `
  <div class="page pad-page">
    <div class="split-head">${heading(s)}${intro(s)}</div>
    <div class="pad" data-pad role="img" aria-label="${esc(labels.spoken.sandpad)}">${carve('<svg viewBox="0 0 1000 400" preserveAspectRatio="none" stroke-width="7"><path d="M14 22C200 8 420 22 640 12C800 6 930 14 986 20C996 120 980 240 990 380C800 394 600 382 380 392C240 398 90 386 12 384C2 250 20 140 8 12"/></svg>', { className: 'pad-edge', pace: 'write' })}</div>
    <div class="pad-tools">
      <button type="button" class="button" data-pad-clear>${esc(s.clear || 'Let the tide in')}</button>
      <p class="pad-ideas">${esc(ideas)} ${Object.entries(stamps).map(([name, label]) => `<button type="button" class="text-link" data-stamp="${name}">${esc(label)}</button>`).join(' ')}</p>
      <template data-stamps>${Object.keys(stamps).map((name) => `<div data-name="${name}">${drawing(name)}</div>`).join('')}</template>
    </div>
  </div>
  <div class="props" aria-hidden="true">${prop(art.bucket('data-seat="ellipse .84 .84"'), 88.5, 87, 0, 1.1, { attrs: 'data-lift' })}${prop(art.spade('data-seat="box .4 .9"'), 81.5, 88, -52, 1, { attrs: 'data-lift' })}</div>`;
  return { html: wrap(s, body, { path: '.974 0, .97 .3, .976 .6, .972 1', small: '.94 0, .96 .5, .94 1' }) };
}

// ── any other page you need ─────────────────────────────────────────────────────────────────
function text(s, { labels }) {
  const action = s.action?.label ? button(s.action.label, s.action.url) : '';
  const body = `
  <div class="page text-page">
    ${heading(s)}
    ${when(s.lead, `<p class="lead">${prose(s.lead)}</p>`)}
    ${paragraphs(s.text, 'copy')}
    ${when(s.items?.length, `<ul class="text-list">${list(s.items, (it) => (typeof it === 'string' ? `<li>${esc(it)}</li>` : `<li><b>${esc(it.title)}</b> ${esc(it.text)}${when(href(it.url), ` <a class="text-link" ${goes(it.url)}>${esc(it.linkLabel || labels.links.more)}</a>`)}</li>`))}</ul>`)}
    ${when(action, `<p>${action}</p>`)}
  </div>
  <div class="props" aria-hidden="true">${prop(art.scallop('pink', 'data-seat="ellipse .7 .7"'), 92, 24, 18, 0.9, { attrs: 'data-lift' })}</div>`;
  return { html: wrap(s, body, { path: '.6 0, .8 .3, .84 .7, .7 1', small: '.94 0, .95 .5, .94 1' }) };
}

// ── the sea ─────────────────────────────────────────────────────────────────────────────────
/** Two bare feet walking up. The toes are what makes them feet. */
const foot = (x, y, turn, side) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${side * 44} 44)">${[[0.015, 0.345, 0.128, 0.145], [0.072, 0.1, 0.09, 0.27], [-0.012, -0.155, 0.182, 0.13], [-0.122, -0.36, 0.066, 0.084], [-0.012, -0.396, 0.046, 0.06], [0.067, -0.376, 0.041, 0.052], [0.134, -0.332, 0.036, 0.046], [0.188, -0.272, 0.032, 0.04]].map(([cx, cy, rx, ry]) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}"/>`).join('')}</g>`;
const FEET = `<svg class="driftwood-feet" viewBox="0 0 52 80" aria-hidden="true" focusable="false">${foot(14, 55, -7, -1)}${foot(38, 25, 7, 1)}</svg>`;

function sea(s, { social, homeId, labels }) {
  const { form, links, spoken } = labels;
  const mail = href(`mailto:${s.email}`) && s.email ? esc(s.email) : '';
  const signature = String(s.signature || '');
  // On a narrow screen the line breaks after the heart, not in the middle of the name.
  const lines = signature.split(/(?<=<3)\s+/);
  const key = esc(String(s.web3formsKey || '').trim());
  // Only for browsers without scripting; note.js takes over otherwise. Never a plain GET, that would put the note in the address bar.
  const delivery = key ? 'action="https://api.web3forms.com/submit" method="post"' : mail ? `action="mailto:${mail}" method="post" enctype="text/plain"` : 'method="dialog"';
  const rescue = esc(form.rescue)
    .replace('{email}', () => `<a class="text-link" href="mailto:${mail}" data-note-mail>${mail}</a>`)
    .replace('{copy}', () => `<button class="text-link" type="button" data-note-copy>${esc(form.copy)}</button>`);
  const body = `
  ${drawnSea('drawn-sea-end')}
  <div class="page sea-page">
    <div class="sea-words">
      ${heading(s)}
      ${intro(s)}
      ${when(s.social !== false, socialLinks(social, 'sea-social'))}
    </div>
    ${when(s.form !== false, `<form class="note" data-note novalidate ${delivery}>
      <div class="note-paper">
        <p class="field"><label for="note-name">${esc(form.name)}</label><input id="note-name" name="name" autocomplete="name" required></p>
        <p class="field"><label for="note-email">${esc(form.email)}</label><input id="note-email" name="email" type="email" autocomplete="email" required></p>
        <p class="field field-wide"><label for="note-text">${esc(form.note)}</label><textarea id="note-text" name="message" rows="3" required></textarea></p>
        ${when(key, `<input type="hidden" name="access_key" value="${key}"><input type="checkbox" name="botcheck" tabindex="-1" autocomplete="off" hidden>`)}
        <div class="note-foot"><button class="button" type="submit">${esc(form.send)}</button><div class="note-help" role="status"><p data-note-status>${esc(key ? form.goesStraight : form.opensMail)}</p>${when(mail, `<p data-note-rescue hidden>${rescue}</p>`)}</div></div>
      </div>
    </form>`)}
    ${when(signature, `<div class="sea-sign"><p class="signature"><span class="sr-only">${esc(signature.replace('<3', spoken.heart))}</span>${carve(handwrite(lines, { font: 'script' }), { className: 'signature-line', pace: 'write' })}</p></div>`)}
  </div>
  <div class="props" aria-hidden="true">${prop(art.starfish('pink', 'data-seat="ellipse .7 .7"', 12), 95, 9, 10, 0.86, { attrs: 'data-lift' })}</div>`;
  const afloat = `
  <div class="sea-bottle" data-bottle aria-hidden="true">${art.bottle()}</div>
  <footer class="sea-foot">
    ${when(s.copyright, `<p class="adrift driftwood">${driftwood('first')}<span class="driftwood-words engraved"><svg class="driftwood-logo" viewBox="0 0 100 100" aria-hidden="true" focusable="false">${logoPlain('currentColor')}</svg><span>${esc(s.copyright).replace('{year}', `<span data-year>${new Date().getFullYear()}</span>`)}</span></span></p>`)}
    <a class="adrift driftwood way-back" href="#${esc(homeId)}">${driftwood('second')}<span class="driftwood-words engraved">${FEET}<span>${esc(links.home)}</span></span></a>
    <canvas class="wash" data-wash aria-hidden="true"></canvas>
  </footer>`;
  return { html: wrap(s, body, { path: '.974 0, .976 .25, .972 .5, .955 .72, .92 .9, .89 1.01', small: '.94 0, .955 .5, .945 .82, .9 .95, .84 1', attrs: 'data-sea' }), afloat };
}

export const sections = { hero, about, treasure, skills, background, projects, journey, gallery, blog, words, sandpad, text, sea };
