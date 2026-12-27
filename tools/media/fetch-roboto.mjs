// Downloads the Latin Roboto variable font and writes fonts/roboto.css.
// The homepage preloads that one file instead of blocking on fonts.googleapis.com.

import { mkdirSync, writeFileSync } from 'node:fs';
import { get } from 'node:https';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const fontDir = path.resolve(here, '..', '..', 'src', 'PersonalPortfolio.Blazor', 'wwwroot', 'fonts');
const cssUrl = 'https://fonts.googleapis.com/css2?family=Roboto:wght@400;500;700&display=swap';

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

const css = (await fetchBuffer(cssUrl, {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36'
})).toString('utf8');

const latin = css.split(/\n(?=\/\*)/).find((block) => block.startsWith('/* latin */'));
const fontUrl = latin.match(/https:[^)]+/)[0];
const bytes = await fetchBuffer(fontUrl);

mkdirSync(fontDir, { recursive: true });
writeFileSync(path.join(fontDir, 'roboto-latin.woff2'), bytes);
writeFileSync(path.join(fontDir, 'roboto.css'), `/* Roboto, Apache License 2.0. Latin subset of the variable font. */
@font-face {
  font-family: 'Roboto';
  font-style: normal;
  font-weight: 400 700;
  font-display: swap;
  src: url(roboto-latin.woff2) format('woff2');
  unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD;
}
`);
console.log(`roboto-latin.woff2 ${(bytes.length / 1024).toFixed(1)} KB`);
