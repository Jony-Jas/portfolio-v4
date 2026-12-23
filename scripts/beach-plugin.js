// Turns content/site.json into the page: at build time, and again on every save in dev.
import fs from 'node:fs';
import path from 'node:path';
import { checkFiles } from './local-files.js';

const root = path.resolve(import.meta.dirname, '..');
const contentFile = path.join(root, 'content/site.json');
/** A file of your own in the public folder always wins. */
const own = (name) => fs.existsSync(path.join(root, 'public', name));

export function readContent() {
  const source = fs.readFileSync(contentFile, 'utf8');
  try {
    return JSON.parse(source);
  } catch (error) {
    throw new Error(`content/site.json is not valid JSON. A missing comma or quote is the usual reason.\n${error.message}`);
  }
}

export default function beach() {
  let server;
  const load = (file) => (server ? server.ssrLoadModule(file) : import(path.join(root, file)));

  return {
    name: 'beach-content',

    configureServer(s) {
      server = s;
      s.watcher.add(path.join(root, 'content'));
      s.watcher.on('all', (_, file) => {
        if (/[\\/](content|src[\\/]render)[\\/]/.test(file)) s.ws.send({ type: 'full-reload' });
      });
      s.middlewares.use(async (request, reply, next) => {
        const name = request.url.split('?')[0].slice(1);
        if (!/^(robots\.txt|sitemap\.xml)$/.test(name) || own(name)) return next();
        const { crawlerFiles } = await load('/src/render/seo.js');
        const text = crawlerFiles(readContent())[name];
        if (!text) return next();
        reply.setHeader('Content-Type', name.endsWith('.xml') ? 'application/xml' : 'text/plain');
        reply.end(text);
      });
    },

    async generateBundle() {
      const { crawlerFiles } = await load('/src/render/seo.js');
      for (const [fileName, source] of Object.entries(crawlerFiles(readContent()))) if (!own(fileName)) this.emitFile({ type: 'asset', fileName, source });
    },

    transformIndexHtml: {
      order: 'pre',
      async handler(html) {
        const content = readContent();
        const { checkContent } = await load('/src/render/check.js');
        const { errors, warnings } = checkContent(content);
        if (errors.length) throw new Error(`content/site.json needs a fix:\n\n${errors.map((e) => `  • ${e}`).join('\n')}\n`);
        for (const w of [...warnings, ...checkFiles(content).warnings]) (server ? server.config.logger : console).warn(`[content] ${w}`);

        const { renderPage } = await load('/src/render/page.js');
        const { head, body, language } = renderPage(content);
        return html
          .replace('lang="en"', `lang="${language}"`)
          .replace('<!--head-->', () => head)
          .replace('<!--beach-->', () => body);
      },
    },
  };
}

/** After bundling: ask for the two fonts early, so the text never jumps. */
export function preloadFonts() {
  return {
    name: 'beach-fonts',
    enforce: 'post',
    transformIndexHtml: {
      order: 'post',
      handler(html, { bundle }) {
        if (!bundle) return html;
        const fonts = Object.keys(bundle).filter((f) => /latin-(400|standard).*\.woff2$/.test(f) && !/latin-ext/.test(f));
        return fonts.map((f) => ({ tag: 'link', attrs: { rel: 'preload', href: `./${f}`, as: 'font', type: 'font/woff2', crossorigin: '' }, injectTo: 'head-prepend' }));
      },
    },
  };
}
