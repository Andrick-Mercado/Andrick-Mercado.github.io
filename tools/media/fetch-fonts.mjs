// Downloads the Latin subsets of the two variable fonts and writes fonts/fonts.css.
// Google sends every weight; leaving out those that the site does not use makes the files a quarter smaller.
// index.html preloads those files instead of blocking on fonts.googleapis.com.

import { mkdirSync, writeFileSync } from 'node:fs';
import { get } from 'node:https';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import subsetFont from 'subset-font';

const here = path.dirname(fileURLToPath(import.meta.url));
const fontDir = path.resolve(here, '..', '..', 'src', 'PersonalPortfolio.Blazor', 'wwwroot', 'fonts');
const fonts = [
    { family: 'Red Hat Display', weights: [500, 800], file: 'red-hat-display-latin.woff2' },
    { family: 'Red Hat Text', weights: [400, 600], file: 'red-hat-text-latin.woff2' }
];

function fetchBuffer(url, headers = {}) {
    return new Promise((resolve, reject) => {
        get(url, { headers }, (res) => {
            if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
                fetchBuffer(new URL(res.headers.location, url).href, headers).then(resolve, reject);
                return;
            }
            if (res.statusCode !== 200) {
                reject(new Error(`${url} -> ${res.statusCode}`));
                res.resume();
                return;
            }
            const chunks = [];
            res.on('data', (chunk) => chunks.push(chunk));
            res.on('end', () => resolve(Buffer.concat(chunks)));
        }).on('error', reject);
    });
}

/** Every character of a CSS unicode-range. */
function charactersOf(unicodeRange) {
    return [...unicodeRange.matchAll(/U\+([0-9A-F]+)(?:-([0-9A-F]+))?/g)].flatMap(([, first, last = first]) => {
        const start = parseInt(first, 16);
        return Array.from({ length: parseInt(last, 16) - start + 1 }, (_, index) => String.fromCodePoint(start + index));
    }).join('');
}

mkdirSync(fontDir, { recursive: true });
let stylesheet = '/* Red Hat Display and Red Hat Text, SIL Open Font License 1.1. Latin subsets of the variable fonts. */\n';

for (const { family, weights, file } of fonts) {
    const css = (await fetchBuffer(
        `https://fonts.googleapis.com/css2?family=${family.replaceAll(' ', '+')}:wght@${weights.join('..')}&display=swap`,
        { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36' }
    )).toString('utf8');
    const latin = css.split(/\n(?=\/\*)/).find((block) => block.startsWith('/* latin */'));
    const unicodeRange = latin.match(/unicode-range:[^;]+;/)[0];
    const bytes = await subsetFont(await fetchBuffer(latin.match(/https:[^)]+/)[0]), charactersOf(unicodeRange), {
        targetFormat: 'woff2',
        variationAxes: { wght: { min: weights[0], max: weights[1], default: weights[0] } }
    });
    writeFileSync(path.join(fontDir, file), bytes);
    stylesheet += `@font-face {
  font-family: '${family}';
  font-style: normal;
  font-weight: ${weights.join(' ')};
  font-display: swap;
  src: url(/fonts/${file}) format('woff2');
  ${unicodeRange}
}
`;
    console.log(`${file} ${(bytes.length / 1024).toFixed(1)} KB`);
}

writeFileSync(path.join(fontDir, 'fonts.css'), stylesheet);
