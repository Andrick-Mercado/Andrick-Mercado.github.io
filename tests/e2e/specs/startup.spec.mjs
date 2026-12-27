// When the app starts, and what works before it does. Everything else is tested in the running app.
import { test, expect, isBooted, booted, menuButton, themeButton, navLink } from '../fixtures.mjs';
import { projectsPage } from '../site.mjs';

const projectsRoute = `/card/${projectsPage.endpoint}/`;
const isDark = (page) => page.evaluate(() => {
  const [r, g, b] = getComputedStyle(document.body).backgroundColor.match(/[\d.]+/g).map(Number);
  return (r + g + b) / 3 < 128;
});
/** Long enough for the app to have started if it was going to. */
const settle = async (page) => {
  await page.waitForLoadState('networkidle');
  await page.waitForTimeout(1500);
};

test('desktop starts the app by itself', async ({ page, visit, isMobile }) => {
  test.skip(isMobile);
  await visit('/');
  await expect.poll(() => isBooted(page)).toBe(true);
});

test.describe('on a touch device', () => {
  test.beforeEach(({ isMobile }) => test.skip(!isMobile));

  test('the app is downloaded but waits for the visitor', async ({ page, visit, problems }) => {
    const downloaded = new Set();
    page.on('requestfinished', (request) => downloaded.add(new URL(request.url()).pathname));
    await visit('/');
    await settle(page);
    expect(await isBooted(page)).toBe(false);
    const early = [...downloaded].filter((path) => path.endsWith('.wasm'));
    expect(early.length).toBeGreaterThan(10);

    await page.evaluate(() => window.scrollTo(0, 200));
    await expect.poll(() => isBooted(page)).toBe(true);
    const all = [...downloaded].filter((path) => path.endsWith('.wasm'));
    expect(all, 'nothing was left to download').toEqual(early);
    expect(await page.evaluate(() => scrollY), 'keeps its place').toBe(200);
    expect(problems).toEqual([]);
  });

  test('menu works without the app', async ({ page, visit }) => {
    await visit('/');
    await settle(page);
    const link = navLink(page, projectsPage.title);
    await expect(link).toBeHidden();
    await expect(menuButton(page)).toHaveAttribute('aria-expanded', 'false');

    await menuButton(page).tap();
    await expect(link).toBeInViewport({ ratio: 1 });
    await expect(menuButton(page)).toHaveAttribute('aria-expanded', 'true');
    await page.touchscreen.tap(345, 600); // the page behind the drawer
    await expect(link).toBeHidden();
    await menuButton(page).tap();
    await page.keyboard.press('Escape');
    await expect(link).toBeHidden();
  });

  test('menu links do not start the app', async ({ page, visit }) => {
    await visit('/');
    await settle(page);
    await menuButton(page).tap();
    expect(await isBooted(page)).toBe(false);
    await navLink(page, projectsPage.title).tap();
    await expect(page).toHaveURL(new RegExp(`${projectsRoute}$`));
    await settle(page);
    expect(await isBooted(page)).toBe(false);
  });

  test('an open menu stays open when the app takes over', async ({ page, visit }) => {
    await visit('/');
    await settle(page);
    await menuButton(page).tap();
    await booted(page);
    await expect(navLink(page, projectsPage.title)).toBeInViewport({ ratio: 1 });
    await page.touchscreen.tap(345, 600);
    await expect(navLink(page, projectsPage.title)).toBeHidden();
  });

  test('theme button works without the app, which then agrees', async ({ page, visit }) => {
    await visit('/');
    await settle(page);
    for (const dark of [true, false, true]) {
      await themeButton(page).tap();
      expect(await isDark(page)).toBe(dark);
    }
    expect(await isBooted(page)).toBe(false);
    await page.reload();
    expect(await isDark(page), 'remembered').toBe(true);

    await booted(page);
    expect(await isDark(page)).toBe(true);
    await expect(themeButton(page)).toHaveCount(1);
    await themeButton(page).tap();
    await expect.poll(() => isDark(page)).toBe(false);
  });

  test('a filter pressed first starts the app and is applied', async ({ page, visit }) => {
    await visit(projectsRoute);
    await settle(page);
    await page.getByRole('button', { name: projectsPage.filterTags?.[0] ?? 'SQLite', exact: true }).first().tap();
    await expect.poll(() => isBooted(page)).toBe(true);
    await expect(page.getByRole('status')).toContainText(/^\s*Showing/);
  });

  test('an address with filters starts the app right away', async ({ page, visit }) => {
    await visit(`${projectsRoute}?tag=SQLite`);
    await expect.poll(() => isBooted(page)).toBe(true);
  });
});
