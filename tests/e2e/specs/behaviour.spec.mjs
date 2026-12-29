// What a visitor can do in the running app. Tiles and tabs before it runs are in startup.spec.mjs.
import { test, expect, booted, tab, tile, readHead } from '../fixtures.mjs';
import { data, fullName, pages, projectsPage, publicUrl } from '../site.mjs';

const projectsRoute = `/card/${projectsPage.endpoint}`;
const careerPages = pages.filter((page) => page !== projectsPage);
const careerCards = careerPages.flatMap((page) => page.cards);
const caseStudies = projectsPage.cards.filter((card) => card.slug);
const inGroup = (group) => projectsPage.cards.filter((card) => card.group === group);
const [firstGroup, secondGroup] = projectsPage.groups;
const project = inGroup(firstGroup).find((card) => card.slug);
const projectRoute = `${projectsRoute}/${project.slug}`;

/** The title of the one panel on screen. */
const title = (page) => page.locator('.panel:visible .panel__title');
const heading = (page, name) => page.getByRole('heading', { name, exact: true }).first();
const at = (route, hash = '') => new RegExp(`^[^?#]*//[^/]+${route.replace(/\/$/, '')}/?${hash && `#${hash}`}$`);
const currentTab = (page) => page.locator('nav a[aria-current]');
const caseStudyLink = (page) => page.getByRole('link', { name: /^Open case study/ });
const backLink = (page) => page.getByRole('link', { name: `Back to ${projectsPage.title}` });

async function browse(page, isMobile) {
  // Tiles
  await expect(title(page)).toHaveText(fullName);
  await tile(page, caseStudies[1].title).click();
  await expect(title(page)).toHaveText(caseStudies[1].title);
  await expect(page.locator('.tile[aria-current]')).toHaveCount(1);

  if (isMobile) return;
  // Keys
  await page.keyboard.press('ArrowRight');
  await expect(title(page)).toHaveText(caseStudies[2].title);
  await expect(tile(page, caseStudies[2].title)).toBeFocused();
  for (let step = 0; step < 3; step++) await page.keyboard.press('ArrowLeft');
  await expect(title(page)).toHaveText(fullName);
  await page.keyboard.press('ArrowLeft');
  await expect(title(page), 'wraps around').toHaveText(caseStudies.at(-1).title);
}

test.describe('before the app has booted', () => {
  test('links between pages work', async ({ page }) => {
    await page.route('**/_framework/blazor.webassembly*.js', (route) => route.fulfill({
      contentType: 'text/javascript', body: 'window.Blazor = { start: () => new Promise(() => {}) };',
    }));
    await page.goto('/');
    await tab(page, firstGroup).click();
    await expect(page).toHaveURL(new RegExp(`${projectsRoute}/#`));
    await expect(title(page)).toHaveText(project.title);
    await caseStudyLink(page).click();
    await expect(page).toHaveURL(at(projectRoute));
    await backLink(page).click();
    await expect(page).toHaveURL(at(projectsRoute, project.slug));
  });

  test('what was selected stays selected when the app takes over', async ({ page, open }) => {
    const card = inGroup(secondGroup)[1];
    await page.addInitScript((name) => {
      document.addEventListener('DOMContentLoaded', () => document.querySelector(`.tile[aria-label="${name}"]`)?.click());
    }, card.title);
    await open(`${projectsRoute}/#${secondGroup.toLowerCase()}`);
    await expect(title(page)).toHaveText(card.title);
    await expect(currentTab(page)).toHaveText(secondGroup);
  });
});

test.describe('navigation', () => {
  test('browsing with tiles and keys', async ({ page, open, isMobile, problems }) => {
    await open('/');
    await browse(page, isMobile);
    expect(problems).toEqual([]);
  });

  test('every tab lists its own items', async ({ page, open, problems }) => {
    await open('/');
    const sections = [
      ...projectsPage.groups.map((group) => [group, inGroup(group)]),
      ['Career', careerCards],
      ['Home', [{ title: fullName }, ...caseStudies]],
    ];
    for (const [name, cards] of sections) {
      await tab(page, name).click();
      await expect(currentTab(page)).toHaveCount(1);
      await expect(currentTab(page)).toHaveText(name);
      await expect(currentTab(page)).toBeInViewport({ ratio: 1 });
      await expect(title(page)).toHaveText(cards[0].title);
      expect(await page.locator('.tile:visible').evaluateAll((all) => all.map((one) => one.getAttribute('aria-label'))))
        .toEqual(cards.map((card) => (card.tileLabel ? `${card.tileLabel}: ${card.title}` : card.title)));
    }
    expect(problems).toEqual([]);
  });

  test('the first page holds every panel for crawlers, later ones only what was opened', async ({ page, open }) => {
    await open(projectsRoute);
    await expect(page.locator('.panel')).toHaveCount(projectsPage.cards.length);
    await tab(page, 'Career').click();
    await expect(title(page)).toHaveText(careerCards[0].title);
    await tab(page, firstGroup).click();
    await expect(title(page)).toHaveText(inGroup(firstGroup)[0].title);
    await expect(page.locator('.panel')).not.toHaveCount(projectsPage.cards.length);
  });

  test('up and down change the tab', async ({ page, open, isMobile }) => {
    test.skip(isMobile, 'phones have no arrow keys');
    await open('/');
    const names = ['Home', ...projectsPage.groups, 'Career', 'Home'];
    for (const name of names.slice(1)) {
      await page.keyboard.press('ArrowDown');
      await expect(currentTab(page)).toHaveText(name);
    }
    await page.keyboard.press('ArrowUp');
    await expect(currentTab(page)).toHaveText('Career');
  });

  test('case study opens, scrolls to the top and leads back', async ({ page, open, problems }) => {
    await open('/');
    await tile(page, project.title).click();
    await caseStudyLink(page).click();
    await expect(page).toHaveURL(at(projectRoute));
    await expect(heading(page, project.blogSections[0].title)).toBeVisible();
    await expect.poll(() => page.evaluate(() => scrollY), 'new page starts at the top').toBe(0);
    await expect(currentTab(page)).toHaveText(project.group);

    await page.keyboard.press('Escape');
    await expect(page, 'back where it was opened').toHaveURL(at('/', project.slug));
    await expect(title(page)).toHaveText(project.title);

    await tile(page, project.title).click(); // Pressing the selected tile opens it too.
    await expect(page).toHaveURL(at(projectRoute));
    await page.reload();
    await booted(page);
    await expect(heading(page, project.blogSections[0].title)).toBeVisible();

    await page.goBack();
    await expect(title(page)).toHaveText(project.title);
    await page.goForward();
    await expect(heading(page, project.blogSections[0].title)).toBeVisible();
    expect(problems).toEqual([]);
  });

  test('case study opened from a search result leads back to the projects', async ({ page, open }) => {
    await open(projectRoute);
    await backLink(page).click();
    await expect(page).toHaveURL(at(projectsRoute, project.slug));
    await expect(title(page)).toHaveText(project.title);
  });

  test('an address with an item opens on it', async ({ page, open }) => {
    const card = inGroup(secondGroup).at(-1);
    await open(projectsRoute);
    await tab(page, secondGroup).click();
    await tile(page, card.title).click();
    await page.reload();
    await booted(page);
    await expect(title(page)).toHaveText(card.title);

    await page.goto('about:blank');
    await open(`${projectsRoute}/#no-such-item`);
    await expect(title(page), 'an unknown item falls back to the first').toHaveText(inGroup(firstGroup)[0].title);
  });

  test('title, canonical and robots follow in-app navigation', async ({ page, open }) => {
    await open('/nope');
    await tab(page, firstGroup).click();
    await expect.soft(page).toHaveTitle(new RegExp(`^${projectsPage.title}`));
    await tile(page, project.title).click();
    if (page.url().endsWith(`#${project.slug}`)) await caseStudyLink(page).click();
    await expect(page).toHaveURL(at(projectRoute));
    await expect.soft(page).toHaveTitle(new RegExp(`^${project.title}`));
    const head = await readHead(page);
    expect.soft(head.canonical).toEqual([publicUrl(projectRoute)]);
    expect.soft(head.robots.join(), 'noindex is gone').not.toContain('noindex');
  });
});

test('every panel fits the screen or scrolls', async ({ page, open }) => {
  for (const route of ['/', projectsRoute, `/card/${careerPages[0].endpoint}`]) {
    await open(route);
    const ids = await page.locator('.tile').evaluateAll((all) => all.map((one) => new URL(one.href)).map((url) => url.hash || `#${url.pathname.split('/').at(-2)}`));
    for (const id of ids) {
      await page.evaluate((hash) => { location.hash = hash; }, id);
      await expect.poll(() => page.locator('.tile[aria-current]').count()).toBe(1);
      const fits = await page.evaluate(() => {
        const panels = document.querySelector('.panels');
        const row = document.querySelector('.tile[aria-current]').closest('.tiles').getBoundingClientRect();
        const box = panels.getBoundingClientRect();
        return box.top >= row.bottom - 1 && box.bottom <= innerHeight + 1 && panels.scrollWidth <= panels.clientWidth;
      });
      expect.soft(fits, `${route}${id}`).toBe(true);
    }
  }
});

test('on a low screen the page scrolls instead of the panel', async ({ page, open }) => {
  await page.setViewportSize({ width: 667, height: 340 });
  await open(`/card/${careerPages[0].endpoint}`);
  const panels = await page.locator('.panels').evaluate((element) => [element.scrollHeight, element.clientHeight]);
  expect(panels[0], 'nothing is cut off').toBe(panels[1]);
  const link = page.locator('.panel:visible a').last();
  await link.scrollIntoViewIfNeeded();
  await expect(link).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => scrollY)).toBeGreaterThan(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(667);
});

test.describe('with high contrast colors', () => {
  test.use({ contextOptions: { reducedMotion: 'reduce', forcedColors: 'active' } });

  test('the open tile and tab are marked', async ({ page, open }) => {
    await open('/');
    for (const marked of ['.tile[aria-current]', '.tabs [aria-current]']) {
      await expect(page.locator(marked)).toHaveCSS('border-top-width', '3px');
    }
    await expect(page.locator('.backdrop')).toBeHidden();
  });
});

test('resume opens in a new tab', async ({ page, open, external }) => {
  await open('/');
  expect(external).toEqual([]);
  const link = page.getByRole('link', { name: /view resume/i });
  await expect(link).toHaveAttribute('href', data.mainPage.resume.learnMoreUrl);
  await expect(link).toHaveAttribute('target', '_blank');
});

test.describe('backdrop', () => {
  const layer = (page) => page.locator('.backdrop > .is-on');
  const clip = caseStudies.find((card) => card.blogSections.some((section) => section.videoUrl));

  test('is the picture of the selected item', async ({ page, open }) => {
    await open('/');
    await expect(layer(page)).toHaveAttribute('src', data.mainPage.imageRoute);
    await tile(page, clip.title).click();
    await expect(layer(page)).toHaveCount(1);
    await expect(layer(page)).toHaveAttribute('src', clip.imageUrl);
    await page.waitForTimeout(2_500);
    await expect(page.locator('.backdrop video'), 'no clip with reduced motion').toHaveCount(0);
  });

  test('starts loading when a tile is pointed at', async ({ page, open, isMobile }) => {
    test.skip(isMobile, 'a finger does not point before it presses');
    await open('/');
    const name = clip.imageUrl.replace(/^.*\/|\.\w+$/g, '');
    const picture = page.waitForRequest((request) => new RegExp(`/${name}(-640)?\\.\\w+$`).test(request.url()));
    await tile(page, clip.title).hover();
    await picture;
    await expect(title(page), 'nothing is opened yet').toHaveText(fullName);
  });

  test.describe('with motion', () => {
    test.use({ contextOptions: { reducedMotion: 'no-preference' } });

    test('plays a clip after a moment, and only for the selected item', async ({ page, open }) => {
      await open('/');
      await tile(page, clip.title).click();
      await expect(page.locator('.backdrop video')).toHaveAttribute('src', clip.blogSections.find((section) => section.videoUrl).videoUrl);
      await tile(page, fullName).click();
      await expect(page.locator('.backdrop video')).toHaveCount(0);
    });
  });
});

test('stills of clips far down the page wait', async ({ page, visit }) => {
  const stills = (card) => card.blogSections.filter((section) => section.posterUrl).length;
  const card = caseStudies.toSorted((a, b) => stills(b) - stills(a))[0];
  // Chrome loads what is up to 2500px away, or 1250px on a fast connection. On a narrow page the last clip is further down.
  await page.setViewportSize({ width: 360, height: 600 });
  const requested = new Set();
  page.on('request', (request) => /-poster(-640)?\.webp$/.test(request.url()) && requested.add(request.url()));
  await visit(`${projectsRoute}/${card.slug}`, { waitUntil: 'load' });
  await expect(page.locator('main video[loading="lazy"]')).toHaveCount(stills(card));
  expect(requested.size).toBeLessThan(stills(card));
});

test.describe('videos', () => {
  // Visitors who asked for reduced motion get a still image instead.
  test.use({ contextOptions: { reducedMotion: 'no-preference' } });

  for (const card of projectsPage.cards.filter((item) => item.slug)) {
    const videos = [card, ...card.blogSections].map((item) => item.videoUrl).filter(Boolean);
    if (videos.length < 2) continue;

    test(`videos of ${card.slug} load when scrolled to`, async ({ page, open }) => {
      // Low enough that two clips never share the screen.
      await page.setViewportSize({ width: page.viewportSize().width, height: 600 });
      const requested = new Set();
      page.on('request', (request) => {
        const { pathname } = new URL(request.url());
        if (/\.(mp4|webm)$/.test(pathname)) requested.add(pathname.replace(/^\/|\.\w+$/g, ''));
      });
      const name = (url) => url.replace(/\.\w+$/, '');

      await open(`${projectsRoute}/${card.slug}`);
      const players = page.locator('main video');
      await expect(players).toHaveCount(videos.length);
      for (const player of await players.all()) await expect(player).toHaveAttribute('poster', /\S/);

      await players.first().scrollIntoViewIfNeeded();
      await expect.poll(() => [...requested]).toContain(name(videos[0]));
      // The first one having started shows that loading is switched on, and the last is still far away.
      expect([...requested]).not.toContain(name(videos.at(-1)));
      await players.last().scrollIntoViewIfNeeded();
      await expect.poll(() => [...requested]).toContain(name(videos.at(-1)));
    });
  }
});
