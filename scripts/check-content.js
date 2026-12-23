// npm run check: a quick read-through of content/site.json.
import { readContent } from './beach-plugin.js';
import { checkFiles } from './local-files.js';
import { checkContent } from '../src/render/check.js';

const paint = (code) => (text) => (process.stdout.isTTY ? `\x1b[${code}m${text}\x1b[0m` : text);
const [red, yellow, teal, bold] = [31, 33, 36, 1].map(paint);

try {
  const content = readContent();
  const { errors, warnings, todo } = checkContent(content);
  const files = checkFiles(content);
  warnings.push(...files.warnings);
  todo.push(...files.todo);
  const print = (title, items, colour) => {
    if (!items.length) return;
    console.log(`\n${colour(bold(title))}`);
    for (const item of items) console.log(`  - ${item}`);
  };
  print('Has to be fixed', errors, red);
  print('Worth a look', warnings, yellow);
  print('Still placeholder content', todo, teal);
  if (!errors.length && !warnings.length && !todo.length) console.log('content/site.json is ready to go.');
  else if (!errors.length) console.log('\nNothing is broken. The site will build.');
  process.exitCode = errors.length ? 1 : 0;
} catch (error) {
  console.error(red(error.message));
  process.exitCode = 1;
}
