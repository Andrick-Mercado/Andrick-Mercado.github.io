import { test as base, expect } from '@playwright/test';

export { expect };

export const test = base.extend({
  /** Requests that left the site. They are answered with a stub, so nothing reaches the network. */
  external: [async ({ context, baseURL }, use) => {
    const urls = [];
    const local = new URL(baseURL).host;
    await context.route((url) => url.host !== local, (route) => {
      urls.push(route.request().url());
      return route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>stub</title>' });
    });
    await use(urls);
  }, { auto: true }],

  /** Console errors, uncaught exceptions and failed same-site requests seen so far. */
  problems: async ({ page, baseURL }, use) => {
    const problems = [];
    const isLocal = (url) => url.startsWith(baseURL);
    page.on('console', (message) => message.type() === 'error' && problems.push(`console: ${message.text()}`));
    page.on('pageerror', (error) => problems.push(`pageerror: ${error}`));
    page.on('response', (response) => {
      if (isLocal(response.url()) && response.status() >= 400) problems.push(`${response.status()}: ${response.url()}`);
    });
    page.on('requestfailed', (request) => {
      // Browsers cancel video requests as a matter of course.
      if (isLocal(request.url()) && request.resourceType() !== 'media') problems.push(`failed: ${request.url()}`);
    });
    await use(problems);
  },

  /** Opens a route and waits until the live app has replaced the prerendered markup. */
  open: async ({ page }, use) => {
    await page.addInitScript(() => {
      document.addEventListener('DOMContentLoaded', () => {
        window.__prerendered = document.querySelector('#app > *');
      });
    });
    await use(async (route) => {
      const response = await page.goto(route);
      await booted(page);
      return response;
    });
  },
});

export async function booted(page) {
  await page.waitForFunction(() => {
    const app = document.querySelector('#app');
    return window.__prerendered !== undefined && !window.__prerendered?.isConnected
      && app?.innerText.trim() && !app.innerText.includes('Loading');
  }, undefined, { timeout: 30_000 });
}

export const menuButton = (page) => page.getByRole('button', { name: /menu|navigation|drawer/i });
export const themeButton = (page) => page.getByRole('button', { name: /dark|light|theme/i });
/** Links of the navigation drawer. Their names are the page titles. */
export const navLink = (page, name) => page.getByRole('navigation').getByRole('link', { name, exact: true });

export async function openMenu(page, isMobile) {
  if (!isMobile) return;
  await menuButton(page).click();
  await expect(navLink(page, 'About')).toBeInViewport({ ratio: 1 });
}

/** Everything a crawler reads from the head, as lists so that duplicates are visible. */
export const readHead = (page) => page.evaluate(() => {
  const all = (selector, attribute) => [...document.head.querySelectorAll(selector)]
    .map((element) => (attribute ? element.getAttribute(attribute) : element.textContent).trim());
  return {
    title: all('title'),
    description: all('meta[name="description"]', 'content'),
    canonical: all('link[rel="canonical"]', 'href'),
    ogUrl: all('meta[property="og:url"]', 'content'),
    ogTitle: all('meta[property="og:title"]', 'content'),
    ogImage: all('meta[property="og:image"]', 'content'),
    robots: all('meta[name="robots"]', 'content'),
  };
});

export function expectHead(head, url) {
  expect.soft(head.title, 'one title').toHaveLength(1);
  expect.soft(head.title[0], 'title text').toMatch(/^[^<>]*Andrick Mercado[^<>]*$/);
  expect.soft(head.description, 'one meta description').toHaveLength(1);
  expect.soft(head.description[0]?.length, 'description length').toBeGreaterThan(30);
  expect.soft(head.canonical, 'canonical equals sitemap <loc>').toEqual([url]);
  expect.soft(head.ogUrl, 'og:url equals sitemap <loc>').toEqual([url]);
  expect.soft(head.ogTitle, 'one og:title').toHaveLength(1);
  expect.soft(head.ogImage, 'one og:image').toHaveLength(1);
  expect.soft(head.robots.join(), 'indexable').not.toContain('noindex');
}
