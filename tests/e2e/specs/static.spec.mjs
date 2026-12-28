// The files as crawlers and visitors without JavaScript get them. No app is started here.
import { test, expect, readHead, expectHead } from '../fixtures.mjs';
import { data, routes, dataRoutes, pages, sitemap, publicUrl, landmarkText, normalize } from '../site.mjs';

test.use({ javaScriptEnabled: false });

test('sitemap, prerender list and websiteData.json name the same routes', () => {
  expect([...routes].sort()).toEqual([...dataRoutes].sort());
  expect(sitemap.map(normalize).sort()).toEqual([...dataRoutes].sort());
});

test('every project is listed under a tab of its page', () => {
  for (const page of pages.filter((candidate) => candidate.groups)) {
    for (const card of page.cards) expect.soft(page.groups, card.title).toContain(card.group);
    for (const group of page.groups) expect.soft(page.cards.map((card) => card.group), 'no empty tab').toContain(group);
  }
});

// Clips and embedded documents are not in the prerendered HTML, so a mistyped path would go unnoticed there.
test('every file named in websiteData.json exists', async ({ request }) => {
  const files = new Set();
  JSON.stringify(data, (key, value) => {
    if (/(Url|Route)$/.test(key) && value && !/^https?:/.test(value)) files.add(value);
    return value;
  });
  expect(files.size).toBeGreaterThan(0);
  for (const file of files) expect.soft((await request.head(`/${file}`)).status(), file).toBe(200);
});

test('sitemap uses the public address with trailing slashes', () => {
  // Without the slash GitHub Pages answers with a redirect, which crawlers count against a page.
  for (const url of sitemap) expect.soft(url).toMatch(/^https:\/\/andrick-mercado\.dev\/(.*\/)?$/);
});

test('robots.txt points at the sitemap', async ({ request }) => {
  const robots = await (await request.get('/robots.txt')).text();
  expect(robots).toMatch(/^Sitemap:\s*https:\/\/andrick-mercado\.dev\/sitemap\.xml\s*$/mi);
});

test('phones get an icon for the home screen', async ({ page, request }) => {
  await page.goto('/');
  const icon = await request.get(`/${await page.locator('link[rel="apple-touch-icon"]').getAttribute('href')}`);
  expect(icon.status()).toBe(200);
  expect(icon.headers()['content-type']).toBe('image/png');
});

test('titles and descriptions are unique', async ({ page }) => {
  const heads = [];
  for (const route of routes) {
    await page.goto(route);
    heads.push(await readHead(page));
  }
  expect.soft(new Set(heads.map((head) => head.title[0])).size).toBe(routes.length);
  expect.soft(new Set(heads.map((head) => head.description[0])).size).toBe(routes.length);
});

test('without JavaScript every project can be read', async ({ page }) => {
  for (const { endpoint, cards } of pages) {
    await page.goto(`/card/${endpoint}`);
    for (const card of cards) {
      await expect.soft(page.getByRole('heading', { name: card.title, exact: true })).toBeVisible();
    }
  }
});

for (const route of routes) {
  test(`prerendered ${route}`, async ({ page, request }) => {
    const response = await page.goto(route);
    expect(response.status()).toBe(200);

    await expect(page.getByRole('heading', { name: landmarkText(route) }).first()).toBeVisible();
    const text = await page.locator('body').innerText();
    expect.soft(text.length, 'amount of text').toBeGreaterThan(300);
    expect.soft(text, 'no loading placeholders').not.toContain('Loading...');
    await expect.soft(page.getByRole('heading', { level: 1 }), 'one h1').toHaveCount(1, { timeout: 2_000 });

    const head = await readHead(page);
    expectHead(head, publicUrl(route));

    for (const json of await page.locator('script[type="application/ld+json"]').allTextContents()) {
      expect.soft(() => JSON.parse(json), 'structured data parses').not.toThrow();
    }

    const images = await page.evaluate(() => [
      ...[...document.querySelectorAll('img[src]')].map((image) => image.src),
      ...[...document.querySelectorAll('img[srcset], source[srcset]')]
        .flatMap((image) => image.srcset.split(',').map((item) => new URL(item.trim().split(/\s+/)[0], document.baseURI).href)),
      ...[...document.querySelectorAll('video')].map((video) => video.poster),
      ...[...document.querySelectorAll('link[rel~="icon"], link[rel="apple-touch-icon"]')].map((link) => link.href),
    ]);
    // The share image is given with the public host; check the file behind it.
    images.push(...head.ogImage.map((url) => new URL(url).pathname));
    for (const image of new Set(images)) {
      expect.soft(image, 'image or poster has a source').toBeTruthy();
      const file = await request.head(image);
      expect.soft(file.status(), image).toBe(200);
      expect.soft(file.headers()['content-type'], image).toContain('image/');
    }
  });
}

test('the scripts that start the app have a content hash in their names', async ({ request }) => {
  // Browsers keep a script for hours. An old dotnet.js would ask for files that the last deploy removed.
  const html = await (await request.get('/')).text();
  expect(html).toMatch(/src="_framework\/blazor\.webassembly\.\w+\.js"/);
  const { imports } = JSON.parse(html.match(/<script type="importmap">([^<]+)/)[1]);
  expect(imports['./_framework/dotnet.js']).toMatch(/^\.\/_framework\/dotnet\.\w+\.js$/);
  expect((await request.get(imports['./_framework/dotnet.js'])).ok()).toBe(true);
});
