// What search engines, link previews and assistants read: the head of the page, the facts about you in the format they
// share (schema.org), and the two files crawlers ask for. All of it comes from site.json, and nothing is made up:
// a placeholder link or an empty field is simply left out.
import { esc, when } from './html.js';

/** The address of the site with a slash at the end, or nothing while it is not known yet. */
const homeOf = (site) => (/^https?:\/\/[^/]/.test(site.url || '') ? `${String(site.url).replace(/[?#].*$/, '').replace(/\/+$/, '')}/` : '');
const absolute = (home, file) => (/^https?:/.test(file) ? file : home + String(file).replace(/^\.?\//, ''));
const real = (url) => /^https?:\/\//.test(url || '') && !/your-handle|\bexample\.(com|org|net)\b/.test(url);

/** "en" becomes "en_US", "ta" becomes "ta_IN". Link previews want the country too. */
function localeOf(language) {
  try {
    const { language: tongue, region } = new Intl.Locale(language).maximize();
    return region ? `${tongue}_${region}` : tongue;
  } catch {
    return '';
  }
}

const visible = (content) => (content.sections || []).filter((s) => s.show !== false);
const coverOf = (content) => visible(content).find((s) => s.type === 'hero') || {};
const titleOf = (content) => content.site?.title || coverOf(content).name || 'Portfolio';

/** Who you are, what this page is, and how they belong together. */
export function facts(content, today = new Date()) {
  const { site = {}, social = [] } = content;
  const cover = coverOf(content);
  const home = homeOf(site);
  const skills = visible(content).filter((s) => s.type === 'skills').flatMap((s) => (s.items || []).flat().map((it) => it.name)).filter(Boolean);
  const profiles = social.map((s) => s.url).filter(real);
  const picture = cover.portrait?.image;
  const language = site.language || 'en';
  const person = {
    '@type': 'Person',
    '@id': `${home}#me`,
    name: cover.name || titleOf(content),
    ...(home && { url: home }),
    ...(site.jobTitle && { jobTitle: site.jobTitle }),
    ...(cover.intro && { description: cover.intro }),
    ...(home && picture && { image: absolute(home, picture) }),
    ...(skills.length && { knowsAbout: skills }),
    ...(profiles.length && { sameAs: profiles }),
  };
  const website = {
    '@type': 'WebSite',
    '@id': `${home}#website`,
    name: person.name,
    ...(home && { url: home }),
    ...(site.description && { description: site.description }),
    inLanguage: language,
    publisher: { '@id': person['@id'] },
  };
  const page = {
    '@type': 'ProfilePage',
    '@id': `${home}#page`,
    name: titleOf(content),
    ...(home && { url: home }),
    inLanguage: language,
    dateModified: today.toISOString(),
    isPartOf: { '@id': website['@id'] },
    mainEntity: { '@id': person['@id'] },
  };
  return { '@context': 'https://schema.org', '@graph': [page, website, person] };
}

export function headOf(content) {
  const { site = {} } = content;
  const cover = coverOf(content);
  const home = homeOf(site);
  const title = titleOf(content);
  const name = cover.name || title;
  const locale = localeOf(site.language || 'en');
  const meta = (key, value, attribute = 'property') => when(value, `<meta ${attribute}="${key}" content="${esc(value)}">`);
  return `
<title>${esc(title)}</title>
${meta('description', site.description, 'name')}
${meta('author', name, 'name')}
<meta name="robots" content="index, follow, max-image-preview:large">
${when(home, `<link rel="canonical" href="${esc(home)}">`)}
<meta property="og:type" content="website">
${meta('og:site_name', name)}${meta('og:title', title)}${meta('og:description', site.description)}${meta('og:locale', locale)}${meta('og:url', home)}
${when(home, `${meta('og:image', `${home}share.jpg`)}<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">${meta('og:image:alt', cover.portrait?.alt || title)}`)}
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${JSON.stringify(facts(content)).replace(/</g, '\\u003c')}</script>`;
}

/** robots.txt always, and a sitemap as soon as the site knows its own address. */
export function crawlerFiles(content, today = new Date()) {
  const home = homeOf(content.site || {});
  const files = { 'robots.txt': `User-agent: *\nAllow: /\n${home ? `\nSitemap: ${home}sitemap.xml\n` : ''}` };
  if (home) {
    files['sitemap.xml'] = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${esc(home)}</loc>
    <lastmod>${today.toISOString().slice(0, 10)}</lastmod>
  </url>
</urlset>
`;
  }
  return files;
}
