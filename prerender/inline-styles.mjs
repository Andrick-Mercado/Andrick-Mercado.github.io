// Run after react-snap. MudBlazor's stylesheet is 640 KB, of which a page uses about 3%, and a browser shows
// nothing until it has all of it. This puts the rules a page uses into its HTML and lets the complete file, which the
// running app still needs, load without holding up the page. Small stylesheets are moved into the HTML as a whole.
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Beasties from 'beasties';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), 'output/wwwroot');
const beasties = new Beasties({
  path: root,
  // Both keep the order of the stylesheets, so that console.css still overrides MudBlazor's rules.
  preload: 'media',
  mergeStylesheets: false,
  // The styles written in index.html also cover what the app adds later.
  reduceInlineStyles: false,
  inlineThreshold: 20_000,
  logLevel: 'warn',
});

const files = (await fs.readdir(root, { recursive: true }))
  .filter((file) => file.endsWith('.html') && !file.startsWith('graphs'));

for (const file of files) {
  const target = path.join(root, file);
  await fs.writeFile(target, await beasties.process(await fs.readFile(target, 'utf8')));
}
console.log(`Inlined the styles of ${files.length} pages.`);
