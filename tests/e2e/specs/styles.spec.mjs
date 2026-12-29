// The styles that prerender/inline-styles.mjs puts into each page, without the parts of MudBlazor's that nothing uses.
import fs from 'node:fs/promises';
import path from 'node:path';
import { test, expect } from '../fixtures.mjs';
import { SITE_ROOT } from '../env.mjs';
import { routes } from '../site.mjs';

test('no page waits for a stylesheet', async ({ page, open }) => {
  const requested = [];
  page.on('request', (request) => { if (request.resourceType() === 'stylesheet') requested.push(request.url()); });
  await open(routes[0]);
  expect(requested).toEqual([]);
  for (const route of routes) {
    const html = await (await page.request.get(route)).text();
    expect.soft(html, route).not.toMatch(/<link[^>]*stylesheet/);
  }
});

test('no style that the running app needs was removed from MudBlazor\'s stylesheet', async ({ page, open }) => {
  test.slow();
  const stylesheet = await fs.readFile(path.join(SITE_ROOT, '_content/MudBlazor/MudBlazor.min.css'), 'utf8');

  // Selectors that were removed and apply to something on the page, whether or not it is hovered, focused or pressed.
  const findMissing = () => page.evaluate((complete) => {
    // At commas that are not inside brackets.
    const split = (selectors) => {
      let depth = 0;
      const marked = [...selectors].map((char) => {
        if (char === '(') depth++;
        if (char === ')') depth--;
        return char === ',' && depth === 0 ? '\n' : char;
      });
      return marked.join('').split('\n').map((one) => one.trim());
    };
    const read = (rules) => [...rules].flatMap((rule) => (rule.selectorText ? split(rule.selectorText)
      : rule instanceof CSSMediaRule ? read(rule.cssRules) : []));
    window.__removed ??= (() => {
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(complete);
      const published = new Set([...document.querySelectorAll('style')].flatMap((style) => read(style.sheet.cssRules)));
      return [...new Set(read(sheet.cssRules))].filter((one) => !published.has(one))
        .map((one) => one.replace(/::[\w-]+/g, '').replace(/:(hover|active|focus-visible|focus-within|focus|before|after)(?![\w-])/g, ':not(#_)'));
    })();
    return { removed: window.__removed.length, missing: window.__removed.filter((one) => document.querySelector(one || '*')) };
  }, stylesheet);

  for (const route of routes) {
    await open(route);
    const { removed, missing } = await findMissing();
    expect.soft(removed, 'comparison works').toBeGreaterThan(1000);
    expect.soft(missing, route).toEqual([]);
    for (const tile of await page.locator('.tile').all()) {
      if (!await tile.isVisible() || await tile.getAttribute('aria-current')) continue;
      await tile.click();
      await expect(tile).toHaveAttribute('aria-current', 'true');
      expect.soft((await findMissing()).missing, `${route} ${await tile.getAttribute('data-id')}`).toEqual([]);
    }
  }
});
