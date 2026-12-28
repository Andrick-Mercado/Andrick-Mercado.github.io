// When the app starts. What works before it does is in behaviour.spec.mjs.
import { test, expect, isBooted, booted, tab, tile } from '../fixtures.mjs';
import { projectsPage } from '../site.mjs';

const projectsRoute = `/card/${projectsPage.endpoint}/`;
const project = projectsPage.cards.find((card) => card.slug);
const embedProject = projectsPage.cards.find((card) => card.blogSections?.some((section) => /youtube/.test(section.embedUrl)));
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

test.describe('when the app cannot start', () => {
  const card = projectsPage.cards.filter((one) => one.group === projectsPage.groups[0]).at(-1);
  const failures = {
    'without WebAssembly': (page) => page.addInitScript(() => { delete window.WebAssembly; }),
    'when a download fails': (page) => page.route('**/_framework/dotnet.native*.wasm', (route) => route.abort()),
    'when the start script is missing': (page) => page.route('**/_framework/blazor.webassembly*.js', (route) => route.abort()),
  };

  for (const [name, breakApp] of Object.entries(failures)) {
    test(`${name}, tiles and tabs lead to their text`, async ({ page, visit, isMobile }) => {
      await breakApp(page);
      await visit(projectsRoute);
      await (isMobile ? tile(page, card.title).tap() : tile(page, card.title).click());
      const heading = page.locator('.panel__title', { hasText: card.title });
      await expect(heading).toBeInViewport();
      await expect(page.locator('html')).not.toHaveClass(/app-pending/);

      await visit(`${projectsRoute}#${projectsPage.groups[1].toLowerCase()}`);
      await page.reload();
      await expect(page.locator(`.tiles[aria-label="${projectsPage.groups[1]}"]`)).toBeInViewport();
    });
  }
});

test.describe('on a touch device', () => {
  test.beforeEach(({ isMobile }) => test.skip(!isMobile));

  test('the app is downloaded but waits for the visitor', async ({ page, visit, problems }) => {
    const downloaded = new Set();
    page.on('requestfinished', (request) => downloaded.add(new URL(request.url()).pathname));
    await visit(`${projectsRoute}${project.slug}/`);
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

  test('a phone on its side keeps its place when the app starts', async ({ page, visit }) => {
    await page.setViewportSize({ width: 667, height: 340 });
    await visit('/card/experience/');
    await settle(page);
    await page.evaluate(() => window.scrollTo(0, 150));
    await expect.poll(() => isBooted(page)).toBe(true);
    await page.waitForTimeout(500);
    expect(await page.evaluate(() => scrollY)).toBe(150);
  });

  test('a tile pressed first starts the app and is opened', async ({ page, visit }) => {
    await visit('/');
    await settle(page);
    expect(await isBooted(page)).toBe(false);
    await tile(page, project.title).tap();
    await expect.poll(() => isBooted(page)).toBe(true);
    await expect(page.locator('.panel:visible .panel__title')).toHaveText(project.title);
  });

  test('an address that names a tab starts the app right away', async ({ page, visit }) => {
    await visit('/');
    await settle(page);
    await tab(page, projectsPage.groups[1]).tap();
    await expect(page).toHaveURL(new RegExp(projectsRoute));
    await expect.poll(() => isBooted(page)).toBe(true);
    await expect(page.locator('nav a[aria-current]')).toHaveText(projectsPage.groups[1]);
  });

  test('an embed button pressed first starts the app and is applied', async ({ page, visit }) => {
    await visit(`${projectsRoute}${embedProject.slug}/`);
    await settle(page);
    // Pressed from script: scrolling to it would already start the app.
    await page.getByRole('button', { name: 'Play video' }).evaluate((button) => button.click());
    await expect.poll(() => isBooted(page)).toBe(true);
    await booted(page);
    await expect(page.locator('main iframe').first()).toHaveAttribute('src', /youtube/);
  });
});
