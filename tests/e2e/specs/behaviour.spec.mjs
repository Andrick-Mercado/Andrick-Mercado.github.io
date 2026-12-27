// What a visitor can do once the app is running.
import { test, expect, booted, menuButton, themeButton, navLink, openMenu, readHead } from '../fixtures.mjs';
import { data, pages, projectsPage, publicUrl } from '../site.mjs';

const projectsRoute = `/card/${projectsPage.endpoint}`;
const project = projectsPage.cards.find((card) => card.slug);
const projectRoute = `${projectsRoute}/${project.slug}`;
const heading = (page, name) => page.getByRole('heading', { name }).first();
const at = (route) => new RegExp(`^[^?#]*//[^/]+${route.replace(/\/$/, '')}/?$`);
const projectLink = (page) => page.locator(`a[href*="${project.slug}"]`).filter({ visible: true }).first();

test.describe('navigation', () => {
  test('drawer, cards, back and forward', async ({ page, open, isMobile, problems }) => {
    await open('/');
    for (const target of pages) {
      await openMenu(page, isMobile);
      await navLink(page, target.title).click();
      await expect(page).toHaveURL(at(`/card/${target.endpoint}`));
      await expect(heading(page, target.cards[0].title)).toBeVisible();
      await expect(navLink(page, target.title).or(page.locator('nav a').filter({ hasText: target.title })).first())
        .toHaveAttribute('aria-current', /page|true/);
      await expect(page.locator('nav a[aria-current]')).toHaveCount(1);
    }

    await projectLink(page).click();
    await expect(page).toHaveURL(at(projectRoute));
    await expect(heading(page, project.blogSections[0].title)).toBeVisible();
    await expect.poll(() => page.evaluate(() => scrollY), 'new page starts at the top').toBe(0);
    await expect(page.locator('nav a[aria-current]')).toHaveText(projectsPage.title);

    await page.goBack();
    await expect(page).toHaveURL(at(projectsRoute));
    await expect(heading(page, projectsPage.cards[1].title)).toBeVisible();
    await page.goForward();
    await expect(page).toHaveURL(at(projectRoute));
    await expect(heading(page, project.blogSections[0].title)).toBeVisible();

    await page.reload();
    await booted(page);
    await expect(heading(page, project.blogSections[0].title)).toBeVisible();

    await page.getByRole('link', { name: `Back to ${projectsPage.title}` }).click();
    await expect(page).toHaveURL(at(projectsRoute));
    expect(problems).toEqual([]);
  });

  test('title, canonical and robots follow in-app navigation', async ({ page, open, isMobile }) => {
    await open('/nope');
    await openMenu(page, isMobile);
    await navLink(page, projectsPage.title).click();
    await expect.soft(page).toHaveTitle(new RegExp(`^${projectsPage.title}`));
    await projectLink(page).click();
    await expect(page).toHaveURL(at(projectRoute));
    await expect.soft(page).toHaveTitle(new RegExp(`^${project.title}`));
    const head = await readHead(page);
    expect.soft(head.canonical).toEqual([publicUrl(projectRoute)]);
    expect.soft(head.robots.join(), 'noindex is gone').not.toContain('noindex');
  });

  test('menu button opens and closes the drawer', async ({ page, open, isMobile }) => {
    await open('/');
    const link = navLink(page, projectsPage.title);
    const closed = async () => {
      await expect(page.locator('nav a').filter({ hasText: projectsPage.title })).not.toBeInViewport();
      // Off screen is not enough: the Tab key would still land on invisible links.
      await expect.soft(link, 'closed drawer is out of the tab order').toBeHidden();
    };

    if (!isMobile) {
      await expect(link).toBeInViewport();
      await menuButton(page).click();
    }
    await closed();
    await menuButton(page).click();
    await expect(link).toBeInViewport({ ratio: 1 });

    if (isMobile) await page.mouse.click(345, 600); // the page behind the drawer
    else await menuButton(page).click();
    await closed();

    if (isMobile) {
      await openMenu(page, isMobile);
      await link.click();
      await expect(page).toHaveURL(at(projectsRoute));
      await closed();
    }
  });
});

test.describe('theme', () => {
  // Compares brightness, so palette changes do not matter.
  const theme = (page) => page.evaluate(() => {
    const [r, g, b] = getComputedStyle(document.body).backgroundColor.match(/[\d.]+/g).map(Number);
    return (r + g + b) / 3 < 128 ? 'dark' : 'light';
  });
  /** Notes the theme of every frame from the first one, prerendered markup included. */
  const recordThemes = (page) => page.addInitScript(() => {
    window.__themes = [];
    const sample = () => {
      const color = document.body && getComputedStyle(document.body).backgroundColor;
      const parts = color?.match(/[\d.]+/g).map(Number);
      if (parts && parts[3] !== 0) {
        const name = (parts[0] + parts[1] + parts[2]) / 3 < 128 ? 'dark' : 'light';
        if (window.__themes.at(-1) !== name) window.__themes.push(name);
      }
      requestAnimationFrame(sample);
    };
    sample();
  });

  test('toggle is remembered and never flashes the other theme', async ({ page, open }) => {
    await recordThemes(page);
    await open('/');
    expect(await theme(page)).toBe('light');
    for (const expected of ['dark', 'light']) {
      await themeButton(page).click();
      await expect.poll(() => theme(page)).toBe(expected);
      await page.reload();
      await booted(page);
      await expect(themeButton(page)).toHaveCount(1);
      expect(await page.evaluate(() => window.__themes)).toEqual([expected]);
    }
  });

  test.describe('with a dark operating system', () => {
    test.use({ colorScheme: 'dark' });

    test('first visit is dark, an explicit choice wins', async ({ page, open }) => {
      await recordThemes(page);
      await open('/');
      expect(await page.evaluate(() => window.__themes)).toEqual(['dark']);
      await themeButton(page).click();
      await expect.poll(() => theme(page)).toBe('light');
      await page.reload();
      await booted(page);
      expect(await page.evaluate(() => window.__themes)).toEqual(['light']);
    });
  });
});

test('project filters select, combine and clear', async ({ page, open }) => {
  await open(projectsRoute);
  const titles = projectsPage.cards.map((card) => card.title);
  const shown = () => page.getByRole('heading').allInnerTexts()
    .then((all) => all.map((text) => text.trim()).filter((text) => titles.includes(text)));
  const matching = (...tags) => projectsPage.cards
    .filter((card) => card.tags.some((tag) => tags.includes(tag))).map((card) => card.title);
  // The filter bar comes before the cards, which repeat the same tags.
  const filter = (tag) => page.getByText(tag, { exact: true }).first();
  const [first, second] = ['SQLite', 'Python'];

  await expect.poll(shown).toEqual(titles);
  await filter(first).click();
  await expect.poll(shown).toEqual(matching(first));
  await filter(second).click();
  await expect.poll(shown, 'projects with any selected tag').toEqual(matching(first, second));
  await filter(first).click();
  await expect.poll(shown).toEqual(matching(second));
  await page.getByRole('button', { name: /clear/i }).click();
  await expect.poll(shown).toEqual(titles);
});

test('resume button scrolls to the resume, which loads on demand', async ({ page, open, external }) => {
  await open('/');
  const resume = page.locator('#resume');
  await expect(resume.locator('iframe')).toHaveCount(0);
  expect(external).toEqual([]);

  await page.getByRole('link', { name: /view resume/i }).click();
  await expect(page).toHaveURL(/#resume$/);
  await expect(resume.locator('iframe')).toHaveAttribute('src', data.mainPage.resume.embedUrl);
  await expect(resume.locator('iframe')).toHaveAttribute('title', /resume/i);
  await expect.poll(() => external.some((url) => url.startsWith(data.mainPage.resume.embedUrl))).toBe(true);
  // Fully below the fixed app bar, and near the top of the screen.
  await expect.poll(async () => {
    const [bar, box] = [await page.getByRole('banner').boundingBox(), await resume.boundingBox()];
    return box.y >= bar.y + bar.height - 1 && box.y < page.viewportSize().height / 2;
  }).toBe(true);
});

test.describe('videos', () => {
  // Visitors who asked for reduced motion get a still image instead.
  test.use({ contextOptions: { reducedMotion: 'no-preference' } });

  for (const card of projectsPage.cards.filter((item) => item.slug)) {
    const videos = [card, ...card.blogSections].map((item) => item.videoUrl).filter(Boolean);
    if (videos.length < 2) continue;

    test(`videos of ${card.slug} load when scrolled to`, async ({ page, open }) => {
      const requested = new Set();
      page.on('request', (request) => {
        const { pathname } = new URL(request.url());
        if (/\.(mp4|webm)$/.test(pathname)) requested.add(pathname.replace(/^\/|\.\w+$/g, ''));
      });
      const name = (url) => url.replace(/\.\w+$/, '');

      await open(`${projectsRoute}/${card.slug}`);
      const players = page.locator('video');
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
