// When the app starts. What works before it does is in behaviour.spec.mjs.
import { test, expect, isBooted, booted, tab, tile } from '../fixtures.mjs';
import { pages, projectsPage } from '../site.mjs';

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

test.describe('the static page opens what the address names', () => {
  // As the running app shows it, so that nothing moves when the app takes over.
  const readStage = (page) => page.evaluate(() => {
    const visible = (selector) => [...document.querySelectorAll(selector)].filter((one) => one.checkVisibility());
    const picture = document.querySelector('.backdrop img:last-of-type');
    return {
      tab: visible('.tabs [aria-current]').map((one) => one.textContent.trim()),
      row: visible('.tiles').map((one) => [one.ariaLabel, one.scrollLeft]),
      tiles: visible('.tile').map((one) => [one.ariaLabel, one.href, one.ariaCurrent]),
      panels: visible('.panel__title').map((one) => one.textContent.trim()),
      backdrop: ['src', 'srcset', 'sizes'].map((name) => picture.getAttribute(name)),
      backdropClass: [...picture.classList].sort(),
    };
  });
  const group = projectsPage.groups.at(-2);
  const inGroup = projectsPage.cards.filter((card) => card.group === group);
  const toId = (text) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const idOf = (card) => card.slug || toId(card.tileLabel ?? card.title);
  const career = pages.filter((one) => one !== projectsPage);
  const lastJob = career[0].cards.at(-1);
  const addresses = {
    'a tab': [`${projectsRoute}#${toId(group)}`, inGroup[0].title],
    'a project': [`${projectsRoute}#${idOf(inGroup.at(-1))}`, inGroup.at(-1).title],
    'a case study on the home page': [`/#${project.slug}`, project.title],
    'a job': [`/card/${career[1].endpoint}/#${idOf(lastJob)}`, lastJob.title],
    'nothing that exists': [`${projectsRoute}#no-such-item`, projectsPage.cards.find((card) => card.group === projectsPage.groups[0]).title],
  };

  for (const [name, [address, title]] of Object.entries(addresses)) {
    test(name, async ({ page, visit, problems }) => {
      let letStart;
      const held = new Promise((resolve) => { letStart = resolve; });
      await page.route('**/_framework/blazor.webassembly*.js', async (route) => { await held; await route.continue(); });
      await page.addInitScript(() => {
        // The first frame that has a page in it.
        const look = () => {
          const panel = [...document.querySelectorAll('.panel')].find((one) => one.checkVisibility());
          if (panel) window.__firstTitle = panel.querySelector('.panel__title').textContent.trim();
          else requestAnimationFrame(look);
        };
        requestAnimationFrame(look);
      });
      // Deferred scripts hold up DOMContentLoaded, and the start script is held back here.
      await visit(address, { waitUntil: 'commit' });
      await expect.poll(() => page.evaluate(() => window.__firstTitle)).toBe(title);
      await page.reload({ waitUntil: 'commit' });
      await expect.poll(() => page.evaluate(() => window.__firstTitle)).toBe(title);
      const before = await readStage(page);

      letStart();
      await booted(page);
      await expect.poll(() => readStage(page)).toEqual(before);
      // The browser drops the first tile's picture halfway when another takes its place. A missing one is a 404.
      expect(problems.filter((problem) => !/^failed: .*\/images\//.test(problem))).toEqual([]);
    });
  }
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
