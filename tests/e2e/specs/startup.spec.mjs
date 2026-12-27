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

  test('browsing never starts the app', async ({ page, visit }) => {
    await visit('/');
    await settle(page);
    await tile(page, project.title).tap();
    await expect(page.locator('.panel:visible .panel__title')).toHaveText(project.title);
    await page.locator('.tiles:visible').evaluate((row) => row.scrollBy(200, 0));
    await settle(page);
    expect(await isBooted(page)).toBe(false);

    await tab(page, projectsPage.groups[1]).tap();
    await expect(page).toHaveURL(new RegExp(projectsRoute));
    await settle(page);
    expect(await isBooted(page)).toBe(false);
    await page.goBack();
    await expect(page.locator('.panel:visible .panel__title'), 'Back restores the selection').toHaveText(project.title);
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
