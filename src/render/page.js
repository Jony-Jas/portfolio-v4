// Puts the whole page together from content/site.json. Runs when you build, and on every reload in dev.
import { esc, list, setTargets, when } from './html.js';
import { drawing } from './drawings.js';
import { setHand } from './handwriting.js';
import { sections as renderers } from './sections.js';
import { objectDefs, stick } from './art/objects.js';
import { surfDefs } from './art/surf.js';
import { crab, crabDefs, crabMark } from './art/crab.js';
import { gull, shadeDefs } from './art/shade.js';
import { logo, logoDefs } from './art/logo.js';
import { octopusDefs } from './art/octopus.js';
import { driftDefs } from './art/driftwood.js';
import { kioskDefs } from './art/kiosk.js';
import { resetScenes } from './art/scenes.js';
import { readLabels } from './labels.js';
import { headOf } from './seo.js';

const label = (s) => s.nav || s.title || s.name || s.id;

/** The header: logo, the sections you chose, and what you can do with the beach. */
function bar(shown, beach, home, { header, spoken }) {
  const links = shown.filter((s) => s.nav);
  return `
<a class="skip" href="#${esc(shown[1]?.id || home)}">${esc(header.skip)}</a>
<header class="bar" data-bar>
  <div class="bar-side">
    <a class="logo" href="#${esc(home)}" aria-label="${esc(spoken.logo)}">${logo()}</a>
    <nav class="bar-nav" aria-label="${esc(spoken.menu)}"><ul>${list(links, (s) => `<li><a href="#${esc(s.id)}" data-nav="${esc(s.id)}">${esc(s.nav)}</a></li>`)}</ul></nav>
  </div>
  <div class="bar-tools">
    ${when(beach.stepsCounter !== false, `<p class="steps" data-steps hidden><b data-steps-left>0</b> <span data-steps-unit>${esc(header.steps)}</span></p>`)}
    ${when(beach.sound !== false, `<button class="tool" type="button" data-sound aria-pressed="false" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.500v5h3.500l5 4v-13l-5 4Z"/><path class="on" d="M15.500 9c1.800 1.700 1.800 4.300 0 6M18 6.500c3.400 3.200 3.400 7.800 0 11"/><path class="off" d="M16 9.500l5 5M21 9.500l-5 5"/></svg><span>${esc(header.sound)}</span></button>`)}
    <button class="tool" type="button" data-calm aria-pressed="false" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path class="off" d="M3 9c3-3.600 5 3.200 9 0s6-1.600 9 0M3 15c3-3.600 5 3.200 9 0s6-1.600 9 0"/><path class="on" d="M3 9h18M3 15h18"/></svg><span>${esc(header.calm)}</span></button>
    <button class="tool tool-map" type="button" data-map-open aria-haspopup="dialog" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6.500l6-2.500 6 2.500 6-2.500v13.500l-6 2.500-6-2.500-6 2.500ZM9 4v13.500M15 6.500V20"/></svg><span>${esc(header.map)}</span></button>
  </div>
</header>`;
}

/** Every section as a stop on a treasure map. This is also the menu on phones. */
function map(shown, { header }) {
  const n = shown.length;
  const stops = shown.map((s, i) => [i % 2 ? 60 + ((i * 7) % 9) : 20 + ((i * 5) % 10), ((i + 0.5) / n) * 100, s]);
  // Leaves every stop straight down and arrives from straight above, so the dots never cross a name.
  const bend = (600 / n) * 0.7;
  const at = ([x, y], dy = 0) => `${(x * 3).toFixed(1)} ${(y * 6 + dy).toFixed(1)}`;
  const route = `M${at(stops[0])}${list(stops.slice(1), (to, i) => `C${at(stops[i], bend)} ${at(to, -bend)} ${at(to)}`)}`;
  return `
<dialog class="map" id="map" data-map aria-labelledby="map-title">
  <div class="map-sheet">
    <h2 class="map-title" id="map-title">${esc(header.mapTitle)}</h2>
    <div class="map-land">
      <svg class="map-route" viewBox="0 0 300 600" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path d="${route}"/></svg>
      <ol>${list(stops, ([x, y, s], i) => `<li style="left:${x}%;top:${y.toFixed(2)}%"><a href="#${esc(s.id)}" data-nav="${esc(s.id)}"><span class="map-mark">${i === n - 1 ? drawing('cross') : ''}</span>${esc(label(s))}</a></li>`)}</ol>
      <span class="map-crab" data-map-crab>${crabMark()}</span>
      <svg class="map-rose" viewBox="0 0 100 100" aria-hidden="true" focusable="false"><g fill="none" stroke="currentColor" stroke-width="2"><circle cx="50" cy="50" r="33"/><circle cx="50" cy="50" r="28" stroke-width="1"/></g><path d="M50 6L57 43L94 50L57 57L50 94L43 57L6 50L43 43Z" fill="currentColor"/><path d="M50 6L57 43L50 50ZM94 50L57 57L50 50ZM50 94L43 57L50 50ZM6 50L43 43L50 50Z" fill="var(--parchment)" fill-opacity=".5"/></svg>
    </div>
    <button class="map-close" type="button" data-map-close>${esc(header.mapClose)}</button>
  </div>
</dialog>`;
}

const cssName = (key) => key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

export function renderPage(content) {
  resetScenes();
  const site = content.site || {};
  const beach = content.beach || {};
  const social = content.social || [];
  const language = site.language || 'en';
  const chosen = (content.sections || []).filter((s) => s.show !== false && renderers[s.type]);
  // The cover always comes first and the sea always comes last. Everything else keeps the order of the list.
  const cover = chosen.find((s) => s.type === 'hero');
  const end = chosen.find((s) => s.type === 'sea');
  const walk = [...chosen.filter((s) => s.type !== 'hero' && s.type !== 'sea'), ...(end ? [end] : [])];
  const shown = cover ? [cover, ...walk] : walk;
  setTargets(shown.map((s) => s.id));
  const nextId = walk[0]?.id || '';
  const homeId = cover?.id || nextId;
  const labels = readLabels(content.labels);
  // Counting steps to the sea only makes sense when there is a sea.
  const tools = { ...beach, stepsCounter: beach.stepsCounter !== false && !!end };
  const context = { site, beach, social, language, nextId, homeId, labels, name: cover?.name || '' };
  setHand(beach.handwriting);

  const front = cover ? renderers.hero(cover, context).html : '';
  const pages = walk.map((s) => renderers[s.type]({ ...s }, context));
  const afloat = pages.map((p) => p.afloat || '').join('');

  const palette = Object.entries(beach.colors || {})
    .filter(([, v]) => v)
    .map(([k, v]) => `--${cssName(k)}:${String(v).replace(/[<>;{}]/g, '')}`)
    .join(';');

  const config = {
    flood: beach.flood !== false && !!cover && walk.length > 0,
    footprints: beach.footprints !== false,
    crab: beach.crab !== false,
    gull: beach.gull !== false,
    endsAtSea: !!end,
    email: end?.email || '',
    web3formsKey: String(end?.web3formsKey || '').trim(),
    words: { header: labels.header, form: labels.form },
  };

  const head = `${headOf(content)}
${when(palette, `<style>html:root{${palette}}</style>`)}`;

  const body = `
<svg class="defs" width="0" height="0" aria-hidden="true" focusable="false"><defs>${objectDefs}${surfDefs}${crabDefs}${octopusDefs}${driftDefs}${kioskDefs}${logoDefs()}${shadeDefs}</defs></svg>
<canvas class="layer layer-sand" data-sand aria-hidden="true"></canvas>
${bar(shown, tools, homeId, labels)}
${when(cover, `<div class="tide${config.flood ? ' tide-floods' : ''}${walk.length ? '' : ' tide-alone'}" data-tide>${front}</div>`)}
<div class="shoreline${cover ? '' : ' no-cover'}${config.flood ? ' shoreline-floods' : ''}" data-shoreline>
<main class="walk" data-walk data-world="walk">${pages.map((p) => p.html).join('\n')}</main>
<div class="afloat" data-afloat>${afloat}</div>
</div>
<canvas class="layer layer-sea" data-sea-canvas aria-hidden="true"></canvas>
<canvas class="layer layer-fx" data-fx aria-hidden="true"></canvas>
<div class="sticks" aria-hidden="true">${stick('data-stick')}${stick('data-stick')}</div>
${when(config.gull, gull())}
${when(config.crab, crab())}
${map(shown, labels)}
<p id="new-tab" hidden>${esc(labels.spoken.newTab)}</p>
<script type="application/json" id="beach">${JSON.stringify(config).replace(/</g, '\\u003c')}</script>`;

  return { head, body, language };
}
