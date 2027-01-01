// Run after react-snap. A browser shows nothing until it has every stylesheet, and MudBlazor's is 640 KB. This puts the
// styles into each page instead, without the MudBlazor rules for classes that occur neither in a page nor in the source.
// What is left is so small that the running app needs no stylesheet of its own.
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import postcss from 'postcss';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, 'output/wwwroot');

const list = async (folder, isWanted) => (await fs.readdir(folder, { recursive: true }))
  .filter(isWanted).map((file) => path.join(folder, file));
// Pages that are not part of the app and bring their own styles.
const standalone = ['graphs', 'new-year'];
const pages = await list(root, (file) => file.endsWith('.html') && !standalone.includes(file.split(path.sep)[0]));
const sources = await list(path.join(here, '../src'), (file) => /\.(razor|cs|js)$/.test(file) && !/(^|[\\/])(bin|obj)[\\/]/.test(file));

const texts = await Promise.all([...pages, ...sources].map((file) => fs.readFile(file, 'utf8')));
const words = new Set(texts.flatMap((text) => text.match(/[\w-]+/g) ?? []));

const styles = new Map();
async function readStyles(href) {
  const css = await fs.readFile(path.join(root, href), 'utf8');
  styles.set(href, href.includes('MudBlazor') ? removeUnused(css) : css.replace(/\/\*[^]*?\*\//g, '').replace(/\s+/g, ' ').trim());
}

/** Leaves out the selectors that need a class that is not in `words`. */
function removeUnused(css) {
  const tree = postcss.parse(css);
  tree.walkRules((rule) => {
    const used = rule.selectors.filter((selector) => {
      // A class inside :not() does not have to be there.
      const required = selector.replace(/:not\((?:[^()]|\([^()]*\))*\)/g, '');
      return [...required.matchAll(/\.((?:[\w-]|\\.)+)/g)].flatMap(([, name]) => name.split(/\\./)).every((word) => words.has(word));
    });
    if (used.length === 0) rule.remove();
    else if (used.length < rule.selectors.length) rule.selectors = used;
  });
  tree.walkAtRules('media', (media) => { if (media.nodes.length === 0) media.remove(); });
  return tree.toString();
}

for (const page of pages) {
  const html = await fs.readFile(page, 'utf8');
  const links = [...html.matchAll(/<link\b[^>]*\brel="?stylesheet\b[^>]*>/g)]
    .map(([link]) => ({ link, href: link.match(/\bhref="?([^"\s>]+)/)[1] }));
  if (links.length === 0) throw new Error(`No stylesheets in ${page}`);
  for (const { href } of links) if (!styles.has(href)) await readStyles(href);
  // In the place of the link, so that console.css still overrides MudBlazor's rules.
  await fs.writeFile(page, links.reduce((text, { link, href }) => text.replace(link, () => `<style>${styles.get(href)}</style>`), html));
}
for (const [href, css] of styles) console.log(`${href}: ${css.length} bytes in each of ${pages.length} pages`);
