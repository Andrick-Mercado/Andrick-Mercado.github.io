// When the app starts. What works before it does is in behaviour.spec.mjs.
import { test, expect, isBooted, booted, tab, tile } from '../fixtures.mjs';
import { fullName, pages, projectsPage } from '../site.mjs';

const projectsRoute = `/card/${projectsPage.endpoint}/`;
const project = projectsPage.cards.find((card) => card.slug);
const embedProject = projectsPage.cards.find((card) => card.blogSections?.some((section) => /youtube/.test(section.embedUrl)));
/** The title of the one panel on screen. */
const openTitle = (page) => page.locator('.panel:visible .panel__title');
/** The browser drops the first tile's picture halfway when another takes its place. A missing one is a 404. */
const isRealProblem = (problem) => !/^failed: .*\/images\//.test(problem);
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
      expect(problems.filter(isRealProblem)).toEqual([]);
    });
  }
});

test.describe('what is pressed before the app has started', () => {
  test.beforeEach(async ({ page, isMobile }) => {
    test.skip(isMobile);
    await page.route('**/_framework/dotnet.native*.wasm', async (route) => { await page.waitForTimeout(3000); await route.continue(); });
  });

  test('arrows browse, and the app takes over from there', async ({ page, visit }) => {
    await visit(projectsRoute);
    const [first, second] = projectsPage.groups.map((group) => projectsPage.cards.filter((card) => card.group === group));
    await page.keyboard.press('ArrowRight');
    await expect(openTitle(page)).toHaveText(first[1].title);
    await expect(tile(page, first[1].title)).toBeFocused();
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowLeft');
    await expect(openTitle(page), 'wraps around').toHaveText(first.at(-1).title);
    await page.keyboard.press('ArrowDown');
    await expect(openTitle(page)).toHaveText(second[0].title);
    await page.keyboard.press('ArrowRight');
    expect(await isBooted(page)).toBe(false);
    await booted(page);
    await expect(openTitle(page)).toHaveText(second[1].title);
    await expect(tile(page, second[1].title), 'keeps the focus').toBeFocused();
  });

  test('a tile pressed just before the app takes over stays open', async ({ page, visit }) => {
    const card = projectsPage.cards.filter((one) => one.group === projectsPage.groups[0])[2];
    // The app has read the address by the time it asks for the data.
    await page.addInitScript((name) => {
      document.addEventListener('DOMContentLoaded', () => {
        const load = window.loadSiteData;
        window.loadSiteData = () => {
          document.querySelector(`.tile[aria-label="${name}"]`).click();
          return load();
        };
      });
    }, card.title);
    await visit(projectsRoute);
    await booted(page);
    await expect(openTitle(page)).toHaveText(card.title);
    await expect(page).toHaveURL(/#/);
  });

  test('Escape leaves a case study', async ({ page, visit }) => {
    await visit(`${projectsRoute}${project.slug}/`);
    await page.keyboard.press('Escape');
    await expect(page).toHaveURL(new RegExp(`${projectsRoute}#${project.slug}$`));
  });
});

test.describe('when the app cannot start', () => {
  const card = projectsPage.cards.filter((one) => one.group === projectsPage.groups[0]).at(-1);
  const failures = {
    'without WebAssembly': (page) => page.addInitScript(() => { delete window.WebAssembly; }),
    'when a download fails': (page) => page.route('**/_framework/dotnet.native*.wasm', (route) => route.abort()),
    'when the start script is missing': (page) => page.route('**/_framework/blazor.webassembly*.js', (route) => route.abort()),
  };

  for (const [name, breakApp] of Object.entries(failures)) {
    test(`${name}, tiles and tabs still work`, async ({ page, visit, isMobile }) => {
      await breakApp(page);
      await visit(projectsRoute);
      await (isMobile ? tile(page, card.title).tap() : tile(page, card.title).click());
      await expect(openTitle(page)).toHaveText(card.title);
      await expect(openTitle(page)).toBeInViewport();
      await expect(page.locator('html')).not.toHaveClass(/app-pending/);

      await tab(page, projectsPage.groups[1]).click();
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
    await settle(page);
    expect(await isBooted(page), 'scrolling while browsing does not need the app').toBe(false);
    await booted(page);
    await page.waitForTimeout(500);
    expect(await page.evaluate(() => scrollY)).toBe(150);
  });

  test('tiles, tabs and the back button work without starting the app', async ({ page, visit, problems }) => {
    await visit('/');
    await settle(page);
    await tile(page, project.title).tap();
    await expect(openTitle(page)).toHaveText(project.title);
    await page.goBack();
    await expect(openTitle(page)).toHaveText(fullName);

    await tab(page, projectsPage.groups[1]).tap();
    await expect(page).toHaveURL(new RegExp(projectsRoute));
    await settle(page);
    await expect(page.locator('nav a[aria-current]')).toHaveText(projectsPage.groups[1]);
    await tab(page, projectsPage.groups[2]).tap();
    await expect(page.locator('nav a[aria-current]')).toHaveText(projectsPage.groups[2]);
    await settle(page);
    expect(await isBooted(page)).toBe(false);

    // One that is not open already as the first of its tab.
    const other = projectsPage.cards.find((card) => card.slug && card !== projectsPage.cards.find((one) => one.group === card.group));
    await tab(page, other.group).tap();
    await tile(page, other.title).tap();
    await expect(openTitle(page)).toHaveText(other.title);
    await tile(page, other.title).tap(); // A second press opens the case study.
    await expect(page).toHaveURL(new RegExp(`${projectsRoute}${other.slug}/$`));
    expect(problems.filter(isRealProblem)).toEqual([]);
  });

  test.describe('with motion', () => {
    test.use({ contextOptions: { reducedMotion: 'no-preference' } });

    test('an opened tile shows its picture, then its clip', async ({ page, visit }) => {
      const card = projectsPage.cards.find((one) => one.slug && one.blogSections.some((section) => section.videoUrl));
      await visit('/');
      await settle(page);
      await tile(page, card.title).tap();
      // The new picture lies on top of the old one until it has faded in.
      await expect(page.locator('.backdrop img').last()).toHaveAttribute('src', card.imageUrl);
      await expect(page.locator('.backdrop img')).toHaveCount(1);
      const clip = page.locator('.backdrop video');
      await expect(clip).toHaveAttribute('src', card.blogSections.find((section) => section.videoUrl).videoUrl);
      await expect.poll(() => clip.evaluate((video) => video.muted && !video.paused)).toBe(true);
      await tile(page, fullName).tap();
      await expect(clip).toHaveCount(0);
      expect(await isBooted(page)).toBe(false);
    });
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
