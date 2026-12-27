// Renders wwwroot/images/og/default.jpg plus one card per project slug from websiteData.json.
// Rerun after adding a slug or changing a project's title, subtitle, tags, or image:
//   npm install && npx playwright install chromium && npm run og
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const here = path.dirname(fileURLToPath(import.meta.url));
const wwwroot = path.resolve(here, '../../src/PersonalPortfolio.Blazor/wwwroot');
const outDir = path.join(wwwroot, 'images/og');
const width = 1200;
const height = 630;

const dataUri = async (file, mime) =>
    `data:${mime};base64,${(await fs.readFile(path.join(wwwroot, file))).toString('base64')}`;
const escapeHtml = text => text.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);

const { websiteData, personalInformation } =
    JSON.parse(await fs.readFile(path.join(wwwroot, 'database/websiteData.json'), 'utf8'));
const { mainPage, otherPages } = websiteData;
const name = personalInformation.person.fullName;
const font = await dataUri('fonts/red-hat-display-latin.woff2', 'font/woff2');
const imageUri = file => dataUri(file, file.endsWith('.svg') ? 'image/svg+xml' : 'image/webp');

const card = ({ title, subtitle, chips, footer, image, imageClass }) => `<!DOCTYPE html>
<meta charset="utf-8">
<style>
  @font-face { font-family: "Red Hat Display"; src: url(${font}); font-weight: 500 800; }
  * { box-sizing: border-box; margin: 0; }
  body { width: ${width}px; height: ${height}px; display: flex; font-family: "Red Hat Display"; font-weight: 500; color: #f6f3ec;
         background: linear-gradient(135deg, #1f5a48, #070908 70%); }
  main { flex: 1; min-width: 0; padding: 64px; display: flex; flex-direction: column; }
  h1 { font-size: ${title.length > 24 ? 56 : 72}px; line-height: 1.05; font-weight: 800; letter-spacing: -.02em; }
  p { margin-top: 24px; font-size: 32px; line-height: 1.35; color: #c3c6bf; }
  ul { display: flex; flex-wrap: wrap; gap: 12px; list-style: none; padding: 0; margin-top: 32px; }
  li { padding: 8px 18px; border-radius: 24px; font-size: 24px; background: #ffffff24; }
  footer { margin-top: auto; font-size: 28px; font-weight: 500; }
  img { flex: none; object-fit: cover; }
  .cover { width: 560px; height: 100%; }
  .logo { width: 400px; height: 400px; margin: auto 64px auto 0; border-radius: 32px; object-fit: contain; background: #fff; }
  .portrait { width: 360px; height: 360px; margin: auto 72px auto 0; border-radius: 50%; border: 8px solid #ffffff40; }
</style>
<main>
  <h1>${escapeHtml(title)}</h1>
  <p>${escapeHtml(subtitle)}</p>
  <ul>${chips.map(chip => `<li>${escapeHtml(chip)}</li>`).join('')}</ul>
  <footer>${escapeHtml(footer)}</footer>
</main>
${image ? `<img class="${imageClass}" src="${image}">` : ''}`;

const cards = [{
    file: 'default',
    title: name,
    subtitle: mainPage.tagline,
    chips: mainPage.highlights,
    footer: mainPage.location,
    image: await imageUri(mainPage.imageRoute),
    imageClass: 'portrait'
}];

for (const project of otherPages.flatMap(page => page.cards ?? []).filter(item => item.slug)) {
    cards.push({
        file: project.slug,
        title: project.title,
        subtitle: project.subtitle,
        chips: project.tags,
        footer: name,
        image: project.imageUrl ? await imageUri(project.imageUrl) : null,
        imageClass: /logo/i.test(project.imageUrl) ? 'logo' : 'cover'
    });
}

await fs.mkdir(outDir, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const page = await browser.newPage({ viewport: { width, height } });
for (const { file, ...content } of cards) {
    await page.setContent(card(content));
    await page.evaluate(() => Promise.all([
        document.fonts.ready, ...[...document.images].map(image => image.decode())
    ]));
    await page.screenshot({ path: path.join(outDir, `${file}.jpg`), type: 'jpeg', quality: 82 });
    console.log(`images/og/${file}.jpg`);
}
await browser.close();
