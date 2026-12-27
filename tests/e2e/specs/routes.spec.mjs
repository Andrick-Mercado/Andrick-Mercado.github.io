// The running app on every route.
import AxeBuilder from '@axe-core/playwright';
import { test, expect, readHead, expectHead } from '../fixtures.mjs';
import { routes, publicUrl, landmarkText } from '../site.mjs';

async function expectAccessible(page) {
  await page.evaluate(() => Promise.allSettled(document.getAnimations()
    .filter((animation) => animation.effect?.getComputedTiming().endTime !== Infinity)
    .map((animation) => animation.finished)));
  const { violations } = await new AxeBuilder({ page }).analyze();
  const serious = violations
    .filter(({ impact }) => impact === 'serious' || impact === 'critical')
    .map(({ id, nodes }) => `${id} (${nodes.length}): ${nodes.slice(0, 3).map((node) => node.html.slice(0, 160)).join(' | ')}`);
  expect.soft(serious, 'serious and critical axe violations').toEqual([]);
}

for (const route of routes) {
  test(`boots ${route}`, async ({ page, open, problems, external }) => {
    const response = await open(route);
    expect(response.status()).toBe(200);
    await expect(page.getByRole('heading', { name: landmarkText(route) }).first()).toBeVisible();

    expectHead(await readHead(page), publicUrl(route));
    await expect.soft(page.getByRole('heading', { level: 1 }), 'one h1').toHaveCount(1, { timeout: 2_000 });

    const { width } = page.viewportSize();
    expect.soft(await page.evaluate(() => document.documentElement.scrollWidth), 'page width').toBeLessThanOrEqual(width);
    expect.soft(external, 'third-party requests before any interaction').toEqual([]);
    expect(problems).toEqual([]);
  });

  test(`accessible ${route}`, async ({ page, open }) => {
    await open(route);
    await expectAccessible(page);
  });
}

for (const route of ['/nope', '/card/nope', '/card/projects/nope']) {
  test(`unknown address ${route}`, async ({ page, open }) => {
    expect((await open(route)).status()).toBe(404);
    await expect.soft(page.getByText(/not found|nothing at this address|doesn.t exist/i).first()).toBeVisible();
    await expect.soft(page.locator('.mud-skeleton'), 'no endless skeleton').toHaveCount(0);

    const head = await readHead(page);
    expect.soft(head.title, 'one title').toHaveLength(1);
    expect.soft(await page.title()).toMatch(/^[^<>]*not found[^<>]*$/i);
    expect.soft(head.robots.at(-1), 'noindex').toContain('noindex');
    await expect.soft(page.getByRole('heading', { level: 1 }), 'one h1').toHaveCount(1, { timeout: 2_000 });
  });
}
