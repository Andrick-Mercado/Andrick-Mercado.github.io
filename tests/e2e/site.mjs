// Everything the suite knows about the site is read from the repository, so adding a page to
// websiteData.json, sitemap.xml and prerender/package.json is enough to have it tested.
import fs from 'node:fs';
import path from 'node:path';
import { REPO_ROOT, SITE_ROOT } from './env.mjs';

if (!fs.existsSync(path.join(SITE_ROOT, 'index.html'))) {
  throw new Error(`No index.html in ${SITE_ROOT}. Publish and prerender the site first, or set SITE_ROOT.`);
}

const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));

/** '/card/projects/' and '/card/projects' are the same page. */
export const normalize = (route) => {
  const { pathname } = new URL(route, 'http://localhost');
  return pathname.replace(/\/+$/, '') || '/';
};

export const routes = readJson(path.join(REPO_ROOT, 'prerender/package.json')).reactSnap.include.map(normalize);

// The published copies, because those are what visitors and crawlers get.
const database = readJson(path.join(SITE_ROOT, 'database/websiteData.json'));
export const data = database.websiteData;
export const fullName = database.personalInformation.person.fullName;

export const sitemap = [...fs.readFileSync(path.join(SITE_ROOT, 'sitemap.xml'), 'utf8')
  .matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)].map((match) => match[1]);

export const pages = data.otherPages;
export const projectsPage = pages.find((page) => page.pageFormat === 'Project');
export const dataRoutes = ['/', ...pages.flatMap((page) => [
  `/card/${page.endpoint}`,
  ...page.cards.filter((card) => card.slug).map((card) => `/card/${page.endpoint}/${card.slug}`),
])];

/** Card heading that must be on the page for it to count as rendered. */
export const landmarkText = (route) => {
  if (route === '/') return fullName;
  const [, , endpoint, slug] = route.split('/');
  const page = pages.find((candidate) => candidate.endpoint === endpoint);
  if (slug) return page.cards.find((card) => card.slug === slug).title;
  // A project page opens on its first tab.
  return (page.groups ? page.cards.find((card) => card.group === page.groups[0]) : page.cards[0]).title;
};

/** The address search engines are given for a route. */
export const publicUrl = (route) => sitemap.find((url) => normalize(url) === route);
