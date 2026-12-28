// The styles that prerender/inline-styles.mjs puts into each page. MudBlazor's own file arrives after the first paint.
import { test, expect } from '../fixtures.mjs';
import { routes } from '../site.mjs';

const layout = (page) => page.evaluate(() => [...document.querySelectorAll('#app *:not(style)')].map((element) => {
  const { x, y, width, height } = element.getBoundingClientRect();
  const { color, backgroundColor, font } = getComputedStyle(element);
  return [element.localName, element.className, x, y, width, height, color, backgroundColor, font].join(' ');
}));

test('no page waits for MudBlazor\'s stylesheet, or lacks a style until it arrives', async ({ page, context }) => {
  await context.route('**/_framework/blazor.webassembly*.js', (route) => route.abort());
  let isBlocked;
  await context.route('**/MudBlazor.min.css', (route) => (isBlocked ? route.abort() : route.continue()));

  for (const route of routes) {
    isBlocked = false;
    await page.goto(route);
    await expect.soft(page.locator('head > link[href$="MudBlazor.min.css"]'), 'loaded').toHaveAttribute('media', 'all');
    const complete = await layout(page);

    isBlocked = true;
    await page.goto(route);
    expect.soft(await layout(page), route).toEqual(complete);
  }
});
